const test = require('node:test');
const { after } = require('node:test');
const assert = require('node:assert');
const RelatorioPdfService = require('../src/services/RelatorioPdfService');
const { encerrar } = require('./helpers/fixtures');

after(async () => { await encerrar(); });

const relatorioCompleto = {
    geradoEm: '2026-08-18T11:00:00.000Z',
    usuario: { nome: 'Eduardo', email: 'eduardo@teste.local' },
    resumo: {
        totalClientes: 9, clientesAtivos: 7, vendasConcluidas: 5,
        faturamentoTotal: 4200, faturamentoMes: 1500, ticketMedio: 840,
    },
    destaques: {
        melhorCliente: {
            clienteNome: 'Maria Souza', clienteEmail: 'maria@teste.local', clienteTelefone: '11999998888',
            score: 4.7, segmento: 'Campeão', totalCompras: 6, valorTotal: 3000,
        },
        produtoMaisComprado: { produtoNome: 'Consultoria', unidadesVendidas: 8, receita: 2400 },
        melhorVenda: { clienteNome: 'Maria Souza', valorTotal: 900, dataVenda: '2026-08-10' },
    },
    alertas: [{
        tipo: 'reconquista', titulo: 'Contate hoje',
        mensagem: 'João Lima já gastou R$ 2.000,00 com você, mas não compra há 45 dias.',
        email: 'joao@teste.local', telefone: '11977776666',
    }],
    tarefasAbertas: [{ id: 1, nome: 'Enviar proposta', prazo: '2026-08-18 10:00:00', equipeNome: 'Comercial', statusAtribuicao: 'pendente', diasParaPrazo: -1 }],
    vendasEmAberto: [{ id: 5, clienteNome: 'João Lima', valorTotal: 1200, statusVenda: 'Em Andamento', diasParado: 9, clienteEmail: null, clienteTelefone: null }],
    clientesInativos: [{ clienteId: 3, clienteNome: 'Ana', totalCompras: 0, valorTotal: 0, ultimaCompra: null, email: null, telefone: null }],
    clientesSemComprar: [],
};

const relatorioVazio = {
    geradoEm: '2026-08-18T11:00:00.000Z',
    usuario: { nome: 'Novo Usuário', email: 'novo@teste.local' },
    resumo: { totalClientes: 0, clientesAtivos: 0, vendasConcluidas: 0, faturamentoTotal: 0, faturamentoMes: 0, ticketMedio: 0 },
    destaques: { melhorCliente: null, produtoMaisComprado: null, melhorVenda: null },
    alertas: [], tarefasAbertas: [], vendasEmAberto: [], clientesInativos: [], clientesSemComprar: [],
};

const ehPdf = (buffer) => Buffer.isBuffer(buffer) && buffer.subarray(0, 5).toString('latin1') === '%PDF-';

test('gera um PDF válido com o relatório completo', async () =>
{
    const pdf = await RelatorioPdfService.gerarPdf(relatorioCompleto);
    assert.ok(ehPdf(pdf), 'precisa começar com %PDF-');
    assert.ok(pdf.length > 1500, `PDF pequeno demais (${pdf.length} bytes)`);
    assert.match(pdf.subarray(-1024).toString('latin1'), /%%EOF/, 'PDF precisa terminar com %%EOF');
});

test('gera PDF mesmo sem alertas, sem vendas e sem destaques', async () =>
{
    const pdf = await RelatorioPdfService.gerarPdf(relatorioVazio);
    assert.ok(ehPdf(pdf));
});

test('o texto do PDF traz as seções e os dados do relatório', () =>
{
    const linhas = RelatorioPdfService.montarConteudo(relatorioCompleto).map((b) => b.texto).join('\n');
    for (const esperado of [
        'Relatório', 'O QUE PRECISA DA SUA ATENÇÃO', 'não compra há 45 dias', 'joao@teste.local',
        'DESTAQUES', 'Maria Souza', 'Consultoria', 'NÚMEROS DO NEGÓCIO', 'R$ 4.200,00',
        'TAREFAS ATIVAS (1)', 'Enviar proposta', '(vencida)', 'VENDAS EM ANDAMENTO (1)',
        'CLIENTES INATIVOS (1)', 'SEM COMPRAR HÁ 30 DIAS OU MAIS (0)',
    ])
    {
        assert.ok(linhas.includes(esperado), `faltou "${esperado}" no conteúdo do PDF`);
    }
});

test('relatório vazio mostra as mensagens de "nada por aqui"', () =>
{
    const linhas = RelatorioPdfService.montarConteudo(relatorioVazio).map((b) => b.texto).join('\n');
    assert.ok(linhas.includes('Nada urgente hoje.'));
    assert.ok(linhas.includes('ainda não há vendas concluídas.'));
    assert.ok(linhas.includes('Nenhuma tarefa atribuída a você em aberto.'));
});

test('nome do anexo usa a data local do relatório', () =>
{
    assert.match(RelatorioPdfService.nomeArquivo(relatorioCompleto), /^relatorio-plainness-\d{4}-\d{2}-\d{2}\.pdf$/);
    assert.strictEqual(RelatorioPdfService.nomeArquivo({ geradoEm: 'lixo' }), 'relatorio-plainness-hoje.pdf');
});
