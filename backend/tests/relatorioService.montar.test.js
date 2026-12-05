const test = require('node:test');
const { after } = require('node:test');
const assert = require('node:assert');
const RelatorioService = require('../src/services/RelatorioService');
const {
    criarUsuario, criarCliente, criarProduto, criarVenda, criarItemVenda,
    limpar, encerrar,
} = require('./helpers/fixtures');

after(async () => { await encerrar(); });

const diasAtras = (n) =>
{
    const d = new Date();
    d.setDate(d.getDate() - n);
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mes}-${dia}`;
};

test('montarRelatorio junta destaques, resumo, alertas e listas', async (t) =>
{
    t.after(async () => { await limpar(); });

    const dono = await criarUsuario('montar');

    const campeaoId = await criarCliente(dono.id, {
        nome: 'Campeão', email: 'campeao@teste.local', telefone: '11911112222',
    });
    const frioId = await criarCliente(dono.id, {
        nome: 'Frio', email: 'frio@teste.local', telefone: '11933334444',
    });

    const produtoId = await criarProduto(dono.id, { nome: 'Produto Top', valor: 500 });

    for (const dias of [2, 8, 15])
    {
        const vendaId = await criarVenda(dono.id, campeaoId, {
            valorTotal: 500, avaliacao: 5, statusVenda: 'Concluída', dataVenda: diasAtras(dias),
        });
        await criarItemVenda(vendaId, produtoId, 500);
    }

    await criarVenda(dono.id, frioId, {
        valorTotal: 100, avaliacao: 3, statusVenda: 'Concluída', dataVenda: diasAtras(120),
    });

    await criarVenda(dono.id, frioId, {
        valorTotal: 2000, statusVenda: 'Em Andamento', dataVenda: diasAtras(20),
    });

    const relatorio = await RelatorioService.montarRelatorio(dono.id, {
        nome: 'Dono do Negócio', email: 'dono@teste.local',
    });

    assert.ok(typeof relatorio.geradoEm === 'string' && relatorio.geradoEm.length > 0);
    assert.strictEqual(relatorio.usuario.nome, 'Dono do Negócio');
    assert.ok(['quintil', 'faixa'].includes(relatorio.criterioNota));

    assert.strictEqual(relatorio.resumo.totalClientes, 2);
    assert.strictEqual(relatorio.resumo.vendasConcluidas, 4);
    assert.strictEqual(relatorio.resumo.faturamentoTotal, 1600);

    assert.strictEqual(relatorio.destaques.melhorCliente.clienteNome, 'Campeão');
    assert.strictEqual(relatorio.destaques.melhorCliente.clienteEmail, 'campeao@teste.local');
    assert.strictEqual(relatorio.destaques.melhorCliente.clienteTelefone, '11911112222');
    assert.strictEqual(relatorio.destaques.produtoMaisComprado.produtoNome, 'Produto Top');
    assert.strictEqual(relatorio.destaques.produtoMaisComprado.unidadesVendidas, 3);
    assert.strictEqual(relatorio.destaques.melhorVenda.valorTotal, 500);

    assert.strictEqual(relatorio.vendasEmAberto.length, 1);
    assert.strictEqual(relatorio.vendasEmAberto[0].valorTotal, 2000);
    assert.ok(relatorio.clientesSemComprar.some((c) => c.clienteNome === 'Frio'));
    assert.ok(Array.isArray(relatorio.tarefasAbertas));
    assert.ok(Array.isArray(relatorio.clientesInativos));

    assert.ok(relatorio.alertas.length > 0);
    assert.ok(relatorio.alertas.some((a) => a.tipo === 'venda_parada'));
    for (const a of relatorio.alertas)
    {
        assert.ok(typeof a.prioridade === 'number');
        assert.ok(typeof a.titulo === 'string' && a.titulo.length > 0);
        assert.ok(typeof a.mensagem === 'string' && a.mensagem.length > 0);
    }
});

test('usuário sem nenhum dado devolve relatório vazio, sem quebrar', async (t) =>
{
    t.after(async () => { await limpar(); });

    const vazio = await criarUsuario('montar-vazio');
    const relatorio = await RelatorioService.montarRelatorio(vazio.id, {
        nome: 'Sem Dados', email: 'vazio@teste.local',
    });

    assert.strictEqual(relatorio.resumo.totalClientes, 0);
    assert.strictEqual(relatorio.resumo.ticketMedio, 0);
    assert.strictEqual(relatorio.destaques.melhorCliente, null);
    assert.strictEqual(relatorio.destaques.produtoMaisComprado, null);
    assert.strictEqual(relatorio.destaques.melhorVenda, null);
    assert.deepStrictEqual(relatorio.alertas, []);
    assert.deepStrictEqual(relatorio.vendasEmAberto, []);
});
