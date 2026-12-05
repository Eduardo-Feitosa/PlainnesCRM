const conexao = require('../config/database');

const STATUS_CONCLUIDA = 'Concluída';

const STATUS_EM_ABERTO = ['Pendente', 'Em Andamento'];

const numero = (valor) =>
{
    const n = Number(valor);
    return Number.isFinite(n) ? n : 0;
};

const modeloAnalise =
{
    STATUS_CONCLUIDA,
    STATUS_EM_ABERTO,

    metricasPorCliente: async (usuarioId) =>
    {
        const sql = `
            SELECT
                c.id                                   AS clienteId,
                c.nome                                 AS clienteNome,
                c.email                                AS clienteEmail,
                c.telefone                             AS clienteTelefone,
                c.statusCliente                        AS statusCliente,
                c.dataCadastramento                    AS dataCadastramento,
                COUNT(v.id)                            AS totalCompras,
                COALESCE(SUM(v.valorTotal), 0)         AS valorTotal,
                AVG(v.avaliacao)                       AS mediaAvaliacao,
                MAX(v.dataVenda)                       AS ultimaCompra,
                DATEDIFF(CURDATE(), MAX(v.dataVenda))  AS diasSemComprar,
                COALESCE((
                    SELECT SUM(i.quantidade)
                    FROM itemvenda i
                    INNER JOIN venda vi ON vi.id = i.vendaId
                    WHERE vi.clienteId = c.id
                      AND vi.usuarioId = c.usuarioId
                      AND vi.statusVenda = ?
                ), 0)                                  AS totalItens
            FROM cliente c
            -- Os itens entram por subconsulta, e não por JOIN: juntar os itens
            -- repetia a linha da venda uma vez por item e multiplicava
            -- SUM(valorTotal) e distorcia AVG(avaliacao).
            LEFT JOIN venda v
                   ON v.clienteId = c.id
                  AND v.usuarioId = c.usuarioId
                  AND v.statusVenda = ?
            WHERE c.usuarioId = ?
            GROUP BY c.id, c.nome, c.email, c.telefone, c.statusCliente, c.dataCadastramento
        `;
        const [linhas] = await conexao.query(sql, [STATUS_CONCLUIDA, STATUS_CONCLUIDA, usuarioId]);

        return linhas.map((l) => ({
            clienteId: Number(l.clienteId),
            clienteNome: l.clienteNome,
            clienteEmail: l.clienteEmail,
            clienteTelefone: l.clienteTelefone,
            statusCliente: l.statusCliente,
            dataCadastramento: l.dataCadastramento,
            totalCompras: Number(l.totalCompras) || 0,
            valorTotal: numero(l.valorTotal),
            mediaAvaliacao: l.mediaAvaliacao === null ? null : numero(l.mediaAvaliacao),
            ultimaCompra: l.ultimaCompra,
            diasSemComprar: l.diasSemComprar === null ? null : Number(l.diasSemComprar),
            totalItens: Number(l.totalItens) || 0,
        }));
    },

    vendasPorMes: async (usuarioId, meses = 12) =>
    {
        const sql = `
            SELECT
                DATE_FORMAT(v.dataVenda, '%Y-%m')  AS competencia,
                COUNT(*)                           AS totalVendas,
                COALESCE(SUM(v.valorTotal), 0)     AS faturamento
            FROM venda v
            WHERE v.usuarioId = ?
              AND v.statusVenda = ?
              AND v.dataVenda >= DATE_SUB(CURDATE(), INTERVAL ? MONTH)
            GROUP BY competencia
            ORDER BY competencia ASC
        `;
        const [linhas] = await conexao.query(sql, [usuarioId, STATUS_CONCLUIDA, meses]);
        return linhas.map((l) => ({
            competencia: l.competencia,
            totalVendas: Number(l.totalVendas) || 0,
            faturamento: numero(l.faturamento),
        }));
    },

    vendasPorStatus: async (usuarioId) =>
    {
        const sql = `
            SELECT
                v.statusVenda                   AS status,
                COUNT(*)                        AS totalVendas,
                COALESCE(SUM(v.valorTotal), 0)  AS valorTotal
            FROM venda v
            WHERE v.usuarioId = ?
            GROUP BY v.statusVenda
        `;
        const [linhas] = await conexao.query(sql, [usuarioId]);
        return linhas.map((l) => ({
            status: l.status || 'Sem status',
            totalVendas: Number(l.totalVendas) || 0,
            valorTotal: numero(l.valorTotal),
        }));
    },

    vendasPorCanal: async (usuarioId) =>
    {
        const sql = `
            SELECT
                COALESCE(NULLIF(TRIM(v.canal), ''), 'Não informado') AS canal,
                COUNT(*)                                             AS totalVendas,
                COALESCE(SUM(v.valorTotal), 0)                       AS valorTotal
            FROM venda v
            WHERE v.usuarioId = ?
              AND v.statusVenda = ?
            GROUP BY canal
            ORDER BY totalVendas DESC
        `;
        const [linhas] = await conexao.query(sql, [usuarioId, STATUS_CONCLUIDA]);
        return linhas.map((l) => ({
            canal: l.canal,
            totalVendas: Number(l.totalVendas) || 0,
            valorTotal: numero(l.valorTotal),
        }));
    },

    topProdutos: async (usuarioId, limite = 10) =>
    {
        const sql = `
            SELECT
                p.id                                  AS produtoId,
                p.nome                                AS produtoNome,
                p.nicho                               AS nicho,
                p.classificacaoPorPreco               AS classificacaoPorPreco,
                COALESCE(SUM(i.quantidade), 0)                    AS unidadesVendidas,
                COALESCE(SUM(i.precoUnitario * i.quantidade), 0)  AS receita,
                AVG(v.avaliacao)                      AS mediaAvaliacao
            FROM itemvenda i
            INNER JOIN venda v   ON v.id = i.vendaId
            INNER JOIN produto p ON p.id = i.produtoId
            WHERE v.usuarioId = ?
              AND v.statusVenda = ?
            GROUP BY p.id, p.nome, p.nicho, p.classificacaoPorPreco
            ORDER BY unidadesVendidas DESC, receita DESC
            LIMIT ?
        `;
        const [linhas] = await conexao.query(sql, [usuarioId, STATUS_CONCLUIDA, limite]);
        return linhas.map((l) => ({
            produtoId: Number(l.produtoId),
            produtoNome: l.produtoNome,
            nicho: l.nicho,
            classificacaoPorPreco: l.classificacaoPorPreco,
            unidadesVendidas: Number(l.unidadesVendidas) || 0,
            receita: numero(l.receita),
            mediaAvaliacao: l.mediaAvaliacao === null ? null : numero(l.mediaAvaliacao),
        }));
    },

    vendasPorClassificacaoPreco: async (usuarioId) =>
    {
        const sql = `
            SELECT
                COALESCE(NULLIF(TRIM(p.classificacaoPorPreco), ''), 'Não classificado') AS classificacao,
                COALESCE(SUM(i.quantidade), 0)                                          AS unidadesVendidas,
                COALESCE(SUM(i.precoUnitario * i.quantidade), 0)                        AS receita
            FROM itemvenda i
            INNER JOIN venda v   ON v.id = i.vendaId
            INNER JOIN produto p ON p.id = i.produtoId
            WHERE v.usuarioId = ?
              AND v.statusVenda = ?
            GROUP BY classificacao
            ORDER BY unidadesVendidas DESC
        `;
        const [linhas] = await conexao.query(sql, [usuarioId, STATUS_CONCLUIDA]);
        return linhas.map((l) => ({
            classificacao: l.classificacao,
            unidadesVendidas: Number(l.unidadesVendidas) || 0,
            receita: numero(l.receita),
        }));
    },

    produtosPorNicho: async (usuarioId) =>
    {
        const sql = `
            SELECT
                COALESCE(NULLIF(TRIM(p.nicho), ''), 'Sem nicho') AS nicho,
                COUNT(*)                                         AS totalProdutos,
                AVG(p.valor)                                     AS valorMedio
            FROM produto p
            WHERE p.usuarioId = ?
            GROUP BY nicho
            ORDER BY totalProdutos DESC
        `;
        const [linhas] = await conexao.query(sql, [usuarioId]);
        return linhas.map((l) => ({
            nicho: l.nicho,
            totalProdutos: Number(l.totalProdutos) || 0,
            valorMedio: numero(l.valorMedio),
        }));
    },

    produtosDeVendasBemAvaliadas: async (usuarioId, limite = 10) =>
    {
        const sql = `
            SELECT
                p.id                              AS produtoId,
                p.nome                            AS produtoNome,
                COUNT(i.id)                       AS ocorrencias,
                AVG(v.avaliacao)                  AS mediaAvaliacao
            FROM itemvenda i
            INNER JOIN venda v   ON v.id = i.vendaId
            INNER JOIN produto p ON p.id = i.produtoId
            WHERE v.usuarioId = ?
              AND v.statusVenda = ?
              AND v.avaliacao >= 4
            GROUP BY p.id, p.nome
            ORDER BY ocorrencias DESC, mediaAvaliacao DESC
            LIMIT ?
        `;
        const [linhas] = await conexao.query(sql, [usuarioId, STATUS_CONCLUIDA, limite]);
        return linhas.map((l) => ({
            produtoId: Number(l.produtoId),
            produtoNome: l.produtoNome,
            ocorrencias: Number(l.ocorrencias) || 0,
            mediaAvaliacao: l.mediaAvaliacao === null ? null : numero(l.mediaAvaliacao),
        }));
    },

    melhoresVendas: async (usuarioId, limite = 10) =>
    {
        const sql = `
            SELECT
                v.id                              AS vendaId,
                v.dataVenda                       AS dataVenda,
                v.valorTotal                      AS valorTotal,
                v.avaliacao                       AS avaliacao,
                v.canal                           AS canal,
                v.clienteId                       AS clienteId,
                c.nome                            AS clienteNome,
                COALESCE(SUM(i.quantidade), 0)    AS totalItens
            FROM venda v
            LEFT JOIN cliente c   ON c.id = v.clienteId
            LEFT JOIN itemvenda i ON i.vendaId = v.id
            WHERE v.usuarioId = ?
              AND v.statusVenda = ?
            GROUP BY v.id, v.dataVenda, v.valorTotal, v.avaliacao, v.canal, v.clienteId, c.nome
            ORDER BY v.valorTotal DESC
            LIMIT ?
        `;
        const [linhas] = await conexao.query(sql, [usuarioId, STATUS_CONCLUIDA, limite]);
        return linhas.map((l) => ({
            vendaId: Number(l.vendaId),
            dataVenda: l.dataVenda,
            valorTotal: numero(l.valorTotal),
            avaliacao: l.avaliacao === null ? null : Number(l.avaliacao),
            canal: l.canal,
            clienteId: l.clienteId === null ? null : Number(l.clienteId),
            clienteNome: l.clienteNome,
            totalItens: Number(l.totalItens) || 0,
        }));
    },

    distribuicaoAvaliacoes: async (usuarioId) =>
    {
        const sql = `
            SELECT
                v.avaliacao   AS avaliacao,
                COUNT(*)      AS totalVendas
            FROM venda v
            WHERE v.usuarioId = ?
              AND v.statusVenda = ?
              AND v.avaliacao IS NOT NULL
            GROUP BY v.avaliacao
            ORDER BY v.avaliacao ASC
        `;
        const [linhas] = await conexao.query(sql, [usuarioId, STATUS_CONCLUIDA]);
        return linhas.map((l) => ({
            avaliacao: Number(l.avaliacao),
            totalVendas: Number(l.totalVendas) || 0,
        }));
    },

    ticketMedioPorMes: async (usuarioId, meses = 12) =>
    {
        const sql = `
            SELECT
                DATE_FORMAT(v.dataVenda, '%Y-%m') AS competencia,
                AVG(v.valorTotal)                 AS ticketMedio
            FROM venda v
            WHERE v.usuarioId = ?
              AND v.statusVenda = ?
              AND v.dataVenda >= DATE_SUB(CURDATE(), INTERVAL ? MONTH)
            GROUP BY competencia
            ORDER BY competencia ASC
        `;
        const [linhas] = await conexao.query(sql, [usuarioId, STATUS_CONCLUIDA, meses]);
        return linhas.map((l) => ({
            competencia: l.competencia,
            ticketMedio: numero(l.ticketMedio),
        }));
    },

    leadsNoFunil: async (usuarioId, limite = 10) =>
    {
        const sql = `
            SELECT
                c.id                            AS clienteId,
                c.nome                          AS clienteNome,
                COUNT(v.id)                     AS vendasEmAberto,
                COALESCE(SUM(v.valorTotal), 0)  AS valorEmAberto,
                MAX(v.dataVenda)                AS ultimaMovimentacao
            FROM cliente c
            INNER JOIN venda v
                    ON v.clienteId = c.id
                   AND v.usuarioId = c.usuarioId
                   AND v.statusVenda IN (?, ?)
            WHERE c.usuarioId = ?
              AND NOT EXISTS (
                    SELECT 1 FROM venda vc
                     WHERE vc.clienteId = c.id
                       AND vc.usuarioId = c.usuarioId
                       AND vc.statusVenda = ?
              )
            GROUP BY c.id, c.nome
            ORDER BY valorEmAberto DESC
            LIMIT ?
        `;
        const [linhas] = await conexao.query(
            sql,
            [STATUS_EM_ABERTO[0], STATUS_EM_ABERTO[1], usuarioId, STATUS_CONCLUIDA, limite]
        );
        return linhas.map((l) => ({
            clienteId: Number(l.clienteId),
            clienteNome: l.clienteNome,
            vendasEmAberto: Number(l.vendasEmAberto) || 0,
            valorEmAberto: numero(l.valorEmAberto),
            ultimaMovimentacao: l.ultimaMovimentacao,
        }));
    },
};

module.exports = modeloAnalise;
