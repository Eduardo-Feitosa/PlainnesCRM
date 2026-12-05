const test = require('node:test');
const assert = require('node:assert');
const { after } = require('node:test');
const modeloTarefa = require('../src/models/Tarefa');
const { criarUsuario, criarEquipe, limpar, encerrar } = require('./helpers/fixtures');

after(async () => { await encerrar(); });

test('CRUD e filtros do model Tarefa', async (t) =>
{
    t.after(async () => { await limpar(); });

    const dono = await criarUsuario('mt-dono');
    const equipeId = await criarEquipe(dono.id);

    const id = await modeloTarefa.criar(null, {
        nome: 'Ligar para o cliente', descricao: 'Follow-up', prazo: '2030-01-10 12:00:00',
        equipeId, criadoPor: dono.id,
    });
    assert.ok(id > 0);

    const tarefa = await modeloTarefa.buscarPorId(id);
    assert.strictEqual(tarefa.nome, 'Ligar para o cliente');
    assert.strictEqual(tarefa.equipeCriadoPor, dono.id);

    const lista = await modeloTarefa.listarVisiveis(dono.id, {});
    const minha = lista.find((linha) => linha.id === id);
    assert.ok(minha);
    assert.strictEqual(Number(minha.totalAtribuidos), 0);

    const porTermo = await modeloTarefa.listarVisiveis(dono.id, { termo: 'ligar' });
    assert.ok(porTermo.some((linha) => linha.id === id));
    const semResultado = await modeloTarefa.listarVisiveis(dono.id, { termo: 'zzzzz' });
    assert.ok(!semResultado.some((linha) => linha.id === id));

    const outro = await criarUsuario('mt-fora');
    const listaDeFora = await modeloTarefa.listarVisiveis(outro.id, {});
    assert.ok(!listaDeFora.some((linha) => linha.id === id), 'quem não é membro ativo não enxerga a tarefa');

    assert.strictEqual(await modeloTarefa.atualizar(null, id, { nome: 'Novo nome', descricao: null, prazo: null }), true);
    assert.strictEqual((await modeloTarefa.buscarPorId(id)).nome, 'Novo nome');

    assert.strictEqual(await modeloTarefa.deletar(id), true);
    assert.strictEqual(await modeloTarefa.buscarPorId(id), undefined);
});
