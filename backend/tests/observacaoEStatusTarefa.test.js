const test = require('node:test');
const assert = require('node:assert');
const { after } = require('node:test');
const pool = require('../src/config/database');
const {
    subirServidor, criarUsuario, criarEquipe, adicionarMembroAtivo, criarCliente, criarProduto,
    limpar, encerrar,
} = require('./helpers/fixtures');

after(async () => { await encerrar(); });

const req = (servidor, token, metodo, caminho, corpo) => fetch(`${servidor.url}${caminho}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: corpo ? JSON.stringify(corpo) : undefined,
});

const statusNoBanco = async (tarefaId) =>
    (await pool.query('SELECT status FROM tarefas WHERE id = ?', [tarefaId]))[0][0].status;

test('venda.observacao aceita 255 caracteres e recusa 256', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('obs-255');
    const clienteId = await criarCliente(u.id);
    const produtoId = await criarProduto(u.id);
    const venda = (observacao) => req(servidor, u.token, 'POST', '/api/vendas', {
        clienteId, dataVenda: '2026-11-10', observacao,
        itens: [{ produtoId, quantidade: 1, precoUnitario: 10 }],
    });

    const ok = await venda('a'.repeat(255));
    const corpo = await ok.json();
    assert.strictEqual(ok.status, 201, JSON.stringify(corpo));
    assert.strictEqual(corpo.venda.observacao.length, 255);

    const longa = await venda('a'.repeat(256));
    assert.strictEqual(longa.status, 400);
});

test('venda.observacao é VARCHAR(255) no banco', async () =>
{
    const [[c]] = await pool.query(
        `SELECT COLUMN_TYPE AS tipo, IS_NULLABLE AS nulo FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venda' AND COLUMN_NAME = 'observacao'`
    );
    assert.strictEqual(c.tipo, 'varchar(255)');
    assert.strictEqual(c.nulo, 'YES');
});

test('tarefas.status é ENUM pendente/em andamento/concluida, padrão pendente', async () =>
{
    const [[c]] = await pool.query(
        `SELECT COLUMN_TYPE AS tipo, IS_NULLABLE AS nulo, COLUMN_DEFAULT AS padrao
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tarefas' AND COLUMN_NAME = 'status'`
    );
    assert.strictEqual(c.tipo, "enum('pendente','em andamento','concluida')");
    assert.strictEqual(c.nulo, 'NO');
    assert.strictEqual(c.padrao, 'pendente');
});

test('status geral acompanha as atribuições: pendente -> em andamento -> concluida', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const dono = await criarUsuario('st-dono');
    const m1 = await criarUsuario('st-m1');
    const m2 = await criarUsuario('st-m2');
    const equipeId = await criarEquipe(dono.id);
    await adicionarMembroAtivo(equipeId, m1.id);
    await adicionarMembroAtivo(equipeId, m2.id);

    const criada = await req(servidor, dono.token, 'POST', '/api/tarefas', {
        nome: 'Tarefa de status', equipeId, atribuidos: [m1.id, m2.id],
    });
    const corpo = await criada.json();
    assert.strictEqual(criada.status, 201, JSON.stringify(corpo));
    const tarefaId = corpo.tarefa.id;
    assert.strictEqual(corpo.tarefa.status, 'pendente', 'nova tarefa começa pendente');
    assert.strictEqual(await statusNoBanco(tarefaId), 'pendente');

    const mudar = (u, status) => req(servidor, u.token, 'PUT', `/api/tarefas/${tarefaId}/status`, { status });

    assert.strictEqual((await mudar(m1, 'aceito')).status, 200);
    assert.strictEqual(await statusNoBanco(tarefaId), 'em andamento', 'um membro aceitou');

    assert.strictEqual((await mudar(m1, 'concluido')).status, 200);
    assert.strictEqual(await statusNoBanco(tarefaId), 'em andamento', 'falta um concluir');

    assert.strictEqual((await mudar(m2, 'concluido')).status, 200);
    assert.strictEqual(await statusNoBanco(tarefaId), 'concluida', 'todos concluíram');

    const lista = await (await req(servidor, dono.token, 'GET', '/api/tarefas')).json();
    assert.strictEqual(lista.find((x) => x.id === tarefaId).status, 'concluida');
    const detalhe = await (await req(servidor, dono.token, 'GET', `/api/tarefas/${tarefaId}`)).json();
    assert.strictEqual(detalhe.status, 'concluida');
});

test('remover o único membro que faltava concluir recalcula o status', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const dono = await criarUsuario('st2-dono');
    const m1 = await criarUsuario('st2-m1');
    const m2 = await criarUsuario('st2-m2');
    const equipeId = await criarEquipe(dono.id);
    await adicionarMembroAtivo(equipeId, m1.id);
    await adicionarMembroAtivo(equipeId, m2.id);

    const corpo = await (await req(servidor, dono.token, 'POST', '/api/tarefas', {
        nome: 'Tarefa remover', equipeId, atribuidos: [m1.id, m2.id],
    })).json();
    const tarefaId = corpo.tarefa.id;

    await req(servidor, m1.token, 'PUT', `/api/tarefas/${tarefaId}/status`, { status: 'concluido' });
    assert.strictEqual(await statusNoBanco(tarefaId), 'em andamento');

    const r = await req(servidor, dono.token, 'PUT', `/api/tarefas/${tarefaId}`, {
        nome: 'Tarefa remover', atribuidos: [m1.id],
    });
    assert.strictEqual(r.status, 200, JSON.stringify(await r.clone().json()));
    assert.strictEqual(await statusNoBanco(tarefaId), 'concluida', 'só sobrou quem já concluiu');

    await req(servidor, dono.token, 'PUT', `/api/tarefas/${tarefaId}`, { nome: 'Tarefa remover', atribuidos: [] });
    assert.strictEqual(await statusNoBanco(tarefaId), 'pendente', 'sem atribuições = pendente');
});

test('filtro por status da listagem usa o status geral da tarefa', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const dono = await criarUsuario('st3-dono');
    const m1 = await criarUsuario('st3-m1');
    const equipeId = await criarEquipe(dono.id);
    await adicionarMembroAtivo(equipeId, m1.id);

    const a = (await (await req(servidor, dono.token, 'POST', '/api/tarefas', { nome: 'Fica pendente', equipeId, atribuidos: [m1.id] })).json()).tarefa.id;
    const b = (await (await req(servidor, dono.token, 'POST', '/api/tarefas', { nome: 'Vai andar', equipeId, atribuidos: [m1.id] })).json()).tarefa.id;
    await req(servidor, m1.token, 'PUT', `/api/tarefas/${b}/status`, { status: 'aceito' });

    const filtrar = async (status) =>
        (await (await req(servidor, dono.token, 'GET', `/api/tarefas?status=${encodeURIComponent(status)}`)).json()).map((x) => x.id);

    const andamento = await filtrar('em andamento');
    assert.ok(andamento.includes(b) && !andamento.includes(a));
    const pendentes = await filtrar('pendente');
    assert.ok(pendentes.includes(a) && !pendentes.includes(b));
});
