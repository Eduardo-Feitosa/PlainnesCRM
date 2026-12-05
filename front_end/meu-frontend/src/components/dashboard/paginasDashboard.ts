export type PaginaDashboard = 'geral' | 'clientes' | 'produtos' | 'vendas';

export const PAGINAS: { id: PaginaDashboard; rotulo: string }[] = [
    { id: 'geral',    rotulo: 'Visão geral' },
    { id: 'clientes', rotulo: 'Clientes' },
    { id: 'produtos', rotulo: 'Produtos' },
    { id: 'vendas',   rotulo: 'Vendas' },
];
