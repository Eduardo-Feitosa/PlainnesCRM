const modeloAnalise = require('../models/Analise');
const modeloCliente = require('../models/Cliente');
const modeloRelatorio = require('../models/Relatorio');
const AnaliseController = require('../controllers/AnaliseController');

const DIAS_SEM_COMPRAR = 30;

const NOTA_INSATISFACAO = 2;

const MAX_ALERTAS = 8;

const formatadorMoeda = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
});

const formatarMoeda = (valor) => formatadorMoeda.format(Number(valor) || 0);

const montarAlertas = (dados) =>
{
    const {
        clientesPontuados = [],
        vendasEmAberto = [],
        tarefasAbertas = [],
    } = dados || {};

    const alertas = [];

    const doCliente = (c) => ({
        clienteId: c.clienteId ?? null,
        clienteNome: c.clienteNome ?? null,
        email: c.clienteEmail ?? null,
        telefone: c.clienteTelefone ?? null,
    });

    const emRisco = clientesPontuados
        .filter((c) => c.segmento === 'Em risco')
        .sort((a, b) => b.valorTotal - a.valorTotal);

    for (const c of emRisco)
    {
        alertas.push({
            prioridade: 1,
            tipo: 'reconquista',
            titulo: 'Contate hoje',
            mensagem:
                `${c.clienteNome} já gastou ${formatarMoeda(c.valorTotal)} com você em ` +
                `${c.totalCompras} compra(s), mas não compra há ${c.diasSemComprar} dias.`,
            ...doCliente(c),
        });
    }

    for (const v of vendasEmAberto)
    {
        alertas.push({
            prioridade: 2,
            tipo: 'venda_parada',
            titulo: 'Dinheiro na mesa',
            mensagem:
                `A venda de ${formatarMoeda(v.valorTotal)} para ${v.clienteNome} está ` +
                `"${v.statusVenda}" há ${v.diasParado} dias.`,
            clienteId: v.clienteId ?? null,
            clienteNome: v.clienteNome ?? null,
            email: v.clienteEmail ?? null,
            telefone: v.clienteTelefone ?? null,
        });
    }

    for (const c of clientesPontuados)
    {
        if (c.mediaAvaliacao === null || c.mediaAvaliacao === undefined) continue;
        if (c.mediaAvaliacao > NOTA_INSATISFACAO) continue;

        alertas.push({
            prioridade: 3,
            tipo: 'insatisfacao',
            titulo: 'Cliente insatisfeito',
            mensagem:
                `${c.clienteNome} avaliou as compras com média ` +
                `${Number(c.mediaAvaliacao).toFixed(1)} de 5. Vale entender o que aconteceu.`,
            ...doCliente(c),
        });
    }

    for (const c of clientesPontuados)
    {
        if (c.segmento === 'Em risco') continue;
        if (c.diasSemComprar === null || c.diasSemComprar === undefined) continue;
        if (c.diasSemComprar < DIAS_SEM_COMPRAR) continue;

        alertas.push({
            prioridade: 4,
            tipo: 'sem_comprar',
            titulo: 'Esfriando',
            mensagem: `${c.clienteNome} não faz uma compra há ${c.diasSemComprar} dias.`,
            ...doCliente(c),
        });
    }

    for (const t of tarefasAbertas)
    {
        if (t.diasParaPrazo === null || t.diasParaPrazo === undefined) continue;
        if (t.diasParaPrazo > 0) continue;

        alertas.push({
            prioridade: 5,
            tipo: 'tarefa_prazo',
            titulo: t.diasParaPrazo === 0 ? 'Vence hoje' : 'Prazo vencido',
            mensagem: t.diasParaPrazo === 0
                ? `A tarefa "${t.nome}" vence hoje.`
                : `A tarefa "${t.nome}" venceu há ${Math.abs(t.diasParaPrazo)} dia(s).`,
            clienteId: null,
            clienteNome: null,
            email: null,
            telefone: null,
        });
    }

    return alertas.sort((a, b) => a.prioridade - b.prioridade).slice(0, MAX_ALERTAS);
};

const montarRelatorio = async (usuarioId, usuario) =>
{
    await modeloCliente.aplicarRegraInatividade(usuarioId);

    const [
        metricas,
        topProdutos,
        melhoresVendas,
        resumo,
        vendasEmAberto,
        tarefasAbertas,
        clientesInativos,
        clientesSemComprar,
    ] = await Promise.all([
        modeloAnalise.metricasPorCliente(usuarioId),
        modeloAnalise.topProdutos(usuarioId, 1),
        modeloAnalise.melhoresVendas(usuarioId, 1),
        modeloRelatorio.resumoDoNegocio(usuarioId),
        modeloRelatorio.vendasEmAberto(usuarioId),
        modeloRelatorio.tarefasAbertasDoUsuario(usuarioId),
        modeloRelatorio.clientesInativos(usuarioId),
        modeloRelatorio.clientesSemComprar(usuarioId, DIAS_SEM_COMPRAR),
    ]);

    const { pontuados, criterioNota } = AnaliseController._pontuarClientes(metricas);

    const melhorCliente = pontuados
        .filter((c) => c.totalCompras > 0)
        .sort((a, b) => b.score - a.score)[0] ?? null;

    const alertas = montarAlertas({
        clientesPontuados: pontuados,
        vendasEmAberto,
        tarefasAbertas,
    });

    return {
        geradoEm: new Date().toISOString(),
        usuario: {
            nome: usuario?.nome ?? '',
            email: usuario?.email ?? '',
        },
        criterioNota,
        resumo,
        destaques: {
            melhorCliente,
            produtoMaisComprado: topProdutos[0] ?? null,
            melhorVenda: melhoresVendas[0] ?? null,
        },
        alertas,
        tarefasAbertas,
        vendasEmAberto,
        clientesInativos,
        clientesSemComprar,
    };
};

module.exports = {
    DIAS_SEM_COMPRAR,
    NOTA_INSATISFACAO,
    MAX_ALERTAS,
    formatarMoeda,
    montarAlertas,
    montarRelatorio,
};
