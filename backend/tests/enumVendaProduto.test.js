const test = require('node:test');
const assert = require('node:assert');
const { after } = require('node:test');
const pool = require('../src/config/database');
const { subirServidor, criarUsuario, criarCliente, limpar, encerrar } = require('./helpers/fixtures');

after(async () => { await encerrar(); });

const tipoDaColuna = async (tabela, coluna) =>
{
    const [[c]] = await pool.query(
        `SELECT COLUMN_TYPE AS tipo, IS_NULLABLE AS nulo, COLUMN_DEFAULT AS padrao
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [tabela, coluna]
    );
    return c;
};

test('venda.statusVenda é ENUM com os 4 status, obrigatório, padrão Pendente', async () =>
{
    const c = await tipoDaColuna('venda', 'statusVenda');
    assert.strictEqual(c.tipo, "enum('Pendente','Em Andamento','Concluída','Cancelada')");
    assert.strictEqual(c.nulo, 'NO');
    assert.strictEqual(c.padrao, 'Pendente');
});

test('produto.classificacaoPorPreco é ENUM baixo/medio/alto e opcional', async () =>
{
    const c = await tipoDaColuna('produto', 'classificacaoPorPreco');
    assert.strictEqual(c.tipo, "enum('baixo','medio','alto')");
    assert.strictEqual(c.nulo, 'YES');
});

test('o banco recusa status de venda fora da lista', async (t) =>
{
    t.after(async () => { await limpar(); });
    const u = await criarUsuario('enum-status');
    const clienteId = await criarCliente(u.id);
    await assert.rejects(
        pool.query(
            `INSERT INTO venda (usuarioId, clienteId, dataVenda, valorTotal, statusVenda, quantidade)
             VALUES (?, ?, '2026-11-01', 10, 'Fechada', 1)`,
            [u.id, clienteId]
        ),
        /Data truncated|statusVenda/i
    );
});

test('o banco recusa classificação de preço fora da lista', async (t) =>
{
    t.after(async () => { await limpar(); });
    const u = await criarUsuario('enum-classif');
    await assert.rejects(
        pool.query(
            `INSERT INTO produto (usuarioId, nome, valor, classificacaoPorPreco) VALUES (?, 'X', 10, 'premium')`,
            [u.id]
        ),
        /Data truncated|classificacaoPorPreco/i
    );
});

test('produto pode ser cadastrado sem classificação (campo opcional)', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('enum-sem-classif');

    const r = await fetch(`${servidor.url}/api/produtos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u.token}` },
        body: JSON.stringify({ nome: 'Sem faixa', valor: 25 }),
    });
    const corpo = await r.json();
    assert.strictEqual(r.status, 201, JSON.stringify(corpo));
    const [[p]] = await pool.query('SELECT classificacaoPorPreco FROM produto WHERE id = ?', [corpo.id]);
    assert.strictEqual(p.classificacaoPorPreco, null);
});

test('classificação informada com maiúscula é gravada no valor do ENUM', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('enum-classif-api');

    const r = await fetch(`${servidor.url}/api/produtos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u.token}` },
        body: JSON.stringify({ nome: 'Caro', valor: 900, classificacaoPorPreco: 'Alto' }),
    });
    const corpo = await r.json();
    assert.strictEqual(r.status, 201, JSON.stringify(corpo));
    const [[p]] = await pool.query('SELECT classificacaoPorPreco FROM produto WHERE id = ?', [corpo.id]);
    assert.strictEqual(p.classificacaoPorPreco, 'alto');
});
