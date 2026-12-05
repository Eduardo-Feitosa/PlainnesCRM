const conexao = require('../config/database');
const { quantidadeDoItem, subtotalDoItem } = require('../utils/calculoVenda');

function formatarDecimal(valor)
{
    if (valor === null || valor === undefined || valor === '') return null;
    const n = Number(valor);
    if (!Number.isFinite(n)) return null;
    return Number(n.toFixed(2));
}

function formatarItem(i)
{
    return {
        ...i,
        quantidade: quantidadeDoItem(i),
        precoUnitario: formatarDecimal(i.precoUnitario),
        subtotal: subtotalDoItem(i),
    };
}

const modeloItemVenda =
{
    formatarItem,

    criar: async (vendaId, produtoId, precoUnitario, quantidade = 1) =>
    {
        const [resultado] = await conexao.query(
            `INSERT INTO itemvenda (vendaId, produtoId, quantidade, precoUnitario)
             VALUES (?, ?, ?, ?)`,
            [
                vendaId,
                produtoId,
                quantidadeDoItem({ quantidade }),
                formatarDecimal(precoUnitario),
            ]
        );
        return resultado.insertId;
    },

    criarLote: async (poolOrConexao, vendaId, itens) =>
    {
        const conex = poolOrConexao || conexao;
        for (const item of itens)
        {
            await conex.query(
                `INSERT INTO itemvenda (vendaId, produtoId, quantidade, precoUnitario)
                 VALUES (?, ?, ?, ?)`,
                [
                    vendaId,
                    Number(item.produtoId),
                    quantidadeDoItem(item),
                    formatarDecimal(item.precoUnitario),
                ]
            );
        }
        return true;
    },

    listarPorVendaId: async (vendaId) =>
    {
        const sql = `
            SELECT
                i.id,
                i.vendaId,
                i.produtoId,
                i.quantidade,
                i.precoUnitario,
                p.nome AS produtoNome
            FROM itemvenda i
            INNER JOIN produto p ON p.id = i.produtoId
            WHERE i.vendaId = ?
            ORDER BY i.id ASC
        `;
        const [linhas] = await conexao.query(sql, [vendaId]);
        return linhas.map(formatarItem);
    },

    deletarPorVendaId: async (poolOrConexao, vendaId) =>
    {
        const conex = poolOrConexao || conexao;
        const [resultado] = await conex.query(
            'DELETE FROM itemvenda WHERE vendaId = ?',
            [vendaId]
        );
        return resultado.affectedRows >= 0;
    },
};

module.exports = modeloItemVenda;
