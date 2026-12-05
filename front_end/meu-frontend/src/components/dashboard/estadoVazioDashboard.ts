import type {
    AnaliseClientes, AnaliseGeral, AnaliseProdutos, AnaliseVendas,
} from '../../services/analise';

export const abaGeralVazia = (d: AnaliseGeral): boolean =>
    d.melhorVenda === null
    && d.melhorCliente === null
    && d.melhorProduto === null
    && d.melhoresClientes.length === 0
    && d.clientesMenosProvaveis.length === 0
    && d.leadsNoFunil.length === 0
    && d.clientesParaReativar.length === 0
    && d.vendasPorMes.length === 0
    && d.vendasPorStatus.length === 0
    && d.topProdutos.length === 0
    && d.vendasPorClassificacaoPreco.length === 0;

export const abaClientesVazia = (d: AnaliseClientes): boolean =>
    d.totalClientes === 0
    && d.melhoresClientes.length === 0
    && d.clientesMenosProvaveis.length === 0
    && d.leadsNoFunil.length === 0
    && d.clientesParaReativar.length === 0
    && d.distribuicaoSegmentos.length === 0;

export const abaProdutosVazia = (d: AnaliseProdutos): boolean =>
    d.melhorProduto === null
    && d.topProdutos.length === 0
    && d.menosVendidos.length === 0
    && d.vendasPorClassificacaoPreco.length === 0
    && d.produtosPorNicho.length === 0
    && d.produtosBemAvaliados.length === 0;

export const abaVendasVazia = (d: AnaliseVendas): boolean =>
    d.melhorVenda === null
    && d.melhoresVendas.length === 0
    && d.vendasPorMes.length === 0
    && d.vendasPorStatus.length === 0
    && d.vendasPorCanal.length === 0
    && d.distribuicaoAvaliacoes.length === 0
    && d.ticketMedioPorMes.length === 0
    && d.funil.every((etapa) => etapa.total === 0);
