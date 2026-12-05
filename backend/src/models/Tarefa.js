const conexao = require('../config/database');

const normaliza = (valor) =>
{
    if (valor === undefined || valor === null) return null;
    if (typeof valor === 'string')
    {
        const limpo = valor.trim();
        return limpo === '' ? null : limpo;
    }
    return valor;
};

const modeloTarefa =
{
    listarVisiveis: async (usuarioId, filtros) =>
    {
        const { equipeId, status, termo, apenasMinhas } = filtros || {};

        const parametros = [usuarioId, usuarioId];
        let sql =
            `SELECT t.*, e.nome AS equipeNome, e.criadoPor AS equipeCriadoPor, u.nome AS criadoPorNome,
                    (SELECT COUNT(*) FROM tarefamembro tmA WHERE tmA.tarefaId = t.id) AS totalAtribuidos,
                    (SELECT COUNT(*) FROM tarefamembro tmC WHERE tmC.tarefaId = t.id AND tmC.statusAtribuicao = 'concluido') AS totalConcluidos,
                    (SELECT tmE.statusAtribuicao FROM tarefamembro tmE WHERE tmE.tarefaId = t.id AND tmE.usuarioId = ?) AS meuStatus
             FROM tarefas t
             INNER JOIN equipe e ON e.id = t.equipeId
             INNER JOIN usuario u ON u.id = t.criadoPor
             INNER JOIN equipemembro em ON em.equipeId = t.equipeId AND em.usuarioId = ? AND em.status = 'ativo'
             WHERE 1 = 1`;

        if (equipeId) { sql += ' AND t.equipeId = ?'; parametros.push(equipeId); }
        if (termo) { sql += ' AND t.nome LIKE ?'; parametros.push(`%${termo}%`); }
        if (status)
        {
            sql += ' AND EXISTS (SELECT 1 FROM tarefamembro tmF WHERE tmF.tarefaId = t.id AND tmF.statusAtribuicao = ?)';
            parametros.push(status);
        }
        if (apenasMinhas)
        {
            sql += ' AND EXISTS (SELECT 1 FROM tarefamembro tmM WHERE tmM.tarefaId = t.id AND tmM.usuarioId = ?)';
            parametros.push(usuarioId);
        }

        sql += ' ORDER BY (t.prazo IS NULL) ASC, t.prazo ASC, t.id DESC';

        const [linhas] = await conexao.query(sql, parametros);
        return linhas;
    },

    buscarPorId: async (id) =>
    {
        const [linhas] = await conexao.query(
            `SELECT t.*, e.nome AS equipeNome, e.criadoPor AS equipeCriadoPor, u.nome AS criadoPorNome
             FROM tarefas t
             INNER JOIN equipe e ON e.id = t.equipeId
             INNER JOIN usuario u ON u.id = t.criadoPor
             WHERE t.id = ?`,
            [id]
        );
        return linhas[0];
    },

    criar: async (poolOrConexao, dados) =>
    {
        const conex = poolOrConexao || conexao;
        const { nome, descricao, prazo, equipeId, criadoPor } = dados;
        const [resultado] = await conex.query(
            `INSERT INTO tarefas (nome, descricao, prazo, equipeId, criadoPor) VALUES (?, ?, ?, ?, ?)`,
            [nome, normaliza(descricao), normaliza(prazo), equipeId, criadoPor]
        );
        return resultado.insertId;
    },

    atualizar: async (poolOrConexao, id, dados) =>
    {
        const conex = poolOrConexao || conexao;
        const { nome, descricao, prazo } = dados;
        const [resultado] = await conex.query(
            `UPDATE tarefas SET nome = ?, descricao = ?, prazo = ? WHERE id = ?`,
            [nome, normaliza(descricao), normaliza(prazo), id]
        );
        return resultado.affectedRows > 0;
    },

    deletar: async (id) =>
    {
        const [resultado] = await conexao.query('DELETE FROM tarefas WHERE id = ?', [id]);
        return resultado.affectedRows > 0;
    },

    conexao,
};

module.exports = modeloTarefa;
