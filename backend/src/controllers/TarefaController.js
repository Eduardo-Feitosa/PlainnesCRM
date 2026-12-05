const modeloTarefa = require('../models/Tarefa');
const modeloTarefaMembro = require('../models/TarefaMembro');
const modeloEquipe = require('../models/Equipe');
const modeloEquipeMembro = require('../models/EquipeMembro');
const modeloNotificacao = require('../models/Notificacao');
const Joi = require('joi');

const STATUS_ATRIBUICAO = ['pendente', 'aceito', 'concluido'];
const TIPO_NOTIFICACAO = { TAREFA_ATRIBUIDA: 'tarefa_atribuida' };

const msgVazio = (campo) => ({ 'any.required': `campo ${campo} não pode ser vazio`, 'string.empty': `campo ${campo} não pode ser vazio` });

const esquemaCriarTarefa = Joi.object
({
    nome: Joi.string().trim().min(3).max(70).required()
        .messages({ ...msgVazio('nome'), 'string.min': 'campo nome precisa ter pelo menos 3 caracteres', 'string.max': 'campo nome pode ter no máximo 70 caracteres' }),
    descricao: Joi.string().trim().allow(null, '').max(255)
        .messages({ 'string.max': 'campo descrição pode ter no máximo 255 caracteres' }),
    prazo: Joi.string().trim().allow(null, '')
        .messages({ 'string.base': 'campo prazo inválido' }),
    equipeId: Joi.number().integer().positive().required()
        .messages({ 'any.required': 'campo equipe não pode ser vazio', 'number.base': 'campo equipe inválido' }),
    atribuidos: Joi.array().items(Joi.number().integer().positive()).default([])
        .messages({ 'array.base': 'campo atribuídos inválido' }),
});

const esquemaAtualizarTarefa = esquemaCriarTarefa.fork(['equipeId'], (campo) => campo.optional());

const esquemaStatus = Joi.object
({
    status: Joi.string().valid(...STATUS_ATRIBUICAO).required()
        .messages({ 'any.required': 'campo status não pode ser vazio', 'any.only': 'campo status inválido' }),
});

function parseErroJoi(joiError)
{
    if (!joiError) return null;
    return { status: 400, body: { erro: joiError.details[0].message } };
}

function paraDatetimeMysql(valor)
{
    if (!valor) return null;
    const data = new Date(valor);
    if (Number.isNaN(data.getTime())) return null;
    const p = (n) => String(n).padStart(2, '0');
    return `${data.getFullYear()}-${p(data.getMonth() + 1)}-${p(data.getDate())} ${p(data.getHours())}:${p(data.getMinutes())}:00`;
}

function idValido(valorBruto)
{
    const id = Number(valorBruto);
    return Number.isFinite(id) && id > 0 ? id : null;
}

function formatarTarefa(linha, usuarioId)
{
    return {
        id: linha.id,
        nome: linha.nome,
        descricao: linha.descricao,
        prazo: linha.prazo,
        status: linha.status,
        equipeId: linha.equipeId,
        equipeNome: linha.equipeNome,
        criadoPor: linha.criadoPor,
        criadoPorNome: linha.criadoPorNome,
        souCriadorEquipe: linha.equipeCriadoPor === usuarioId,
        totalAtribuidos: Number(linha.totalAtribuidos || 0),
        totalConcluidos: Number(linha.totalConcluidos || 0),
        meuStatus: linha.meuStatus || null,
    };
}

const listar = async (req, res) =>
{
    try
    {
        const filtros = {
            equipeId: idValido(req.query.equipeId),
            status: modeloTarefa.STATUS_TAREFA.includes(req.query.status) ? req.query.status : null,
            termo: (req.query.termo || '').toString().trim() || null,
            apenasMinhas: req.query.apenasMinhas === 'true',
        };

        const linhas = await modeloTarefa.listarVisiveis(req.usuario.id, filtros);
        return res.json(linhas.map((linha) => formatarTarefa(linha, req.usuario.id)));
    }
    catch (error)
    {
        console.error('❌ listar tarefas:', error);
        return res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

const buscarPorId = async (req, res) =>
{
    try
    {
        const id = idValido(req.params.id);
        if (!id) return res.status(400).json({ erro: 'ID de tarefa inválido' });

        const tarefa = await modeloTarefa.buscarPorId(id);
        if (!tarefa) return res.status(404).json({ erro: 'Tarefa não encontrada.' });

        const souMembro = await modeloEquipeMembro.souMembroAtivo(tarefa.equipeId, req.usuario.id);
        if (!souMembro) return res.status(403).json({ erro: 'Você não tem acesso a esta tarefa.' });

        const atribuidos = await modeloTarefaMembro.listarPorTarefa(id);
        const meu = atribuidos.find((a) => a.usuarioId === req.usuario.id);

        return res.json({
            ...formatarTarefa({
                ...tarefa,
                totalAtribuidos: atribuidos.length,
                totalConcluidos: atribuidos.filter((a) => a.statusAtribuicao === 'concluido').length,
                meuStatus: meu ? meu.statusAtribuicao : null,
            }, req.usuario.id),
            atribuidos,
        });
    }
    catch (error)
    {
        console.error('❌ buscar tarefa id:', error);
        return res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

async function atribuirENotificar(conexaoTransacao, tarefaId, tarefaNome, usuarioIds, autorNome)
{
    for (const usuarioId of usuarioIds)
    {
        await modeloTarefaMembro.atribuir(conexaoTransacao, tarefaId, usuarioId);
    }

    for (const usuarioId of usuarioIds)
    {
        try
        {
            await modeloNotificacao.criar(null, {
                usuarioId,
                tipo: TIPO_NOTIFICACAO.TAREFA_ATRIBUIDA,
                mensagem: `${autorNome} atribuiu a você a tarefa "${tarefaNome}".`,
                link: '/tarefas',
                referenciaId: tarefaId,
            });
        }
        catch (erroNotificacao)
        {
            console.error('⚠️ falha ao notificar atribuição de tarefa:', erroNotificacao);
        }
    }
}

const criar = async (req, res) =>
{
    const pool = modeloTarefa.conexao;
    let conexaoTransacao = null;
    try
    {
        const { error, value } = esquemaCriarTarefa.validate(req.body, { abortEarly: true });
        if (error) { const j = parseErroJoi(error); return res.status(j.status).json(j.body); }

        const equipe = await modeloEquipe.buscarPorId(value.equipeId);
        if (!equipe) return res.status(404).json({ erro: 'Equipe não encontrada.' });
        if (equipe.criadoPor !== req.usuario.id)
        {
            return res.status(403).json({ erro: 'Apenas o criador da equipe pode criar tarefas nela.' });
        }

        const atribuidosValidos = await modeloTarefaMembro.filtrarMembrosAtivos(value.equipeId, value.atribuidos);

        conexaoTransacao = await pool.getConnection();
        await conexaoTransacao.beginTransaction();

        const id = await modeloTarefa.criar(conexaoTransacao, {
            nome: value.nome,
            descricao: value.descricao,
            prazo: paraDatetimeMysql(value.prazo),
            equipeId: value.equipeId,
            criadoPor: req.usuario.id,
        });
        await atribuirENotificar(conexaoTransacao, id, value.nome, atribuidosValidos, req.usuario.nome);

        await conexaoTransacao.commit();
        conexaoTransacao.release(); conexaoTransacao = null;

        const criada = await modeloTarefa.buscarPorId(id);
        return res.status(201).json({
            mensagem: 'Tarefa criada com sucesso!',
            tarefa: formatarTarefa(
                { ...criada, totalAtribuidos: atribuidosValidos.length, totalConcluidos: 0, meuStatus: null },
                req.usuario.id
            ),
        });
    }
    catch (error)
    {
        if (conexaoTransacao)
        {
            try { await conexaoTransacao.rollback(); } catch (_) {}
            try { conexaoTransacao.release(); } catch (_) {}
        }
        console.error('❌ criar tarefa:', error);
        return res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

const atualizar = async (req, res) =>
{
    const pool = modeloTarefa.conexao;
    let conexaoTransacao = null;
    try
    {
        const id = idValido(req.params.id);
        if (!id) return res.status(400).json({ erro: 'ID de tarefa inválido' });

        const tarefa = await modeloTarefa.buscarPorId(id);
        if (!tarefa) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
        if (tarefa.equipeCriadoPor !== req.usuario.id)
        {
            return res.status(403).json({ erro: 'Apenas o criador da equipe pode editar as tarefas dela.' });
        }

        const { error, value } = esquemaAtualizarTarefa.validate(req.body, { abortEarly: true });
        if (error) { const j = parseErroJoi(error); return res.status(j.status).json(j.body); }

        const desejados = await modeloTarefaMembro.filtrarMembrosAtivos(tarefa.equipeId, value.atribuidos);
        const atuais = await modeloTarefaMembro.idsPorTarefa(id);
        const novos = desejados.filter((usuarioId) => !atuais.includes(usuarioId));
        const removidos = atuais.filter((usuarioId) => !desejados.includes(usuarioId));

        conexaoTransacao = await pool.getConnection();
        await conexaoTransacao.beginTransaction();

        const atualizou = await modeloTarefa.atualizar(conexaoTransacao, id, {
            nome: value.nome, descricao: value.descricao, prazo: paraDatetimeMysql(value.prazo),
        });
        if (!atualizou)
        {
            await conexaoTransacao.rollback(); conexaoTransacao.release(); conexaoTransacao = null;
            return res.status(500).json({ erro: 'Falha ao atualizar a tarefa.' });
        }

        await modeloTarefaMembro.removerAtribuicoes(conexaoTransacao, id, removidos);
        await atribuirENotificar(conexaoTransacao, id, value.nome, novos, req.usuario.nome);

        await conexaoTransacao.commit();
        conexaoTransacao.release(); conexaoTransacao = null;

        const salva = await modeloTarefa.buscarPorId(id);
        const atribuidos = await modeloTarefaMembro.listarPorTarefa(id);
        const meu = atribuidos.find((a) => a.usuarioId === req.usuario.id);

        return res.json({
            mensagem: 'Tarefa atualizada com sucesso!',
            tarefa: formatarTarefa({
                ...salva,
                totalAtribuidos: atribuidos.length,
                totalConcluidos: atribuidos.filter((a) => a.statusAtribuicao === 'concluido').length,
                meuStatus: meu ? meu.statusAtribuicao : null,
            }, req.usuario.id),
        });
    }
    catch (error)
    {
        if (conexaoTransacao)
        {
            try { await conexaoTransacao.rollback(); } catch (_) {}
            try { conexaoTransacao.release(); } catch (_) {}
        }
        console.error('❌ atualizar tarefa:', error);
        return res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

const deletar = async (req, res) =>
{
    try
    {
        const id = idValido(req.params.id);
        if (!id) return res.status(400).json({ erro: 'ID de tarefa inválido' });

        const tarefa = await modeloTarefa.buscarPorId(id);
        if (!tarefa) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
        if (tarefa.equipeCriadoPor !== req.usuario.id)
        {
            return res.status(403).json({ erro: 'Apenas o criador da equipe pode excluir as tarefas dela.' });
        }

        const deletou = await modeloTarefa.deletar(id);
        if (!deletou) return res.status(500).json({ erro: 'Falha ao excluir a tarefa.' });

        return res.json({ mensagem: 'Tarefa excluída com sucesso!' });
    }
    catch (error)
    {
        console.error('❌ deletar tarefa:', error);
        return res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

const atualizarStatus = async (req, res) =>
{
    try
    {
        const id = idValido(req.params.id);
        if (!id) return res.status(400).json({ erro: 'ID de tarefa inválido' });

        const { error, value } = esquemaStatus.validate(req.body, { abortEarly: true });
        if (error) { const j = parseErroJoi(error); return res.status(j.status).json(j.body); }

        const tarefa = await modeloTarefa.buscarPorId(id);
        if (!tarefa) return res.status(404).json({ erro: 'Tarefa não encontrada.' });

        const minhaAtribuicao = await modeloTarefaMembro.buscarAtribuicao(id, req.usuario.id);
        if (!minhaAtribuicao)
        {
            return res.status(403).json({ erro: 'Você não está atribuído a esta tarefa.' });
        }

        const atualizou = await modeloTarefaMembro.atualizarStatus(id, req.usuario.id, value.status);
        if (!atualizou) return res.status(500).json({ erro: 'Falha ao atualizar o status.' });

        return res.json({ mensagem: 'Status atualizado com sucesso!', status: value.status });
    }
    catch (error)
    {
        console.error('❌ atualizar status da tarefa:', error);
        return res.status(500).json({ erro: 'Erro interno do servidor' });
    }
};

module.exports = {
    listar, buscarPorId, criar, atualizar, deletar, atualizarStatus,
    STATUS_ATRIBUICAO, TIPO_NOTIFICACAO,
    esquemaCriarTarefa, esquemaAtualizarTarefa, esquemaStatus,
    parseErroJoi, paraDatetimeMysql, idValido, formatarTarefa,
    modeloTarefa, modeloTarefaMembro, modeloEquipe, modeloNotificacao,
};
