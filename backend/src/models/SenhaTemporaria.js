const conexao = require('../config/database');
const bcrypt = require('bcryptjs');

const MAX_TENTATIVAS = 5;

const modeloSenhaTemporaria =
{
    MAX_TENTATIVAS,

    criar: async (usuarioId, senhaPlana, minutosValidade) =>
    {
        await conexao.query(
            'UPDATE senhatemporaria SET usadaEm = NOW() WHERE usuarioId = ? AND usadaEm IS NULL',
            [usuarioId]
        );

        const senhaCriptografada = await bcrypt.hash(senhaPlana, 10);

        const [resultado] = await conexao.query(
            `INSERT INTO senhatemporaria (usuarioId, senhaHash, dataExpiracao, tentativas, dataCriacao)
             VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE), 0, NOW())`,
            [usuarioId, senhaCriptografada, minutosValidade]
        );

        return resultado.insertId;
    },

    buscarValidaPorUsuario: async (usuarioId) =>
    {
        const [linhas] = await conexao.query(
            `SELECT * FROM senhatemporaria
             WHERE usuarioId = ?
               AND usadaEm IS NULL
               AND dataExpiracao > NOW()
               AND tentativas < ?
             ORDER BY id DESC
             LIMIT 1`,
            [usuarioId, MAX_TENTATIVAS]
        );
        return linhas[0];
    },

    registrarTentativa: async (id) =>
    {
        const [resultado] = await conexao.query(
            'UPDATE senhatemporaria SET tentativas = tentativas + 1 WHERE id = ?',
            [id]
        );
        return resultado.affectedRows > 0;
    },

    marcarComoUsada: async (id) =>
    {
        const [resultado] = await conexao.query(
            'UPDATE senhatemporaria SET usadaEm = NOW() WHERE id = ? AND usadaEm IS NULL',
            [id]
        );
        return resultado.affectedRows > 0;
    },

    contarRecentesPorUsuario: async (usuarioId, minutos) =>
    {
        const [linhas] = await conexao.query(
            `SELECT COUNT(*) AS total FROM senhatemporaria
             WHERE usuarioId = ? AND dataCriacao > DATE_SUB(NOW(), INTERVAL ? MINUTE)`,
            [usuarioId, minutos]
        );
        return Number(linhas[0]?.total || 0);
    },
};

module.exports = modeloSenhaTemporaria;
