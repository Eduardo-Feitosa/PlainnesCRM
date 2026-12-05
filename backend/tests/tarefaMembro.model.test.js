const test = require('node:test');
const assert = require('node:assert');
const modeloTarefa = require('../src/models/Tarefa');
const modeloTarefaMembro = require('../src/models/TarefaMembro');
const { after } = require('node:test');
const { criarUsuario, criarEquipe, adicionarMembroAtivo, limpar, encerrar } = require('./helpers/fixtures');

after(async () => { await encerrar(); });

test('atribuição, filtro de membros ativos e status', async (t) =>
{
    t.after(async () => { await limpar(); });

    const dono = await criarUsuario('tm-dono');
    const membro = await criarUsuario('tm-membro');
    const estranho = await criarUsuario('tm-estranho');
    const equipeId = await criarEquipe(dono.id);
    await adicionarMembroAtivo(equipeId, membro.id);

    const tarefaId = await modeloTarefa.criar(null, {
        nome: 'Preparar proposta', descricao: null, prazo: null, equipeId, criadoPor: dono.id,
    });

    const validos = await modeloTarefaMembro.filtrarMembrosAtivos(equipeId, [membro.id, estranho.id]);
    assert.deepStrictEqual(validos, [membro.id]);

    await modeloTarefaMembro.atribuir(null, tarefaId, membro.id);
    assert.deepStrictEqual(await modeloTarefaMembro.idsPorTarefa(tarefaId), [membro.id]);

    await modeloTarefaMembro.atribuir(null, tarefaId, membro.id);
    assert.deepStrictEqual(await modeloTarefaMembro.idsPorTarefa(tarefaId), [membro.id]);

    const atribuidos = await modeloTarefaMembro.listarPorTarefa(tarefaId);
    assert.strictEqual(atribuidos.length, 1);
    assert.strictEqual(atribuidos[0].statusAtribuicao, 'pendente');
    assert.ok(atribuidos[0].nome.includes('tm-membro'));

    assert.strictEqual(await modeloTarefaMembro.atualizarStatus(tarefaId, membro.id, 'concluido'), true);
    assert.strictEqual((await modeloTarefaMembro.buscarAtribuicao(tarefaId, membro.id)).statusAtribuicao, 'concluido');
    assert.strictEqual(await modeloTarefaMembro.buscarAtribuicao(tarefaId, estranho.id), undefined);

    await modeloTarefaMembro.removerAtribuicoes(null, tarefaId, [membro.id]);
    assert.deepStrictEqual(await modeloTarefaMembro.idsPorTarefa(tarefaId), []);
});
