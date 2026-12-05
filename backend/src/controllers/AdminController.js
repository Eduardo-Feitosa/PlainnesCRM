const Administrador = require('../models/Administrador');
const Joi = require('joi');

const idValido = (bruto) =>
{
    const n = Number(bruto);
    return Number.isInteger(n) && n > 0 ? n : null;
};

const esquemaBloqueio = Joi.object
({
    motivo: Joi.string().trim().min(3).max(255).required().messages({
        'any.required': 'campo motivo não pode ser vazio',
        'string.empty': 'campo motivo não pode ser vazio',
        'string.min': 'campo motivo precisa ter pelo menos 3 caracteres',
        'string.max': 'campo motivo pode ter no máximo 255 caracteres',
    }),
});

const esquemaNotificacao = Joi.object
({
    usuarioIds: Joi.array().items(Joi.number().integer().positive()).min(1).required().messages({
        'any.required': 'selecione ao menos um destinatário',
        'array.min': 'selecione ao menos um destinatário',
        'array.base': 'lista de destinatários inválida',
    }),
    assunto: Joi.string().trim().max(120).allow('', null).messages({
        'string.max': 'campo assunto pode ter no máximo 120 caracteres',
    }),
    mensagem: Joi.string().trim().min(1).max(500).required().messages({
        'any.required': 'campo mensagem não pode ser vazio',
        'string.empty': 'campo mensagem não pode ser vazio',
        'string.max': 'campo mensagem pode ter no máximo 500 caracteres',
    }),
});

const listarUsuarios = async (req, res) =>
{
    try
    {
        const { busca, status } = req.query;
        const [usuarios, resumo] = await Promise.all([
            Administrador.listarUsuarios({ busca, status }),
            Administrador.contarResumo(),
        ]);
        res.json({ usuarios, resumo });
    }
    catch (error)
    {
        console.error('❌ Erro ao listar usuários (admin):', error);
        res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

const detalharUsuario = async (req, res) =>
{
    try
    {
        const id = idValido(req.params.id);
        if (!id) return res.status(400).json({ erro: 'Identificador inválido' });

        const usuario = await Administrador.buscarDetalhe(id);
        if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado' });

        res.json(usuario);
    }
    catch (error)
    {
        console.error('❌ Erro ao detalhar usuário (admin):', error);
        res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

const listarBloqueios = async (_req, res) =>
{
    try
    {
        res.json(await Administrador.listarBloqueados());
    }
    catch (error)
    {
        console.error('❌ Erro ao listar bloqueios:', error);
        res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

const bloquearUsuario = async (req, res) =>
{
    try
    {
        const id = idValido(req.params.id);
        if (!id) return res.status(400).json({ erro: 'Identificador inválido' });

        const { error } = esquemaBloqueio.validate(req.body || {});
        if (error) return res.status(400).json({ erro: error.details[0].message });

        if (id === req.usuario.id)
        {
            return res.status(400).json({ erro: 'Você não pode bloquear a própria conta' });
        }

        const alvo = await Administrador.buscarDetalhe(id);
        if (!alvo) return res.status(404).json({ erro: 'Usuário não encontrado' });

        if (alvo.role === 'admin')
        {
            return res.status(403).json({ erro: 'Não é possível bloquear outro administrador' });
        }

        await Administrador.bloquear(id, req.usuario.id, req.body.motivo.trim());
        res.json({ mensagem: 'Conta bloqueada com sucesso' });
    }
    catch (error)
    {
        console.error('❌ Erro ao bloquear usuário:', error);
        res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

const desbloquearUsuario = async (req, res) =>
{
    try
    {
        const id = idValido(req.params.id);
        if (!id) return res.status(400).json({ erro: 'Identificador inválido' });

        const alvo = await Administrador.buscarDetalhe(id);
        if (!alvo) return res.status(404).json({ erro: 'Usuário não encontrado' });

        await Administrador.desbloquear(id);
        res.json({ mensagem: 'Conta desbloqueada com sucesso' });
    }
    catch (error)
    {
        console.error('❌ Erro ao desbloquear usuário:', error);
        res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

const notificarUsuarios = async (req, res) =>
{
    try
    {
        const { error } = esquemaNotificacao.validate(req.body || {});
        if (error) return res.status(400).json({ erro: error.details[0].message });

        const { usuarioIds, assunto, mensagem } = req.body;
        const ids = [...new Set(usuarioIds)];

        const existentes = await Administrador.listarUsuarios({});
        const idsExistentes = new Set(existentes.map((u) => u.id));
        const fantasma = ids.find((id) => !idsExistentes.has(id));
        if (fantasma)
        {
            return res.status(400).json({ erro: 'Destinatário inválido na lista' });
        }

        const enviadas = await Administrador.notificar(ids, (assunto || '').trim(), mensagem.trim());
        res.status(201).json({ mensagem: 'Notificação enviada com sucesso', enviadas });
    }
    catch (error)
    {
        console.error('❌ Erro ao notificar usuários:', error);
        res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

module.exports = {
    listarUsuarios, detalharUsuario, listarBloqueios,
    bloquearUsuario, desbloquearUsuario, notificarUsuarios,
};
