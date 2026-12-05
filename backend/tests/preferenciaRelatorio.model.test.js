const test = require('node:test');
const { after } = require('node:test');
const assert = require('node:assert');
const modeloPreferencia = require('../src/models/PreferenciaRelatorio');
const { criarUsuario, limpar, encerrar } = require('./helpers/fixtures');

after(async () => { await encerrar(); });

test('buscarPorUsuario devolve o padrão desligado quando não existe linha', async (t) =>
{
    t.after(async () => { await limpar(); });

    const dono = await criarUsuario('pref-padrao');
    const pref = await modeloPreferencia.buscarPorUsuario(dono.id);

    assert.strictEqual(pref.usuarioId, dono.id);
    assert.strictEqual(pref.ativo, false);
    assert.strictEqual(pref.frequencia, 'diario');
    assert.strictEqual(pref.horaEnvio, 8);
    assert.strictEqual(pref.diaSemana, null);
    assert.strictEqual(pref.ultimoEnvioEm, null);
});

test('salvar faz upsert e listarAtivas só traz quem ligou', async (t) =>
{
    t.after(async () => { await limpar(); });

    const ligado = await criarUsuario('pref-ligado');
    const desligado = await criarUsuario('pref-desligado');

    const salvo = await modeloPreferencia.salvar(ligado.id, {
        ativo: true, frequencia: 'semanal', horaEnvio: 9, diaSemana: 3, diaMes: null,
    });
    assert.strictEqual(salvo.ativo, true);
    assert.strictEqual(salvo.frequencia, 'semanal');
    assert.strictEqual(salvo.diaSemana, 3);

    const atualizado = await modeloPreferencia.salvar(ligado.id, {
        ativo: true, frequencia: 'mensal', horaEnvio: 20, diaSemana: null, diaMes: 5,
    });
    assert.strictEqual(atualizado.frequencia, 'mensal');
    assert.strictEqual(atualizado.horaEnvio, 20);
    assert.strictEqual(atualizado.diaMes, 5);

    await modeloPreferencia.salvar(desligado.id, {
        ativo: false, frequencia: 'diario', horaEnvio: 8, diaSemana: null, diaMes: null,
    });

    const ativas = await modeloPreferencia.listarAtivas();
    const meus = ativas.filter((a) => a.usuarioId === ligado.id || a.usuarioId === desligado.id);
    assert.strictEqual(meus.length, 1);
    assert.strictEqual(meus[0].usuarioId, ligado.id);
    assert.ok(meus[0].usuarioEmail.includes('@'));
    assert.ok(meus[0].usuarioNome.length > 0);
});

test('marcarEnvio grava a data do último envio', async (t) =>
{
    t.after(async () => { await limpar(); });

    const dono = await criarUsuario('pref-envio');
    await modeloPreferencia.salvar(dono.id, {
        ativo: true, frequencia: 'diario', horaEnvio: 8, diaSemana: null, diaMes: null,
    });

    const quando = new Date('2026-08-18T11:00:00');
    assert.strictEqual(await modeloPreferencia.marcarEnvio(dono.id, quando), true);

    const pref = await modeloPreferencia.buscarPorUsuario(dono.id);
    assert.ok(pref.ultimoEnvioEm instanceof Date);
    assert.strictEqual(pref.ultimoEnvioEm.getFullYear(), 2026);
    assert.strictEqual(pref.ultimoEnvioEm.getDate(), 18);
});
