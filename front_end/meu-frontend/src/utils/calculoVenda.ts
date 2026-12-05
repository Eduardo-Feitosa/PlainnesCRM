export const QUANTIDADE_MIN = 1;
export const QUANTIDADE_MAX = 9999;

interface ItemComPreco
{
    precoUnitario: number;
    quantidade?: number;
}

export const quantidadeDoItem = (item: ItemComPreco): number =>
{
    const q = Number(item.quantidade);
    return Number.isInteger(q) && q >= QUANTIDADE_MIN ? q : 1;
};

export const subtotalDoItem = (item: ItemComPreco): number =>
    (Math.round(Number(item.precoUnitario) * 100) * quantidadeDoItem(item)) / 100;

export const totaisDaVenda = (itens: ItemComPreco[]): { valorTotal: number; quantidade: number } =>
{
    let centavos = 0;
    let quantidade = 0;
    for (const item of itens)
    {
        const q = quantidadeDoItem(item);
        centavos += Math.round(Number(item.precoUnitario) * 100) * q;
        quantidade += q;
    }
    return { valorTotal: centavos / 100, quantidade };
};

export const erroQuantidade = (texto: string): string | null =>
{
    const t = texto.trim();
    if (!/^\d+$/.test(t)) return `quantidade deve ser um número inteiro de ${QUANTIDADE_MIN} a ${QUANTIDADE_MAX}`;
    const q = Number(t);
    if (q < QUANTIDADE_MIN || q > QUANTIDADE_MAX)
        return `quantidade deve ser um número inteiro de ${QUANTIDADE_MIN} a ${QUANTIDADE_MAX}`;
    return null;
};
