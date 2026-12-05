const modeloAnalise = require('../models/Analise');
const modeloCliente = require('../models/Cliente');

const MIN_CLIENTES_QUINTIL = 10;

const PESOS = {
    frequencia: 5,
    recencia: 4,
    monetario: 4,
    avaliacao: 3,
};

const SOMA_PESOS = PESOS.frequencia + PESOS.recencia + PESOS.monetario + PESOS.avaliacao;

const TAMANHO_RANKING = 10;

const NOTA_AVALIACAO_NEUTRA = 3;

const limitarNota = (n) => Math.min(5, Math.max(1, Math.round(n)));

const notaPorQuintil = (valor, todosValores, maiorEhMelhor = true) =>
{
    const ordenados = [...todosValores].sort((a, b) => a - b);
    if (!ordenados.length) return 1;

    const menoresOuIguais = ordenados.filter((v) => v <= valor).length;
    const posicaoRelativa = menoresOuIguais / ordenados.length;

    const nota = Math.ceil(posicaoRelativa * 5);
    const notaFinal = maiorEhMelhor ? nota : 6 - nota;

    return limitarNota(notaFinal);
};

const notaPorFaixa = (valor, cortes, notaPadrao = 1) =>
{
    for (const [limite, nota] of cortes)
    {
        if (valor >= limite) return nota;
    }
    return notaPadrao;
};

const notaRecenciaPorFaixa = (dias) =>
{
    if (dias === null) return 1;
    if (dias <= 30)  return 5;
    if (dias <= 60)  return 4;
    if (dias <= 90)  return 3;
    if (dias <= 180) return 2;
    return 1;
};

const pontuarClientes = (clientes) =>
{
    if (!Array.isArray(clientes) || !clientes.length)
    {
        return { pontuados: [], criterioNota: 'faixa' };
    }

    const compradores = clientes.filter((c) => c.totalCompras > 0);
    const usarQuintil = compradores.length >= MIN_CLIENTES_QUINTIL;

    const valoresFrequencia = compradores.map((c) => c.totalCompras);
    const valoresMonetario  = compradores.map((c) => c.valorTotal);
    const valoresRecencia   = compradores.map((c) => c.diasSemComprar ?? 9999);

    const maiorValor = valoresMonetario.length ? Math.max(...valoresMonetario) : 0;

    const pontuados = clientes.map((c) =>
    {
        if (c.totalCompras === 0)
        {
            return {
                ...c,
                notaRecencia: 1,
                notaFrequencia: 1,
                notaMonetario: 1,
                notaAvaliacao: NOTA_AVALIACAO_NEUTRA,
                itensPorCompra: 0,
                score: 1,
                scorePercentual: 0,
                segmento: 'Sem compras',
            };
        }

        const notaFrequencia = usarQuintil
            ? notaPorQuintil(c.totalCompras, valoresFrequencia, true)
            : notaPorFaixa(c.totalCompras, [[5, 5], [4, 4], [3, 3], [2, 2], [1, 1]]);

        const dias = c.diasSemComprar ?? 9999;
        const notaRecencia = usarQuintil
            ? notaPorQuintil(dias, valoresRecencia, false)
            : notaRecenciaPorFaixa(c.diasSemComprar);

        const itensPorCompra = c.totalCompras > 0 ? c.totalItens / c.totalCompras : 0;

        const notaValor = usarQuintil
            ? notaPorQuintil(c.valorTotal, valoresMonetario, true)
            : notaPorFaixa(
                maiorValor > 0 ? (c.valorTotal / maiorValor) * 100 : 0,
                [[80, 5], [60, 4], [40, 3], [20, 2], [0, 1]]
            );

        const notaCesta = notaPorFaixa(itensPorCompra, [[4, 5], [3, 4], [2, 3], [1.5, 2], [0, 1]]);

        const notaMonetario = limitarNota((notaValor * 2 + notaCesta) / 3);

        const notaAvaliacao = c.mediaAvaliacao === null
            ? NOTA_AVALIACAO_NEUTRA
            : limitarNota(c.mediaAvaliacao);

        const score = (
            notaFrequencia * PESOS.frequencia +
            notaRecencia   * PESOS.recencia +
            notaMonetario  * PESOS.monetario +
            notaAvaliacao  * PESOS.avaliacao
        ) / SOMA_PESOS;

        const scoreArredondado = Number(score.toFixed(2));

        return {
            ...c,
            notaRecencia,
            notaFrequencia,
            notaMonetario,
            notaAvaliacao,
            itensPorCompra: Number(itensPorCompra.toFixed(2)),
            score: scoreArredondado,
            scorePercentual: Math.round(((scoreArredondado - 1) / 4) * 100),
            segmento: classificarSegmento(scoreArredondado, notaRecencia, notaFrequencia),
        };
    });

    return { pontuados, criterioNota: usarQuintil ? 'quintil' : 'faixa' };
};

const classificarSegmento = (score, notaRecencia, notaFrequencia) =>
{
    if (notaRecencia <= 2 && notaFrequencia >= 4) return 'Em risco';
    if (score >= 4.5) return 'Campeão';
    if (score >= 3.5) return 'Fiel';
    if (score >= 2.5) return 'Promissor';
    if (notaRecencia <= 2) return 'Hibernando';
    return 'Atenção';
};

const obterUsuarioId = (req) => req?.usuario?.id;

const responderErro = (res, contexto, erro) =>
{
    console.error(`[AnaliseController.${contexto}] erro:`, erro);
    return res.status(500).json({ erro: 'Erro interno do servidor' });
};

const AnaliseController =
{
    _pontuarClientes: pontuarClientes,
    _PESOS: PESOS,

    getGeral: async (req, res) =>
    {
        try
        {
            const usuarioId = obterUsuarioId(req);
            if (!usuarioId) return res.status(401).json({ erro: 'Sessão inválida' });

            await modeloCliente.aplicarRegraInatividade(usuarioId);

            const [
                clientes,
                vendasPorMes,
                vendasPorStatus,
                topProdutos,
                porClassificacao,
                melhoresVendas,
                leads,
            ] = await Promise.all([
                modeloAnalise.metricasPorCliente(usuarioId),
                modeloAnalise.vendasPorMes(usuarioId, 12),
                modeloAnalise.vendasPorStatus(usuarioId),
                modeloAnalise.topProdutos(usuarioId, TAMANHO_RANKING),
                modeloAnalise.vendasPorClassificacaoPreco(usuarioId),
                modeloAnalise.melhoresVendas(usuarioId, 1),
                modeloAnalise.leadsNoFunil(usuarioId, TAMANHO_RANKING),
            ]);

            const { pontuados, criterioNota } = pontuarClientes(clientes);

            const ordenados = pontuados
                .filter((c) => c.totalCompras > 0)
                .sort((a, b) => b.score - a.score);

            const melhoresClientes = ordenados.slice(0, TAMANHO_RANKING);

            const semCompras = pontuados.filter((c) => c.totalCompras === 0);
            const piores = [...semCompras, ...[...ordenados].reverse()]
                .slice(0, TAMANHO_RANKING);

            const reativar = ordenados
                .filter((c) => c.segmento === 'Em risco')
                .slice(0, TAMANHO_RANKING);

            return res.status(200).json({
                criterioNota,
                pesos: PESOS,
                melhorVenda: melhoresVendas[0] ?? null,
                melhorCliente: melhoresClientes[0] ?? null,
                melhorProduto: topProdutos[0] ?? null,
                melhoresClientes,
                clientesMenosProvaveis: piores,
                leadsNoFunil: leads,
                clientesParaReativar: reativar,
                vendasPorMes,
                vendasPorStatus,
                topProdutos,
                vendasPorClassificacaoPreco: porClassificacao,
            });
        }
        catch (e)
        {
            return responderErro(res, 'getGeral', e);
        }
    },

    getClientes: async (req, res) =>
    {
        try
        {
            const usuarioId = obterUsuarioId(req);
            if (!usuarioId) return res.status(401).json({ erro: 'Sessão inválida' });

            await modeloCliente.aplicarRegraInatividade(usuarioId);

            const [clientes, leads] = await Promise.all([
                modeloAnalise.metricasPorCliente(usuarioId),
                modeloAnalise.leadsNoFunil(usuarioId, TAMANHO_RANKING),
            ]);

            const { pontuados, criterioNota } = pontuarClientes(clientes);

            const ordenados = pontuados
                .filter((c) => c.totalCompras > 0)
                .sort((a, b) => b.score - a.score);

            const semCompras = pontuados.filter((c) => c.totalCompras === 0);

            const porSegmento = pontuados.reduce((acc, c) =>
            {
                acc[c.segmento] = (acc[c.segmento] || 0) + 1;
                return acc;
            }, {});

            const distribuicaoSegmentos = Object.entries(porSegmento)
                .map(([segmento, total]) => ({ segmento, total }))
                .sort((a, b) => b.total - a.total);

            const base = ordenados.length ? ordenados : pontuados;
            const media = (campo) => base.length
                ? Number((base.reduce((s, c) => s + c[campo], 0) / base.length).toFixed(2))
                : 0;

            return res.status(200).json({
                criterioNota,
                pesos: PESOS,
                totalClientes: pontuados.length,
                clientesQueCompraram: ordenados.length,
                melhoresClientes: ordenados.slice(0, TAMANHO_RANKING),
                clientesMenosProvaveis: [...semCompras, ...[...ordenados].reverse()].slice(0, TAMANHO_RANKING),
                leadsNoFunil: leads,
                clientesParaReativar: ordenados.filter((c) => c.segmento === 'Em risco').slice(0, TAMANHO_RANKING),
                distribuicaoSegmentos,
                mediaEixos: [
                    { eixo: 'Recência',   nota: media('notaRecencia') },
                    { eixo: 'Frequência', nota: media('notaFrequencia') },
                    { eixo: 'Monetário',  nota: media('notaMonetario') },
                    { eixo: 'Avaliação',  nota: media('notaAvaliacao') },
                ],
            });
        }
        catch (e)
        {
            return responderErro(res, 'getClientes', e);
        }
    },

    getProdutos: async (req, res) =>
    {
        try
        {
            const usuarioId = obterUsuarioId(req);
            if (!usuarioId) return res.status(401).json({ erro: 'Sessão inválida' });

            const [topProdutos, porClassificacao, porNicho, bemAvaliados] = await Promise.all([
                modeloAnalise.topProdutos(usuarioId, TAMANHO_RANKING),
                modeloAnalise.vendasPorClassificacaoPreco(usuarioId),
                modeloAnalise.produtosPorNicho(usuarioId),
                modeloAnalise.produtosDeVendasBemAvaliadas(usuarioId, TAMANHO_RANKING),
            ]);

            const menosVendidos = [...topProdutos].reverse().slice(0, TAMANHO_RANKING);

            return res.status(200).json({
                melhorProduto: topProdutos[0] ?? null,
                topProdutos,
                menosVendidos,
                vendasPorClassificacaoPreco: porClassificacao,
                produtosPorNicho: porNicho,
                produtosBemAvaliados: bemAvaliados,
            });
        }
        catch (e)
        {
            return responderErro(res, 'getProdutos', e);
        }
    },

    getVendas: async (req, res) =>
    {
        try
        {
            const usuarioId = obterUsuarioId(req);
            if (!usuarioId) return res.status(401).json({ erro: 'Sessão inválida' });

            const [porMes, porStatus, porCanal, avaliacoes, ticketMedio, melhores] = await Promise.all([
                modeloAnalise.vendasPorMes(usuarioId, 12),
                modeloAnalise.vendasPorStatus(usuarioId),
                modeloAnalise.vendasPorCanal(usuarioId),
                modeloAnalise.distribuicaoAvaliacoes(usuarioId),
                modeloAnalise.ticketMedioPorMes(usuarioId, 12),
                modeloAnalise.melhoresVendas(usuarioId, TAMANHO_RANKING),
            ]);

            const totalPorStatus = (nome) =>
                porStatus.find((s) => s.status === nome)?.totalVendas ?? 0;

            const pendentes  = totalPorStatus('Pendente');
            const andamento  = totalPorStatus('Em Andamento');
            const concluidas = totalPorStatus('Concluída');
            const canceladas = totalPorStatus('Cancelada');

            const totalEntrou = pendentes + andamento + concluidas + canceladas;

            const funil = [
                { etapa: 'Pendente',     total: pendentes + andamento + concluidas },
                { etapa: 'Em Andamento', total: andamento + concluidas },
                { etapa: 'Concluída',    total: concluidas },
            ];

            return res.status(200).json({
                melhorVenda: melhores[0] ?? null,
                melhoresVendas: melhores,
                vendasPorMes: porMes,
                vendasPorStatus: porStatus,
                vendasPorCanal: porCanal,
                distribuicaoAvaliacoes: avaliacoes,
                ticketMedioPorMes: ticketMedio,
                funil,
                taxaConversao: totalEntrou > 0
                    ? Number(((concluidas / totalEntrou) * 100).toFixed(1))
                    : 0,
                taxaCancelamento: totalEntrou > 0
                    ? Number(((canceladas / totalEntrou) * 100).toFixed(1))
                    : 0,
            });
        }
        catch (e)
        {
            return responderErro(res, 'getVendas', e);
        }
    },
};

module.exports = AnaliseController;
