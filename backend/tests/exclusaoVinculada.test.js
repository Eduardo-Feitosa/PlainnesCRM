const test = require('node:test');
const assert = require('node:assert');
const { after } = require('node:test');
const pool = require('../src/config/database');
const {
    subirServidor, criarUsuario, criarCliente, criarProduto, criarVenda, criarItemVenda,
    limpar, encerrar,
} = require('./helpers/fixtures');

after(async () => { await encerrar(); });

const MSG028 = 'Não é possível excluir o cliente pois ele está associado a vendas.';
const MSG032 = 'Não é possível excluir o produto pois ele está associado a vendas.';

const excluir = (servidor, token, caminho) => fetch(`${servidor.url}${caminho}`, {
    method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
});

const conta = async (sql, params) => (await pool.query(sql, params))[0][0].n;

test('cliente com venda não é excluído (MSG028) e a venda continua existindo', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('excl-cliente');
    const clienteId = await criarCliente(u.id);
    const vendaId = await criarVenda(u.id, clienteId);

    const r = await excluir(servidor, u.token, `/api/clientes/${clienteId}`);
    assert.strictEqual(r.status, 400);
    assert.strictEqual((await r.json()).erro, MSG028);
    assert.strictEqual(await conta('SELECT COUNT(*) n FROM cliente WHERE id = ?', [clienteId]), 1);
    assert.strictEqual(await conta('SELECT COUNT(*) n FROM venda WHERE id = ?', [vendaId]), 1, 'a venda NÃO pode sumir');
});

test('cliente sem venda é excluído normalmente', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('excl-cliente-livre');
    const clienteId = await criarCliente(u.id);

    const r = await excluir(servidor, u.token, `/api/clientes/${clienteId}`);
    assert.strictEqual(r.status, 200);
    assert.strictEqual(await conta('SELECT COUNT(*) n FROM cliente WHERE id = ?', [clienteId]), 0);
});

test('produto usado em venda não é excluído (MSG032) e o item continua na venda', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('excl-produto');
    const clienteId = await criarCliente(u.id);
    const produtoId = await criarProduto(u.id);
    const vendaId = await criarVenda(u.id, clienteId);
    await criarItemVenda(vendaId, produtoId, 100, 2);

    const r = await excluir(servidor, u.token, `/api/produtos/${produtoId}`);
    assert.strictEqual(r.status, 400);
    assert.strictEqual((await r.json()).erro, MSG032);
    assert.strictEqual(await conta('SELECT COUNT(*) n FROM itemvenda WHERE produtoId = ?', [produtoId]), 1, 'o item NÃO pode sumir');
});

test('produto sem venda é excluído normalmente', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('excl-produto-livre');
    const produtoId = await criarProduto(u.id);

    const r = await excluir(servidor, u.token, `/api/produtos/${produtoId}`);
    assert.strictEqual(r.status, 200);
});

test('excluir a venda continua apagando os itens dela', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('excl-venda');
    const clienteId = await criarCliente(u.id);
    const produtoId = await criarProduto(u.id);
    const vendaId = await criarVenda(u.id, clienteId);
    await criarItemVenda(vendaId, produtoId, 100, 1);

    const r = await excluir(servidor, u.token, `/api/vendas/${vendaId}`);
    assert.strictEqual(r.status, 200);
    assert.strictEqual(await conta('SELECT COUNT(*) n FROM itemvenda WHERE vendaId = ?', [vendaId]), 0);
});

test('o banco só aceita sexo Masculino, Feminino ou Outro', async (t) =>
{
    t.after(async () => { await limpar(); });
    const u = await criarUsuario('excl-sexo');
    await assert.rejects(
        pool.query(
            `INSERT INTO cliente (usuarioId, nome, telefone, email, sexo, dataCadastramento)
             VALUES (?, 'X', '11999990000', 'sexo@teste.local', 'Prefiro não informar', '2026-01-10')`,
            [u.id]
        ),
        /check constraint/i
    );
});
