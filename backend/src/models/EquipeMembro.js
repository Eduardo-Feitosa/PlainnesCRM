const conexao = require('../config/database');

const modeloEquipeMembro =
{
    buscarVinculo: async (equipeId, usuarioId) =>
    {
        const [linhas] = await conexao.query(
            'SELECT * FROM equipemembro WHERE equipeId = ? AND usuarioId = ?',
            [equipeId, usuarioId]
        );
        return linhas[0];
    },

    inserir: async (poolOrConexao, equipeId, usuarioId, status) =>
    {
        const conex = poolOrConexao || conexao;
        const dataRespostaImediata = status === 'ativo' ? new Date() : null;
        const [resultado] = await conex.query(
            `INSERT INTO equipemembro (equipeId, usuarioId, status, dataConvite, dataResposta)
             VALUES (?, ?, ?, NOW(), ?)`,
            [equipeId, usuarioId, status, dataRespostaImediata]
        );
        return resultado.insertId;
    },

    reenviarConvite: async (equipeId, usuarioId) =>
    {
        const [resultado] = await conexao.query(
            `UPDATE equipemembro SET status = 'pendente', dataConvite = NOW(), dataResposta = NULL
             WHERE equipeId = ? AND usuarioId = ?`,
            [equipeId, usuarioId]
        );
        return resultado.affectedRows > 0;
    },

    listarPorEquipe: async (equipeId) =>
    {
        const [linhas] = await conexao.query(
            `SELECT em.equipeId, em.usuarioId, em.status, em.dataConvite, em.dataResposta,
                    u.nome, u.nomeUser, u.codigo, u.funcao,
                    (u.id = e.criadoPor) AS ehCriador
             FROM equipemembro em
             INNER JOIN usuario u ON u.id = em.usuarioId
             INNER JOIN equipe e ON e.id = em.equipeId
             WHERE em.equipeId = ?
             ORDER BY ehCriador DESC, em.status ASC, u.nome ASC`,
            [equipeId]
        );
        return linhas;
    },

    listarConvitesPendentes: async (usuarioId) =>
    {
        const [linhas] = await conexao.query(
            `SELECT e.id AS equipeId, e.nome AS equipeNome, e.descricao AS equipeDescricao,
                    em.dataConvite, u.nome AS criadoPorNome
             FROM equipemembro em
             INNER JOIN equipe e ON e.id = em.equipeId
             INNER JOIN usuario u ON u.id = e.criadoPor
             WHERE em.usuarioId = ? AND em.status = 'pendente'
             ORDER BY em.dataConvite DESC`,
            [usuarioId]
        );
        return linhas;
    },

    responder: async (equipeId, usuarioId, novoStatus) =>
    {
        const [resultado] = await conexao.query(
            `UPDATE equipemembro SET status = ?, dataResposta = NOW()
             WHERE equipeId = ? AND usuarioId = ? AND status = 'pendente'`,
            [novoStatus, equipeId, usuarioId]
        );
        return resultado.affectedRows > 0;
    },

    remover: async (equipeId, usuarioId) =>
    {
        const [resultado] = await conexao.query(
            'DELETE FROM equipemembro WHERE equipeId = ? AND usuarioId = ?',
            [equipeId, usuarioId]
        );
        return resultado.affectedRows > 0;
    },

    removerTodosDaEquipe: async (poolOrConexao, equipeId) =>
    {
        const conex = poolOrConexao || conexao;
        const [resultado] = await conex.query('DELETE FROM equipemembro WHERE equipeId = ?', [equipeId]);
        return resultado.affectedRows >= 0;
    },

    souMembroAtivo: async (equipeId, usuarioId) =>
    {
        const [linhas] = await conexao.query(
            `SELECT 1 FROM equipemembro WHERE equipeId = ? AND usuarioId = ? AND status = 'ativo' LIMIT 1`,
            [equipeId, usuarioId]
        );
        return linhas.length > 0;
    },

    conexao,
};

module.exports = modeloEquipeMembro;
