const test = require('node:test');
const { after } = require('node:test');
const assert = require('node:assert');
const { subirServidor, criarUsuario, criarEquipe, adicionarMembroAtivo, limpar, encerrar } = require('./fixtures');

after(async () => { await encerrar(); });

test('fixtures sobem servidor, usuário e equipe', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const dono = await criarUsuario('dono');
    assert.ok(dono.id > 0);
    assert.ok(dono.token.length > 20);

    const equipeId = await criarEquipe(dono.id);
    assert.ok(equipeId > 0);

    const membro = await criarUsuario('membro');
    await adicionarMembroAtivo(equipeId, membro.id);

    const resposta = await fetch(`${servidor.url}/api/equipes`, {
        headers: { Authorization: `Bearer ${dono.token}` },
    });
    assert.strictEqual(resposta.status, 200);
    const equipes = await resposta.json();
    assert.ok(equipes.some((e) => e.id === equipeId));
});

const { criarCliente, criarProduto, criarVenda, criarItemVenda } = require('./fixtures');
const pool = require('../../src/config/database');

test('fixtures criam cliente, produto, venda e item de venda', async (t) =>
{
    t.after(async () => { await limpar(); });

    const dono = await criarUsuario('crm');

    const clienteId = await criarCliente(dono.id, {
        nome: 'Cliente Fixture', email: 'fixture@teste.local', telefone: '11911112222',
    });
    assert.ok(clienteId > 0);

    const produtoId = await criarProduto(dono.id, { nome: 'Produto Fixture', valor: 250 });
    assert.ok(produtoId > 0);

    const vendaId = await criarVenda(dono.id, clienteId, {
        dataVenda: '2026-08-10', valorTotal: 250, avaliacao: 5, statusVenda: 'Concluída',
    });
    assert.ok(vendaId > 0);

    const itemId = await criarItemVenda(vendaId, produtoId, 250);
    assert.ok(itemId > 0);

    const [linhas] = await pool.query(
        `SELECT c.nome, c.email, c.telefone, v.valorTotal, v.statusVenda, i.precoUnitario
           FROM venda v
           INNER JOIN cliente c   ON c.id = v.clienteId
           INNER JOIN itemvenda i ON i.vendaId = v.id
          WHERE v.id = ?`,
        [vendaId]
    );
    assert.strictEqual(linhas.length, 1);
    assert.strictEqual(linhas[0].nome, 'Cliente Fixture');
    assert.strictEqual(linhas[0].email, 'fixture@teste.local');
    assert.strictEqual(linhas[0].statusVenda, 'Concluída');
    assert.strictEqual(Number(linhas[0].precoUnitario), 250);
});
