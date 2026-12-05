import { API_URL } from '../config/api';
import type { ErroApi } from './vendas';

const token = () => localStorage.getItem('token');

const headers = (): Record<string, string> =>
{
    const t = token();
    return { ...(t ? { Authorization: `Bearer ${t}` } : {}) };
};

export interface ClientePontuado
{
    clienteId: number;
    clienteNome: string;
    statusCliente: string | null;
    totalCompras: number;
    valorTotal: number;
    mediaAvaliacao: number | null;
    ultimaCompra: string | null;
    diasSemComprar: number | null;
    totalItens: number;
    itensPorCompra: number;
    notaRecencia: number;
    notaFrequencia: number;
    notaMonetario: number;
    notaAvaliacao: number;
    score: number;
    scorePercentual: number;
    segmento: string;
}

export interface LeadFunil
{
    clienteId: number;
    clienteNome: string;
    vendasEmAberto: number;
    valorEmAberto: number;
    ultimaMovimentacao: string | null;
}

export interface ProdutoRanking
{
    produtoId: number;
    produtoNome: string;
    nicho: string | null;
    classificacaoPorPreco: string | null;
    unidadesVendidas: number;
    receita: number;
    mediaAvaliacao: number | null;
}

export interface VendaRanking
{
    vendaId: number;
    dataVenda: string;
    valorTotal: number;
    avaliacao: number | null;
    canal: string | null;
    clienteId: number | null;
    clienteNome: string | null;
    totalItens: number;
}

export interface PontoMensal
{
    competencia: string;
    totalVendas: number;
    faturamento: number;
}

export interface VendaPorStatus
{
    status: string;
    totalVendas: number;
    valorTotal: number;
}

export interface VendaPorCanal
{
    canal: string;
    totalVendas: number;
    valorTotal: number;
}

export interface ClassificacaoPreco
{
    classificacao: string;
    unidadesVendidas: number;
    receita: number;
}

export interface AnaliseGeral
{
    criterioNota: 'quintil' | 'faixa';
    pesos: Record<string, number>;
    melhorVenda: VendaRanking | null;
    melhorCliente: ClientePontuado | null;
    melhorProduto: ProdutoRanking | null;
    melhoresClientes: ClientePontuado[];
    clientesMenosProvaveis: ClientePontuado[];
    leadsNoFunil: LeadFunil[];
    clientesParaReativar: ClientePontuado[];
    vendasPorMes: PontoMensal[];
    vendasPorStatus: VendaPorStatus[];
    topProdutos: ProdutoRanking[];
    vendasPorClassificacaoPreco: ClassificacaoPreco[];
}

export interface AnaliseClientes
{
    criterioNota: 'quintil' | 'faixa';
    pesos: Record<string, number>;
    totalClientes: number;
    clientesQueCompraram: number;
    melhoresClientes: ClientePontuado[];
    clientesMenosProvaveis: ClientePontuado[];
    leadsNoFunil: LeadFunil[];
    clientesParaReativar: ClientePontuado[];
    distribuicaoSegmentos: { segmento: string; total: number }[];
    mediaEixos: { eixo: string; nota: number }[];
}

export interface AnaliseProdutos
{
    melhorProduto: ProdutoRanking | null;
    topProdutos: ProdutoRanking[];
    menosVendidos: ProdutoRanking[];
    vendasPorClassificacaoPreco: ClassificacaoPreco[];
    produtosPorNicho: { nicho: string; totalProdutos: number; valorMedio: number }[];
    produtosBemAvaliados: { produtoId: number; produtoNome: string; ocorrencias: number; mediaAvaliacao: number | null }[];
}

export interface AnaliseVendas
{
    melhorVenda: VendaRanking | null;
    melhoresVendas: VendaRanking[];
    vendasPorMes: PontoMensal[];
    vendasPorStatus: VendaPorStatus[];
    vendasPorCanal: VendaPorCanal[];
    distribuicaoAvaliacoes: { avaliacao: number; totalVendas: number }[];
    ticketMedioPorMes: { competencia: string; ticketMedio: number }[];
    funil: { etapa: string; total: number }[];
    taxaConversao: number;
    taxaCancelamento: number;
}

const buscar = async <T>(caminho: string, mensagemErro: string): Promise<T> =>
{
    const r = await fetch(`${API_URL}/analise/${caminho}`, { headers: headers() });

    if (r.status === 401)
    {
        const j: ErroApi = await r.json().catch(() => ({}));
        return Promise.reject(j);
    }
    if (!r.ok)
    {
        const j: ErroApi = await r.json().catch(() => ({ erro: mensagemErro }));
        return Promise.reject(j);
    }

    return r.json() as Promise<T>;
};

export const buscarAnaliseGeral = () =>
    buscar<AnaliseGeral>('geral', 'Falha ao carregar a análise geral.');

export const buscarAnaliseClientes = () =>
    buscar<AnaliseClientes>('clientes', 'Falha ao carregar a análise de clientes.');

export const buscarAnaliseProdutos = () =>
    buscar<AnaliseProdutos>('produtos', 'Falha ao carregar a análise de produtos.');

export const buscarAnaliseVendas = () =>
    buscar<AnaliseVendas>('vendas', 'Falha ao carregar a análise de vendas.');
