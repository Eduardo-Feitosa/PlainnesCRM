const test = require('node:test');
const { after } = require('node:test');
const assert = require('node:assert');
const {
    subirServidor, criarUsuario, criarCliente, criarVenda,
    limpar, encerrar,
} = require('./helpers/fixtures');

after(async () => { await encerrar(); });

const comToken = (token, extra) => ({ Authorization: `Bearer ${token}`, ...(extra || {}) });
const json = { 'Content-Type': 'application/json' };

test('GET /api/relatorio exige login e devolve só os dados do dono', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const dono = await criarUsuario('api-rel-dono');
    const estranho = await criarUsuario('api-rel-estranho');

    const clienteId = await criarCliente(dono.id, { nome: 'Cliente do Dono' });
    await criarVenda(dono.id, clienteId, { valorTotal: 350, statusVenda: 'Concluída' });

    const semToken = await fetch(`${servidor.url}/api/relatorio`);
    assert.strictEqual(semToken.status, 401);

    const resposta = await fetch(`${servidor.url}/api/relatorio`, { headers: comToken(dono.token) });
    assert.strictEqual(resposta.status, 200);
    const corpo = await resposta.json();

    assert.strictEqual(corpo.resumo.totalClientes, 1);
    assert.strictEqual(corpo.destaques.melhorCliente.clienteNome, 'Cliente do Dono');
    assert.ok(Array.isArray(corpo.alertas));
    assert.ok(corpo.usuario.email.includes('@'));

    const doEstranho = await fetch(`${servidor.url}/api/relatorio`, { headers: comToken(estranho.token) });
    const corpoEstranho = await doEstranho.json();
    assert.strictEqual(corpoEstranho.resumo.totalClientes, 0);
    assert.strictEqual(corpoEstranho.destaques.melhorCliente, null);
});

test('GET/PUT /api/relatorio/preferencia salvam a escolha do usuário', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const dono = await criarUsuario('api-pref');

    const inicial = await fetch(`${servidor.url}/api/relatorio/preferencia`, { headers: comToken(dono.token) });
    assert.strictEqual(inicial.status, 200);
    const prefInicial = await inicial.json();
    assert.strictEqual(prefInicial.ativo, false);
    assert.strictEqual(prefInicial.frequencia, 'diario');

    const salvou = await fetch(`${servidor.url}/api/relatorio/preferencia`, {
        method: 'PUT',
        headers: comToken(dono.token, json),
        body: JSON.stringify({ ativo: true, frequencia: 'semanal', horaEnvio: 7, diaSemana: 2 }),
    });
    assert.strictEqual(salvou.status, 200);
    const corpoSalvo = await salvou.json();
    assert.strictEqual(corpoSalvo.preferencia.ativo, true);
    assert.strictEqual(corpoSalvo.preferencia.frequencia, 'semanal');
    assert.strictEqual(corpoSalvo.preferencia.diaSemana, 2);

    const depois = await fetch(`${servidor.url}/api/relatorio/preferencia`, { headers: comToken(dono.token) });
    const prefDepois = await depois.json();
    assert.strictEqual(prefDepois.horaEnvio, 7);

    const invalida = await fetch(`${servidor.url}/api/relatorio/preferencia`, {
        method: 'PUT',
        headers: comToken(dono.token, json),
        body: JSON.stringify({ ativo: true, frequencia: 'a-cada-minuto', horaEnvio: 7 }),
    });
    assert.strictEqual(invalida.status, 400);

    const horaRuim = await fetch(`${servidor.url}/api/relatorio/preferencia`, {
        method: 'PUT',
        headers: comToken(dono.token, json),
        body: JSON.stringify({ ativo: true, frequencia: 'diario', horaEnvio: 99 }),
    });
    assert.strictEqual(horaRuim.status, 400);

    const semToken = await fetch(`${servidor.url}/api/relatorio/preferencia`);
    assert.strictEqual(semToken.status, 401);
});

test('GET /api/relatorio/previa-email devolve o HTML sem enviar nada', async (t) =>
{
    process.env.EMAIL_RELATORIO_ENVIO_ATIVO = 'false';

    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const dono = await criarUsuario('api-previa');
    const clienteId = await criarCliente(dono.id, { nome: 'Sumido', email: 'sumido@teste.local' });
    await criarVenda(dono.id, clienteId, { valorTotal: 800, statusVenda: 'Em Andamento' });

    const resposta = await fetch(`${servidor.url}/api/relatorio/previa-email`, {
        headers: comToken(dono.token),
    });
    assert.strictEqual(resposta.status, 200);

    const corpo = await resposta.json();
    assert.strictEqual(corpo.temAlertas, true);
    assert.strictEqual(corpo.envioAtivo, false);
    assert.match(corpo.html, /Atividades de hoje/);
    assert.match(corpo.html, /Sumido/);
    assert.ok(corpo.texto.length > 0);

    const semToken = await fetch(`${servidor.url}/api/relatorio/previa-email`);
    assert.strictEqual(semToken.status, 401);
});
