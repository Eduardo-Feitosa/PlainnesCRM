const modeloColaborador = require('../models/Colaborador');
const modeloUsuario = require('../models/Usuario');
const modeloNotificacao = require('../models/Notificacao');
const Joi = require('joi');

const STATUS_COLABORADOR = { PENDENTE: 'pendente', ACEITO: 'aceito', RECUSADO: 'recusado' };
const TIPO_NOTIFICACAO = { SOLICITACAO_COLABORADOR: 'solicitacao_colaborador' };

const esquemaSolicitar = Joi.object
({
    usuarioId: Joi.number().integer().positive().required().messages({ 'any.required': 'campo usuário não pode ser vazio', 'number.base': 'campo usuário inválido' }),
});

const esquemaResponder = Joi.object
({
    aceitar: Joi.boolean().required().messages({ 'any.required': 'campo aceitar não pode ser vazio' }),
});

function parseErroJoi(joiError)
{
    if (!joiError) return null;
    return { status: 400, body: { erro: joiError.details[0].message } };
}

const buscarUsuarios = async (req, res) =>
{
    try
    {
        const termo = String(req.query.termo || '').trim();
        if (!termo) return res.json([]);

        const candidatos = await modeloUsuario.buscarParaConvite(termo, req.usuario.id);
        const idsVinculados = await modeloColaborador.listarVinculosDoUsuario(req.usuario.id);

        return res.json(candidatos.filter((c) => !idsVinculados.has(c.id)));
    }
    catch (error)
    {
        console.error('❌ buscar usuários para colaboração:', error);
        return res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

const solicitar = async (req, res) =>
{
    try
    {
        const { error, value } = esquemaSolicitar.validate(req.body, { abortEarly: true });
        if (error) { const j = parseErroJoi(error); return res.status(j.status).json(j.body); }
        const { usuarioId } = value;

        if (usuarioId === req.usuario.id)
        {
            return res.status(400).json({ erro: 'Você não pode enviar uma solicitação para si mesmo.' });
        }

        const usuarioAlvo = await modeloUsuario.buscarPorId(usuarioId);
        if (!usuarioAlvo) return res.status(404).json({ erro: 'Usuário não encontrado.' });

        const vinculo = await modeloColaborador.buscarVinculo(req.usuario.id, usuarioId);
        if (vinculo && vinculo.status === STATUS_COLABORADOR.PENDENTE)
        {
            return res.status(400).json({ erro: 'Já existe uma solicitação pendente entre vocês.' });
        }
        if (vinculo && vinculo.status === STATUS_COLABORADOR.ACEITO)
        {
            return res.status(400).json({ erro: 'Vocês já são colaboradores.' });
        }

        let idColaborador;
        if (vinculo)
        {
            await modeloColaborador.reenviarComoNovoSolicitante(vinculo.id, req.usuario.id, usuarioId);
            idColaborador = vinculo.id;
        }
        else
        {
            idColaborador = await modeloColaborador.inserir(req.usuario.id, usuarioId, STATUS_COLABORADOR.PENDENTE);
        }

        try
        {
            await modeloNotificacao.criar(null, {
                usuarioId,
                tipo: TIPO_NOTIFICACAO.SOLICITACAO_COLABORADOR,
                mensagem: `${req.usuario.nome} enviou uma solicitação de colaboração.`,
                link: null,
                referenciaId: idColaborador,
            });
        }
        catch (erroNotificacao)
        {
            console.error('⚠️ falha ao criar notificação de solicitação de colaboração (solicitação já foi salva normalmente):', erroNotificacao);
        }

        return res.status(201).json({ mensagem: 'Solicitação enviada com sucesso!' });
    }
    catch (error)
    {
        console.error('❌ solicitar colaboração:', error);
        return res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

const listarPendentes = async (req, res) =>
{
    try
    {
        const pendentes = await modeloColaborador.listarPendentesRecebidas(req.usuario.id);
        return res.json(pendentes);
    }
    catch (error)
    {
        console.error('❌ listar solicitações de colaboração pendentes:', error);
        return res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

const responder = async (req, res) =>
{
    try
    {
        const id = Number(req.params.id);
        if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ erro: 'ID de solicitação inválido' });

        const { error, value } = esquemaResponder.validate(req.body, { abortEarly: true });
        if (error) { const j = parseErroJoi(error); return res.status(j.status).json(j.body); }
        const { aceitar } = value;

        const vinculo = await modeloColaborador.buscarPorId(id);
        if (!vinculo) return res.status(404).json({ erro: 'Solicitação não encontrada.' });
        if (vinculo.colaboradorId !== req.usuario.id)
        {
            return res.status(403).json({ erro: 'Você não pode responder a esta solicitação.' });
        }
        if (vinculo.status !== STATUS_COLABORADOR.PENDENTE)
        {
            return res.status(400).json({ erro: 'Esta solicitação já foi respondida.' });
        }

        const novoStatus = aceitar ? STATUS_COLABORADOR.ACEITO : STATUS_COLABORADOR.RECUSADO;
        const respondeu = await modeloColaborador.responder(id, req.usuario.id, novoStatus);
        if (!respondeu) return res.status(400).json({ erro: 'Esta solicitação já foi respondida.' });

        try
        {
            await modeloNotificacao.marcarComoLidaPorReferencia(req.usuario.id, TIPO_NOTIFICACAO.SOLICITACAO_COLABORADOR, id);
        }
        catch (erroNotificacao)
        {
            console.error('⚠️ falha ao marcar notificação original como lida:', erroNotificacao);
        }

        const mensagem = aceitar
            ? `${req.usuario.nome} aceitou sua solicitação de colaboração.`
            : `${req.usuario.nome} recusou sua solicitação de colaboração.`;
        try
        {
            await modeloNotificacao.criar(null, {
                usuarioId: vinculo.usuarioId, tipo: TIPO_NOTIFICACAO.SOLICITACAO_COLABORADOR, mensagem, link: null, referenciaId: id,
            });
        }
        catch (erroNotificacao)
        {
            console.error('⚠️ falha ao criar notificação de resposta de colaboração (resposta já foi salva normalmente):', erroNotificacao);
        }

        return res.json({ mensagem: aceitar ? 'Solicitação aceita! Vocês agora são colaboradores.' : 'Solicitação recusada.' });
    }
    catch (error)
    {
        console.error('❌ responder solicitação de colaboração:', error);
        return res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

const listarColaboradores = async (req, res) =>
{
    try
    {
        const colaboradores = await modeloColaborador.listarAceitos(req.usuario.id);
        return res.json(colaboradores);
    }
    catch (error)
    {
        console.error('❌ listar colaboradores:', error);
        return res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

const remover = async (req, res) =>
{
    try
    {
        const id = Number(req.params.id);
        if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ erro: 'ID de colaborador inválido' });

        const removeu = await modeloColaborador.remover(id, req.usuario.id);
        if (!removeu) return res.status(404).json({ erro: 'Colaborador não encontrado.' });

        return res.json({ mensagem: 'Colaborador removido com sucesso.' });
    }
    catch (error)
    {
        console.error('❌ remover colaborador:', error);
        return res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

module.exports = { buscarUsuarios, solicitar, listarPendentes, responder, listarColaboradores, remover };
