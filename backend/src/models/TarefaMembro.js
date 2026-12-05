const conexao = require('../config/database');
const { recalcularStatus } = require('./Tarefa');

const modeloTarefaMembro =
{
    listarPorTarefa: async (tarefaId) =>
    {
        const [linhas] = await conexao.query(
            `SELECT tm.usuarioId, tm.statusAtribuicao, tm.dataAtribuicao,
                    u.nome, u.nomeUser, u.funcao
             FROM tarefamembro tm
             INNER JOIN usuario u ON u.id = tm.usuarioId
             WHERE tm.tarefaId = ?
             ORDER BY u.nome ASC`,
            [tarefaId]
        );
        return linhas;
    },

    idsPorTarefa: async (tarefaId) =>
    {
        const [linhas] = await conexao.query(
            'SELECT usuarioId FROM tarefamembro WHERE tarefaId = ? ORDER BY usuarioId ASC',
            [tarefaId]
        );
        return linhas.map((linha) => linha.usuarioId);
    },

    atribuir: async (poolOrConexao, tarefaId, usuarioId) =>
    {
        const conex = poolOrConexao || conexao;
        await conex.query(
            `INSERT IGNORE INTO tarefamembro (tarefaId, usuarioId, statusAtribuicao, dataAtribuicao)
             VALUES (?, ?, 'pendente', NOW())`,
            [tarefaId, usuarioId]
        );
        await recalcularStatus(tarefaId, conex);
    },

    removerAtribuicoes: async (poolOrConexao, tarefaId, usuarioIds) =>
    {
        if (!Array.isArray(usuarioIds) || usuarioIds.length === 0) return;
        const conex = poolOrConexao || conexao;
        const marcadores = usuarioIds.map(() => '?').join(',');
        await conex.query(
            `DELETE FROM tarefamembro WHERE tarefaId = ? AND usuarioId IN (${marcadores})`,
            [tarefaId, ...usuarioIds]
        );
        await recalcularStatus(tarefaId, conex);
    },

    filtrarMembrosAtivos: async (equipeId, usuarioIds) =>
    {
        if (!Array.isArray(usuarioIds) || usuarioIds.length === 0) return [];
        const marcadores = usuarioIds.map(() => '?').join(',');
        const [linhas] = await conexao.query(
            `SELECT usuarioId FROM equipemembro
             WHERE equipeId = ? AND status = 'ativo' AND usuarioId IN (${marcadores})`,
            [equipeId, ...usuarioIds]
        );
        return linhas.map((linha) => linha.usuarioId);
    },

    buscarAtribuicao: async (tarefaId, usuarioId) =>
    {
        const [linhas] = await conexao.query(
            'SELECT * FROM tarefamembro WHERE tarefaId = ? AND usuarioId = ?',
            [tarefaId, usuarioId]
        );
        return linhas[0];
    },

    atualizarStatus: async (tarefaId, usuarioId, status) =>
    {
        const [resultado] = await conexao.query(
            'UPDATE tarefamembro SET statusAtribuicao = ? WHERE tarefaId = ? AND usuarioId = ?',
            [status, tarefaId, usuarioId]
        );
        await recalcularStatus(tarefaId);
        return resultado.affectedRows > 0;
    },

    conexao,
};

module.exports = modeloTarefaMembro;
