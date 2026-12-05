const conexao = require('../config/database');

const modeloColaborador =
{
    buscarVinculo: async (usuarioId, colaboradorId) =>
    {
        const [linhas] = await conexao.query(
            `SELECT * FROM colaborador
             WHERE (usuarioId = ? AND colaboradorId = ?)
                OR (usuarioId = ? AND colaboradorId = ?)
             LIMIT 1`,
            [usuarioId, colaboradorId, colaboradorId, usuarioId]
        );
        return linhas[0];
    },

    buscarPorId: async (id) =>
    {
        const [linhas] = await conexao.query('SELECT * FROM colaborador WHERE id = ?', [id]);
        return linhas[0];
    },

    inserir: async (usuarioId, colaboradorId, status) =>
    {
        const [resultado] = await conexao.query(
            `INSERT INTO colaborador (usuarioId, colaboradorId, status, dataSolicitacao, dataResposta)
             VALUES (?, ?, ?, NOW(), NULL)`,
            [usuarioId, colaboradorId, status]
        );
        return resultado.insertId;
    },

    reenviarComoNovoSolicitante: async (id, usuarioId, colaboradorId) =>
    {
        const [resultado] = await conexao.query(
            `UPDATE colaborador SET usuarioId = ?, colaboradorId = ?, status = 'pendente',
                dataSolicitacao = NOW(), dataResposta = NULL
             WHERE id = ?`,
            [usuarioId, colaboradorId, id]
        );
        return resultado.affectedRows > 0;
    },

    listarPendentesRecebidas: async (usuarioId) =>
    {
        const [linhas] = await conexao.query(
            `SELECT c.id, c.usuarioId, c.dataSolicitacao,
                    u.nome AS solicitanteNome, u.nomeUser AS solicitanteNomeUser, u.codigo AS solicitanteCodigo
             FROM colaborador c
             INNER JOIN usuario u ON u.id = c.usuarioId
             WHERE c.colaboradorId = ? AND c.status = 'pendente'
             ORDER BY c.dataSolicitacao DESC`,
            [usuarioId]
        );
        return linhas;
    },

    responder: async (id, colaboradorIdLogado, novoStatus) =>
    {
        const [resultado] = await conexao.query(
            `UPDATE colaborador SET status = ?, dataResposta = NOW()
             WHERE id = ? AND colaboradorId = ? AND status = 'pendente'`,
            [novoStatus, id, colaboradorIdLogado]
        );
        return resultado.affectedRows > 0;
    },

    listarVinculosDoUsuario: async (usuarioId) =>
    {
        const [linhas] = await conexao.query(
            `SELECT usuarioId, colaboradorId FROM colaborador WHERE usuarioId = ? OR colaboradorId = ?`,
            [usuarioId, usuarioId]
        );
        const ids = new Set();
        for (const l of linhas)
        {
            ids.add(l.usuarioId === usuarioId ? l.colaboradorId : l.usuarioId);
        }
        return ids;
    },

    listarAceitos: async (usuarioId) =>
    {
        const [linhas] = await conexao.query(
            `SELECT c.id, c.dataResposta AS dataColaboracao,
                    u.id AS colaboradorUsuarioId, u.nome, u.nomeUser, u.codigo, u.funcao
             FROM colaborador c
             INNER JOIN usuario u ON u.id = IF(c.usuarioId = ?, c.colaboradorId, c.usuarioId)
             WHERE (c.usuarioId = ? OR c.colaboradorId = ?) AND c.status = 'aceito'
             ORDER BY u.nome ASC`,
            [usuarioId, usuarioId, usuarioId]
        );
        return linhas;
    },

    remover: async (id, usuarioId) =>
    {
        const [resultado] = await conexao.query(
            `DELETE FROM colaborador
             WHERE id = ? AND (usuarioId = ? OR colaboradorId = ?) AND status = 'aceito'`,
            [id, usuarioId, usuarioId]
        );
        return resultado.affectedRows > 0;
    },

    buscarAceitosPorTermo: async (usuarioId, termo) =>
    {
        const termoLike = `%${termo}%`;
        const codigoNumerico = /^\d{1,10}$/.test(termo) ? Number(termo) : null;

        const [linhas] = await conexao.query(
            `SELECT u.id, u.nome, u.nomeUser, u.codigo, u.funcao, u.tipoPerfil
             FROM colaborador c
             INNER JOIN usuario u ON u.id = IF(c.usuarioId = ?, c.colaboradorId, c.usuarioId)
             WHERE (c.usuarioId = ? OR c.colaboradorId = ?) AND c.status = 'aceito'
               AND (u.nome LIKE ? OR u.nomeUser LIKE ? OR u.codigo = ?)
             ORDER BY u.nome ASC
             LIMIT 10`,
            [usuarioId, usuarioId, usuarioId, termoLike, termoLike, codigoNumerico]
        );
        return linhas;
    },
};

module.exports = modeloColaborador;
