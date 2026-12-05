const test = require('node:test');
const { after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const AgendadorRelatorio = require('../src/services/AgendadorRelatorio');
const modeloPreferencia = require('../src/models/PreferenciaRelatorio');
const {
    criarUsuario, criarCliente, criarVenda, limpar, encerrar,
} = require('./helpers/fixtures');

after(async () => { await encerrar(); });

const terca10h = new Date(2026, 7, 18, 10, 0, 0);
const terca07h = new Date(2026, 7, 18, 7, 0, 0);

const pref = (extra) => ({
    usuarioId: 1,
    ativo: true,
    frequencia: 'diario',
    horaEnvio: 8,
    diaSemana: null,
    diaMes: null,
    ultimoEnvioEm: null,
    ...extra,
});

test('preferência desligada nunca envia', () =>
{
    assert.strictEqual(AgendadorRelatorio.deveEnviar(pref({ ativo: false }), terca10h), false);
});

test('antes da hora escolhida não envia', () =>
{
    assert.strictEqual(AgendadorRelatorio.deveEnviar(pref(), terca07h), false);
    assert.strictEqual(AgendadorRelatorio.deveEnviar(pref(), terca10h), true);
});

test('não envia duas vezes no mesmo dia', () =>
{
    const jaEnviou = pref({ ultimoEnvioEm: new Date(2026, 7, 18, 8, 30, 0) });
    assert.strictEqual(AgendadorRelatorio.deveEnviar(jaEnviou, terca10h), false);

    const enviouOntem = pref({ ultimoEnvioEm: new Date(2026, 7, 17, 8, 30, 0) });
    assert.strictEqual(AgendadorRelatorio.deveEnviar(enviouOntem, terca10h), true);
});

test('semanal só envia no dia da semana escolhido', () =>
{
    const naTerca = pref({ frequencia: 'semanal', diaSemana: 2 });
    assert.strictEqual(AgendadorRelatorio.deveEnviar(naTerca, terca10h), true);

    const naQuinta = pref({ frequencia: 'semanal', diaSemana: 4 });
    assert.strictEqual(AgendadorRelatorio.deveEnviar(naQuinta, terca10h), false);
});

test('domingo é o dia 7 no padrão ISO', () =>
{
    const domingo10h = new Date(2026, 7, 23, 10, 0, 0);
    const noDomingo = pref({ frequencia: 'semanal', diaSemana: 7 });
    assert.strictEqual(AgendadorRelatorio.deveEnviar(noDomingo, domingo10h), true);
});

test('mensal só envia no dia do mês escolhido', () =>
{
    const dia18 = pref({ frequencia: 'mensal', diaMes: 18 });
    assert.strictEqual(AgendadorRelatorio.deveEnviar(dia18, terca10h), true);

    const dia5 = pref({ frequencia: 'mensal', diaMes: 5 });
    assert.strictEqual(AgendadorRelatorio.deveEnviar(dia5, terca10h), false);
});

test('executarCiclo grava no outbox e marca o envio, sem enviar e-mail', async (t) =>
{
    process.env.EMAIL_RELATORIO_ENVIO_ATIVO = 'false';

    const gerados = [];
    t.after(async () =>
    {
        for (const caminho of gerados)
        {
            if (fs.existsSync(caminho)) fs.unlinkSync(caminho);
        }
        await limpar();
    });

    const dono = await criarUsuario('agenda-ciclo');
    const clienteId = await criarCliente(dono.id, { nome: 'Parado' });
    await criarVenda(dono.id, clienteId, { valorTotal: 1500, statusVenda: 'Em Andamento' });

    await modeloPreferencia.salvar(dono.id, {
        ativo: true, frequencia: 'diario', horaEnvio: 0, diaSemana: null, diaMes: null,
    });

    const resultado = await AgendadorRelatorio.executarCiclo(new Date());
    const meu = resultado.resultados.find((r) => r.usuarioId === dono.id);

    assert.ok(meu, 'o usuário com preferência ativa deveria ter sido processado');
    assert.strictEqual(meu.modo, 'dry-run');
    assert.ok(fs.existsSync(meu.caminho));
    gerados.push(meu.caminho);
    const pdf = meu.caminho.replace(/\.html$/, '.pdf');
    assert.ok(fs.existsSync(pdf), 'o PDF do anexo deveria ter sido gravado');
    gerados.push(pdf);

    const prefSalva = await modeloPreferencia.buscarPorUsuario(dono.id);
    assert.ok(prefSalva.ultimoEnvioEm, 'ultimoEnvioEm deveria ter sido preenchido');

    const segundo = await AgendadorRelatorio.executarCiclo(new Date());
    assert.ok(!segundo.resultados.some((r) => r.usuarioId === dono.id), 'não pode repetir no mesmo dia');
});
