const test = require('node:test');
const assert = require('node:assert');
const { after } = require('node:test');
const pool = require('../src/config/database');
const RelatorioService = require('../src/services/RelatorioService');
const { subirServidor, criarUsuario, criarCliente, criarProduto, limpar, encerrar } = require('./helpers/fixtures');

after(async () => { await encerrar(); });

const req = (servidor, token, metodo, caminho, corpo) => fetch(`${servidor.url}${caminho}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: corpo ? JSON.stringify(corpo) : undefined,
});

const statusDe = async (clienteId) =>
{
    const [[c]] = await pool.query(
        `SELECT statusCliente, DATEDIFF(CURDATE(), ultimaInteracao) AS dias FROM cliente WHERE id = ?`,
        [clienteId]
    );
    return c;
};

const hojeNoBanco = async () =>
{
    const [[r]] = await pool.query(`SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS hoje`);
    return r.hoje;
};

test('listar clientes inativa quem está há MAIS de 30 dias sem interação', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('rn003-listar');

    const velho = await criarCliente(u.id, { nome: 'Sumido', diasSemInteracao: 31 });
    const limite = await criarCliente(u.id, { nome: 'No limite', diasSemInteracao: 30 });
    const recente = await criarCliente(u.id, { nome: 'Recente', diasSemInteracao: 2 });
    const bloqueado = await criarCliente(u.id, { nome: 'Bloq', statusCliente: 'Bloqueado', diasSemInteracao: 90 });

    const r = await req(servidor, u.token, 'GET', '/api/clientes');
    assert.strictEqual(r.status, 200);
    const lista = await r.json();
    const status = Object.fromEntries(lista.map((c) => [c.nome, c.statusCliente]));

    assert.strictEqual(status['Sumido'], 'Inativo', '31 dias: inativo');
    assert.strictEqual(status['No limite'], 'Ativo', 'exatamente 30 dias ainda não passou do limite');
    assert.strictEqual(status['Recente'], 'Ativo');
    assert.strictEqual(status['Bloq'], 'Bloqueado', 'Bloqueado não é alterado pela regra');

    assert.strictEqual((await statusDe(velho)).statusCliente, 'Inativo', 'gravado no banco');
    assert.strictEqual((await statusDe(limite)).statusCliente, 'Ativo');
    assert.strictEqual((await statusDe(recente)).statusCliente, 'Ativo');
    assert.strictEqual((await statusDe(bloqueado)).statusCliente, 'Bloqueado');
});

test('a regra só mexe nos clientes do usuário que está consultando', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const a = await criarUsuario('rn003-a');
    const b = await criarUsuario('rn003-b');
    const doB = await criarCliente(b.id, { diasSemInteracao: 60 });

    await req(servidor, a.token, 'GET', '/api/clientes');
    assert.strictEqual((await statusDe(doB)).statusCliente, 'Ativo');
});

test('cliente novo começa com a interação de hoje', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('rn003-novo');

    const r = await req(servidor, u.token, 'POST', '/api/clientes', {
        nome: 'Cliente Novo', telefone: '11999990000', email: `novo.${Date.now()}@teste.local`,
        sexo: 'Outro', status: 'Ativo',
    });
    const corpo = await r.json();
    assert.strictEqual(r.status, 201, JSON.stringify(corpo));
    assert.strictEqual((await statusDe(corpo.id)).dias, 0);
});

test('registrar venda é interação: atualiza a data e reativa o cliente inativo', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('rn003-venda');
    const clienteId = await criarCliente(u.id, { statusCliente: 'Inativo', diasSemInteracao: 45 });
    const produtoId = await criarProduto(u.id);

    const r = await req(servidor, u.token, 'POST', '/api/vendas', {
        clienteId, dataVenda: await hojeNoBanco(), itens: [{ produtoId, quantidade: 1, precoUnitario: 50 }],
    });
    assert.strictEqual(r.status, 201, JSON.stringify(await r.clone().json()));

    const c = await statusDe(clienteId);
    assert.strictEqual(c.dias, 0);
    assert.strictEqual(c.statusCliente, 'Ativo');
});

test('venda com data antiga não "rejuvenesce" o cliente além da data da venda', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('rn003-antiga');
    const clienteId = await criarCliente(u.id, { diasSemInteracao: 10 });
    const produtoId = await criarProduto(u.id);

    const r = await req(servidor, u.token, 'POST', '/api/vendas', {
        clienteId, dataVenda: '2020-01-15', itens: [{ produtoId, quantidade: 1, precoUnitario: 50 }],
    });
    assert.strictEqual(r.status, 201);
    assert.strictEqual((await statusDe(clienteId)).dias, 10, 'a última interação continua sendo a mais recente');
});

test('reativar manualmente conta como interação e não é desfeito na próxima consulta', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('rn003-reativar');
    const clienteId = await criarCliente(u.id, { nome: 'Volta', statusCliente: 'Inativo', diasSemInteracao: 70 });

    const r = await req(servidor, u.token, 'PUT', `/api/clientes/${clienteId}`, {
        nome: 'Volta', telefone: '11988887777', email: `volta.${Date.now()}@teste.local`,
        sexo: 'Outro', status: 'Ativo',
    });
    assert.strictEqual(r.status, 200, JSON.stringify(await r.clone().json()));

    await req(servidor, u.token, 'GET', '/api/clientes');
    const c = await statusDe(clienteId);
    assert.strictEqual(c.statusCliente, 'Ativo');
    assert.strictEqual(c.dias, 0);
});

test('editar outros dados de um cliente ativo não muda a data da interação', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('rn003-editar');
    const clienteId = await criarCliente(u.id, { nome: 'Edita', diasSemInteracao: 12 });

    await req(servidor, u.token, 'PUT', `/api/clientes/${clienteId}`, {
        nome: 'Edita Nome', telefone: '11988887777', email: `edita.${Date.now()}@teste.local`,
        sexo: 'Outro', status: 'Ativo',
    });
    assert.strictEqual((await statusDe(clienteId)).dias, 12);
});

test('relatório e análise aplicam a regra antes de calcular', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });
    const u = await criarUsuario('rn003-relatorio');
    const c1 = await criarCliente(u.id, { nome: 'Esquecido', diasSemInteracao: 40 });

    const relatorio = await RelatorioService.montarRelatorio(u.id, { nome: 'Teste', email: 'x@teste.local' });
    assert.ok(relatorio.clientesInativos.some((c) => c.clienteId === c1), 'deve aparecer como inativo no relatório');

    const c2 = await criarCliente(u.id, { nome: 'Esquecido 2', diasSemInteracao: 40 });
    const r = await req(servidor, u.token, 'GET', '/api/analise/clientes');
    assert.strictEqual(r.status, 200);
    assert.strictEqual((await statusDe(c2)).statusCliente, 'Inativo');
});
