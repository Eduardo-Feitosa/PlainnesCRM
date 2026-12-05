const QUANTIDADE_MIN = 1;
const QUANTIDADE_MAX = 9999;

const VALOR_TOTAL_MAX = 99999999.99;

const quantidadeDoItem = (item) =>
{
    const q = Number(item && item.quantidade);
    return Number.isInteger(q) && q >= QUANTIDADE_MIN ? q : 1;
};

const calcularTotaisDaVenda = (itens) =>
{
    let centavos = 0;
    let quantidade = 0;
    for (const item of itens || [])
    {
        const q = quantidadeDoItem(item);
        centavos += Math.round(Number(item.precoUnitario) * 100) * q;
        quantidade += q;
    }
    return { valorTotal: centavos / 100, quantidade };
};

const subtotalDoItem = (item) =>
    (Math.round(Number(item.precoUnitario) * 100) * quantidadeDoItem(item)) / 100;

module.exports = {
    QUANTIDADE_MIN,
    QUANTIDADE_MAX,
    VALOR_TOTAL_MAX,
    quantidadeDoItem,
    calcularTotaisDaVenda,
    subtotalDoItem,
};
