const test = require('node:test');
const assert = require('node:assert');
const modeloTarefa = require('../src/models/Tarefa');
const modeloTarefaMembro = require('../src/models/TarefaMembro');
const { after } = require('node:test');
const { subirServidor, criarUsuario, criarEquipe, adicionarMembroAtivo, limpar, encerrar } = require('./helpers/fixtures');

after(async () => { await encerrar(); });

const comToken = (token, extra) => ({ Authorization: `Bearer ${token}`, ...(extra || {}) });

test('GET /api/tarefas lista só o que o usuário pode ver', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const dono = await criarUsuario('api-dono');
    const membro = await criarUsuario('api-membro');
    const estranho = await criarUsuario('api-estranho');
    const equipeId = await criarEquipe(dono.id);
    await adicionarMembroAtivo(equipeId, membro.id);

    const tarefaId = await modeloTarefa.criar(null, {
        nome: 'Revisar contrato', descricao: 'urgente', prazo: null, equipeId, criadoPor: dono.id,
    });
    await modeloTarefaMembro.atribuir(null, tarefaId, membro.id);

    const semToken = await fetch(`${servidor.url}/api/tarefas`);
    assert.strictEqual(semToken.status, 401);

    const doDono = await fetch(`${servidor.url}/api/tarefas`, { headers: comToken(dono.token) });
    assert.strictEqual(doDono.status, 200);
    const listaDono = await doDono.json();
    const minha = listaDono.find((linha) => linha.id === tarefaId);
    assert.ok(minha);
    assert.strictEqual(minha.souCriadorEquipe, true);
    assert.strictEqual(minha.totalAtribuidos, 1);
    assert.strictEqual(minha.totalConcluidos, 0);
    assert.strictEqual(minha.meuStatus, null);
    assert.strictEqual(minha.equipeNome, 'Equipe Teste');

    const doMembro = await fetch(`${servidor.url}/api/tarefas?apenasMinhas=true`, { headers: comToken(membro.token) });
    const listaMembro = await doMembro.json();
    const doPontoDeVistaDoMembro = listaMembro.find((linha) => linha.id === tarefaId);
    assert.strictEqual(doPontoDeVistaDoMembro.meuStatus, 'pendente');
    assert.strictEqual(doPontoDeVistaDoMembro.souCriadorEquipe, false);

    const doEstranho = await fetch(`${servidor.url}/api/tarefas`, { headers: comToken(estranho.token) });
    assert.ok(!(await doEstranho.json()).some((linha) => linha.id === tarefaId));

    const detalhe = await fetch(`${servidor.url}/api/tarefas/${tarefaId}`, { headers: comToken(dono.token) });
    assert.strictEqual(detalhe.status, 200);
    const corpo = await detalhe.json();
    assert.strictEqual(corpo.atribuidos.length, 1);
    assert.strictEqual(corpo.atribuidos[0].usuarioId, membro.id);

    const detalheProibido = await fetch(`${servidor.url}/api/tarefas/${tarefaId}`, { headers: comToken(estranho.token) });
    assert.strictEqual(detalheProibido.status, 403);

    const inexistente = await fetch(`${servidor.url}/api/tarefas/99999999`, { headers: comToken(dono.token) });
    assert.strictEqual(inexistente.status, 404);
});

test('POST/PUT/DELETE de tarefa respeitam o criador da equipe e notificam', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const dono = await criarUsuario('crud-dono');
    const membro = await criarUsuario('crud-membro');
    const outroMembro = await criarUsuario('crud-membro2');
    const estranho = await criarUsuario('crud-estranho');
    const equipeId = await criarEquipe(dono.id);
    await adicionarMembroAtivo(equipeId, membro.id);
    await adicionarMembroAtivo(equipeId, outroMembro.id);

    const jsonHeaders = (token) => comToken(token, { 'Content-Type': 'application/json' });

    const proibido = await fetch(`${servidor.url}/api/tarefas`, {
        method: 'POST', headers: jsonHeaders(membro.token),
        body: JSON.stringify({ nome: 'Tarefa do membro', equipeId }),
    });
    assert.strictEqual(proibido.status, 403);

    const invalido = await fetch(`${servidor.url}/api/tarefas`, {
        method: 'POST', headers: jsonHeaders(dono.token),
        body: JSON.stringify({ nome: '', equipeId }),
    });
    assert.strictEqual(invalido.status, 400);
    assert.strictEqual((await invalido.json()).erro, 'campo nome não pode ser vazio');

    const criada = await fetch(`${servidor.url}/api/tarefas`, {
        method: 'POST', headers: jsonHeaders(dono.token),
        body: JSON.stringify({
            nome: 'Montar apresentação', descricao: 'slides do trimestre',
            prazo: '2030-03-01T14:30', equipeId, atribuidos: [membro.id, estranho.id],
        }),
    });
    assert.strictEqual(criada.status, 201);
    const { tarefa } = await criada.json();
    assert.strictEqual(tarefa.totalAtribuidos, 1);
    assert.deepStrictEqual(await modeloTarefaMembro.idsPorTarefa(tarefa.id), [membro.id]);

    const [notificacoes] = await modeloTarefa.conexao.query(
        `SELECT tipo, referenciaId FROM notificacao WHERE usuarioId = ? AND tipo = 'tarefa_atribuida'`,
        [membro.id]
    );
    assert.strictEqual(notificacoes.length, 1);
    assert.strictEqual(notificacoes[0].referenciaId, tarefa.id);

    const editada = await fetch(`${servidor.url}/api/tarefas/${tarefa.id}`, {
        method: 'PUT', headers: jsonHeaders(dono.token),
        body: JSON.stringify({ nome: 'Montar apresentação v2', descricao: null, prazo: null, atribuidos: [outroMembro.id] }),
    });
    assert.strictEqual(editada.status, 200);
    assert.strictEqual((await editada.json()).tarefa.nome, 'Montar apresentação v2');
    assert.deepStrictEqual(await modeloTarefaMembro.idsPorTarefa(tarefa.id), [outroMembro.id]);

    const editarProibido = await fetch(`${servidor.url}/api/tarefas/${tarefa.id}`, {
        method: 'PUT', headers: jsonHeaders(membro.token),
        body: JSON.stringify({ nome: 'tentativa indevida', atribuidos: [] }),
    });
    assert.strictEqual(editarProibido.status, 403);

    const excluirProibido = await fetch(`${servidor.url}/api/tarefas/${tarefa.id}`, {
        method: 'DELETE', headers: comToken(membro.token),
    });
    assert.strictEqual(excluirProibido.status, 403);

    const excluida = await fetch(`${servidor.url}/api/tarefas/${tarefa.id}`, {
        method: 'DELETE', headers: comToken(dono.token),
    });
    assert.strictEqual(excluida.status, 200);
    assert.strictEqual(await modeloTarefa.buscarPorId(tarefa.id), undefined);
});

test('PUT /api/tarefas/:id/status só muda o status de quem está atribuído', async (t) =>
{
    const servidor = await subirServidor();
    t.after(async () => { await servidor.fechar(); await limpar(); });

    const dono = await criarUsuario('st-dono');
    const membro = await criarUsuario('st-membro');
    const equipeId = await criarEquipe(dono.id);
    await adicionarMembroAtivo(equipeId, membro.id);

    const tarefaId = await modeloTarefa.criar(null, {
        nome: 'Enviar relatório', descricao: null, prazo: null, equipeId, criadoPor: dono.id,
    });
    await modeloTarefaMembro.atribuir(null, tarefaId, membro.id);

    const jsonHeaders = (token) => comToken(token, { 'Content-Type': 'application/json' });

    const invalido = await fetch(`${servidor.url}/api/tarefas/${tarefaId}/status`, {
        method: 'PUT', headers: jsonHeaders(membro.token), body: JSON.stringify({ status: 'concluída' }),
    });
    assert.strictEqual(invalido.status, 400);

    const ok = await fetch(`${servidor.url}/api/tarefas/${tarefaId}/status`, {
        method: 'PUT', headers: jsonHeaders(membro.token), body: JSON.stringify({ status: 'concluido' }),
    });
    assert.strictEqual(ok.status, 200);
    assert.strictEqual((await ok.json()).status, 'concluido');
    assert.strictEqual((await modeloTarefaMembro.buscarAtribuicao(tarefaId, membro.id)).statusAtribuicao, 'concluido');

    const semAtribuicao = await fetch(`${servidor.url}/api/tarefas/${tarefaId}/status`, {
        method: 'PUT', headers: jsonHeaders(dono.token), body: JSON.stringify({ status: 'aceito' }),
    });
    assert.strictEqual(semAtribuicao.status, 403);

    const lista = await fetch(`${servidor.url}/api/tarefas`, { headers: comToken(dono.token) });
    const linha = (await lista.json()).find((item) => item.id === tarefaId);
    assert.strictEqual(linha.totalConcluidos, 1);
});
