const test = require('node:test');
const assert = require('node:assert');
const { after } = require('node:test');
const pool = require('../src/config/database');
const modeloAnalise = require('../src/models/Analise');
const {
    subirServidor, criarUsuario, criarCliente, criarProduto, criarVenda, criarItemVenda,
    limpar, encerrar,
} = require('./helpers/fixtures');

after(async () => { await encerrar(); });

const req = (servidor, token, metodo, caminho, corpo) => fetch(`${servidor.url}${caminho}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: corpo ? JSON.stringify(corpo) : undefined,
});

const preparar = async (t, sufixo) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario(sufixo);
    const clienteId = await criarCliente(u.id);
    const p1 = await criarProduto(u.id, { nome: 'Produto A', valor: 10.5 });
    const p2 = await criarProduto(u.id, { nome: 'Produto B', valor: 0.1 });
    return { servidor, u, clienteId, p1, p2 };
};

test('criar venda: valorTotal e quantidade são derivados de preço × quantidade', async (t) =>
{
    const { servidor, u, clienteId, p1, p2 } = await preparar(t, 'vq-criar');

    const r = await req(servidor, u.token, 'POST', '/api/vendas', {
        clienteId, dataVenda: '2026-11-10', statusVenda: 'Concluída',
        quantidade: 99,
        itens: [
            { produtoId: p1, quantidade: 3, precoUnitario: 10.5 },
            { produtoId: p2, quantidade: 7, precoUnitario: 0.1 },
        ],
    });
    const corpo = await r.json();
    assert.strictEqual(r.status, 201, JSON.stringify(corpo));
    assert.strictEqual(corpo.venda.valorTotal, 32.2, '3×10,50 + 7×0,10 = 32,20');
    assert.strictEqual(corpo.venda.quantidade, 10, '3 + 7 unidades');

    const [a, b] = corpo.venda.itens;
    assert.strictEqual(a.quantidade, 3);
    assert.strictEqual(a.subtotal, 31.5);
    assert.strictEqual(b.quantidade, 7);
    assert.strictEqual(b.subtotal, 0.7);

    const [linhas] = await pool.query('SELECT quantidade FROM itemvenda WHERE vendaId = ? ORDER BY id', [corpo.venda.id]);
    assert.deepStrictEqual(linhas.map((l) => l.quantidade), [3, 7], 'quantidade gravada em itemvenda');
});

test('item sem quantidade vale 1 unidade', async (t) =>
{
    const { servidor, u, clienteId, p1 } = await preparar(t, 'vq-padrao');

    const r = await req(servidor, u.token, 'POST', '/api/vendas', {
        clienteId, dataVenda: '2026-11-10', itens: [{ produtoId: p1, precoUnitario: 10.5 }],
    });
    const corpo = await r.json();
    assert.strictEqual(r.status, 201, JSON.stringify(corpo));
    assert.strictEqual(corpo.venda.quantidade, 1);
    assert.strictEqual(corpo.venda.valorTotal, 10.5);
    assert.strictEqual(corpo.venda.itens[0].quantidade, 1);
});

test('quantidade do item precisa ser inteiro de 1 a 9999', async (t) =>
{
    const { servidor, u, clienteId, p1 } = await preparar(t, 'vq-invalida');

    for (const quantidade of [0, -2, 1.5, 10000, 'abc'])
    {
        const r = await req(servidor, u.token, 'POST', '/api/vendas', {
            clienteId, dataVenda: '2026-11-10', itens: [{ produtoId: p1, quantidade, precoUnitario: 10 }],
        });
        assert.strictEqual(r.status, 400, `quantidade ${JSON.stringify(quantidade)} deveria ser recusada`);
    }
});

test('venda que estoura DECIMAL(10,2) é recusada com 400', async (t) =>
{
    const { servidor, u, clienteId, p1 } = await preparar(t, 'vq-estouro');

    const r = await req(servidor, u.token, 'POST', '/api/vendas', {
        clienteId, dataVenda: '2026-11-10', itens: [{ produtoId: p1, quantidade: 9999, precoUnitario: 99999.99 }],
    });
    assert.strictEqual(r.status, 400);
});

test('editar venda recalcula valorTotal e quantidade a partir dos novos itens', async (t) =>
{
    const { servidor, u, clienteId, p1, p2 } = await preparar(t, 'vq-editar');

    const criada = await (await req(servidor, u.token, 'POST', '/api/vendas', {
        clienteId, dataVenda: '2026-11-10', itens: [{ produtoId: p1, quantidade: 1, precoUnitario: 10.5 }],
    })).json();

    const r = await req(servidor, u.token, 'PUT', `/api/vendas/${criada.venda.id}`, {
        clienteId, dataVenda: '2026-11-10', statusVenda: 'Concluída',
        itens: [
            { produtoId: p1, quantidade: 4, precoUnitario: 10.5 },
            { produtoId: p2, quantidade: 2, precoUnitario: 0.1 },
        ],
    });
    const corpo = await r.json();
    assert.strictEqual(r.status, 200, JSON.stringify(corpo));
    assert.strictEqual(corpo.venda.valorTotal, 42.2);
    assert.strictEqual(corpo.venda.quantidade, 6);

    const lista = await (await req(servidor, u.token, 'GET', '/api/vendas')).json();
    const naLista = lista.find((v) => v.id === criada.venda.id);
    assert.deepStrictEqual(naLista.itens.map((i) => [i.quantidade, i.subtotal]), [[4, 42], [2, 0.2]]);
});

test('análise conta unidades e receita pela quantidade do item', async (t) =>
{
    t.after(async () => { await limpar(); });
    const u = await criarUsuario('vq-analise');
    const clienteId = await criarCliente(u.id);
    const p1 = await criarProduto(u.id, { nome: 'Caneca' });

    const v1 = await criarVenda(u.id, clienteId, { valorTotal: 60, quantidade: 3 });
    await criarItemVenda(v1, p1, 20, 3);
    const v2 = await criarVenda(u.id, clienteId, { valorTotal: 40, quantidade: 2 });
    await criarItemVenda(v2, p1, 20, 2);

    const [top] = await modeloAnalise.topProdutos(u.id);
    assert.strictEqual(top.unidadesVendidas, 5, '3 + 2 unidades, não 2 linhas');
    assert.strictEqual(top.receita, 100, '20×3 + 20×2');

    const [faixa] = await modeloAnalise.vendasPorClassificacaoPreco(u.id);
    assert.strictEqual(faixa.unidadesVendidas, 5);
    assert.strictEqual(faixa.receita, 100);

    const melhores = await modeloAnalise.melhoresVendas(u.id);
    assert.strictEqual(melhores.find((v) => v.vendaId === v1).totalItens, 3);
});

test('valor gasto do cliente não é multiplicado pelo número de itens da venda', async (t) =>
{
    t.after(async () => { await limpar(); });
    const u = await criarUsuario('vq-cliente');
    const clienteId = await criarCliente(u.id);
    const pA = await criarProduto(u.id, { nome: 'A' });
    const pB = await criarProduto(u.id, { nome: 'B' });

    const v = await criarVenda(u.id, clienteId, { valorTotal: 100, quantidade: 4 });
    await criarItemVenda(v, pA, 20, 3);
    await criarItemVenda(v, pB, 40, 1);

    const metricas = await modeloAnalise.metricasPorCliente(u.id);
    const c = metricas.find((m) => m.clienteId === clienteId);
    assert.strictEqual(c.valorTotal, 100);
    assert.strictEqual(c.totalCompras, 1);
    assert.strictEqual(c.totalItens, 4, 'unidades: 3 + 1');
});
