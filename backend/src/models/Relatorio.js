const conexao = require('../config/database');
const modeloAnalise = require('./Analise');

const { STATUS_CONCLUIDA, STATUS_EM_ABERTO } = modeloAnalise;

const numero = (valor) =>
{
    const n = Number(valor);
    return Number.isFinite(n) ? n : 0;
};

const inteiroOuNulo = (valor) => (valor === null || valor === undefined ? null : Number(valor));

const mapearContato = (l) => ({
    clienteId: Number(l.clienteId),
    clienteNome: l.clienteNome,
    email: l.email,
    telefone: l.telefone,
    ultimaCompra: l.ultimaCompra || null,
    valorTotal: numero(l.valorTotal),
    totalCompras: Number(l.totalCompras) || 0,
    diasSemComprar: inteiroOuNulo(l.diasSemComprar),
});

const modeloRelatorio =
{
    vendasEmAberto: async (usuarioId) =>
    {
        const sql = `
            SELECT
                v.id                                AS id,
                v.clienteId                         AS clienteId,
                c.nome                              AS clienteNome,
                c.email                             AS clienteEmail,
                c.telefone                          AS clienteTelefone,
                v.dataVenda                         AS dataVenda,
                v.valorTotal                        AS valorTotal,
                v.statusVenda                       AS statusVenda,
                v.canal                             AS canal,
                DATEDIFF(CURDATE(), v.dataVenda)    AS diasParado
            FROM venda v
            INNER JOIN cliente c ON c.id = v.clienteId AND c.usuarioId = v.usuarioId
            WHERE v.usuarioId = ?
              AND v.statusVenda IN (?, ?)
            ORDER BY v.valorTotal DESC, diasParado DESC
        `;
        const [linhas] = await conexao.query(
            sql,
            [usuarioId, STATUS_EM_ABERTO[0], STATUS_EM_ABERTO[1]]
        );
        return linhas.map((l) => ({
            id: Number(l.id),
            clienteId: Number(l.clienteId),
            clienteNome: l.clienteNome,
            clienteEmail: l.clienteEmail,
            clienteTelefone: l.clienteTelefone,
            dataVenda: l.dataVenda,
            valorTotal: numero(l.valorTotal),
            statusVenda: l.statusVenda,
            canal: l.canal,
            diasParado: inteiroOuNulo(l.diasParado),
        }));
    },

    tarefasAbertasDoUsuario: async (usuarioId) =>
    {
        const sql = `
            SELECT
                t.id                 AS id,
                t.nome               AS nome,
                t.descricao          AS descricao,
                t.prazo              AS prazo,
                e.nome               AS equipeNome,
                tm.statusAtribuicao  AS statusAtribuicao,
                CASE WHEN t.prazo IS NULL THEN NULL
                     ELSE DATEDIFF(DATE(t.prazo), CURDATE())
                END                  AS diasParaPrazo
            FROM tarefamembro tm
            INNER JOIN tarefas t ON t.id = tm.tarefaId
            INNER JOIN equipe  e ON e.id = t.equipeId
            WHERE tm.usuarioId = ?
              AND tm.statusAtribuicao <> 'concluido'
            ORDER BY (t.prazo IS NULL) ASC, t.prazo ASC, t.id DESC
        `;
        const [linhas] = await conexao.query(sql, [usuarioId]);
        return linhas.map((l) => ({
            id: Number(l.id),
            nome: l.nome,
            descricao: l.descricao,
            prazo: l.prazo,
            equipeNome: l.equipeNome,
            statusAtribuicao: l.statusAtribuicao,
            diasParaPrazo: inteiroOuNulo(l.diasParaPrazo),
        }));
    },

    clientesInativos: async (usuarioId) =>
    {
        const sql = `
            SELECT
                c.id                                   AS clienteId,
                c.nome                                 AS clienteNome,
                c.email                                AS email,
                c.telefone                             AS telefone,
                MAX(v.dataVenda)                       AS ultimaCompra,
                COALESCE(SUM(v.valorTotal), 0)         AS valorTotal,
                COUNT(v.id)                            AS totalCompras,
                DATEDIFF(CURDATE(), MAX(v.dataVenda))  AS diasSemComprar
            FROM cliente c
            LEFT JOIN venda v
                   ON v.clienteId = c.id
                  AND v.usuarioId = c.usuarioId
                  AND v.statusVenda = ?
            WHERE c.usuarioId = ?
              AND c.statusCliente = 'Inativo'
            GROUP BY c.id, c.nome, c.email, c.telefone
            ORDER BY valorTotal DESC
        `;
        const [linhas] = await conexao.query(sql, [STATUS_CONCLUIDA, usuarioId]);
        return linhas.map(mapearContato);
    },

    clientesSemComprar: async (usuarioId, dias) =>
    {
        const sql = `
            SELECT
                c.id                                   AS clienteId,
                c.nome                                 AS clienteNome,
                c.email                                AS email,
                c.telefone                             AS telefone,
                MAX(v.dataVenda)                       AS ultimaCompra,
                COALESCE(SUM(v.valorTotal), 0)         AS valorTotal,
                COUNT(v.id)                            AS totalCompras,
                DATEDIFF(CURDATE(), MAX(v.dataVenda))  AS diasSemComprar
            FROM cliente c
            LEFT JOIN venda v
                   ON v.clienteId = c.id
                  AND v.usuarioId = c.usuarioId
                  AND v.statusVenda = ?
            WHERE c.usuarioId = ?
            GROUP BY c.id, c.nome, c.email, c.telefone
            HAVING ultimaCompra IS NULL OR diasSemComprar >= ?
            ORDER BY valorTotal DESC, diasSemComprar DESC
        `;
        const [linhas] = await conexao.query(sql, [STATUS_CONCLUIDA, usuarioId, dias]);
        return linhas.map(mapearContato);
    },

    resumoDoNegocio: async (usuarioId) =>
    {
        const sql = `
            SELECT
                (SELECT COUNT(*) FROM cliente WHERE usuarioId = ?) AS totalClientes,
                (SELECT COUNT(*) FROM cliente WHERE usuarioId = ? AND statusCliente = 'Ativo') AS clientesAtivos,
                (SELECT COUNT(*) FROM venda WHERE usuarioId = ? AND statusVenda = ?) AS vendasConcluidas,
                (SELECT COALESCE(SUM(valorTotal), 0) FROM venda WHERE usuarioId = ? AND statusVenda = ?) AS faturamentoTotal,
                (SELECT COALESCE(SUM(valorTotal), 0) FROM venda
                  WHERE usuarioId = ? AND statusVenda = ?
                    AND dataVenda >= DATE_FORMAT(CURDATE(), '%Y-%m-01')) AS faturamentoMes
        `;
        const [linhas] = await conexao.query(sql, [
            usuarioId, usuarioId,
            usuarioId, STATUS_CONCLUIDA,
            usuarioId, STATUS_CONCLUIDA,
            usuarioId, STATUS_CONCLUIDA,
        ]);

        const l = linhas[0] || {};
        const vendasConcluidas = Number(l.vendasConcluidas) || 0;
        const faturamentoTotal = numero(l.faturamentoTotal);

        return {
            totalClientes: Number(l.totalClientes) || 0,
            clientesAtivos: Number(l.clientesAtivos) || 0,
            vendasConcluidas,
            faturamentoTotal,
            faturamentoMes: numero(l.faturamentoMes),
            ticketMedio: vendasConcluidas > 0
                ? Number((faturamentoTotal / vendasConcluidas).toFixed(2))
                : 0,
        };
    },
};

module.exports = modeloRelatorio;
