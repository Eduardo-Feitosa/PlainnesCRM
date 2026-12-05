const test = require('node:test');
const { after } = require('node:test');
const assert = require('node:assert');
const RelatorioService = require('../src/services/RelatorioService');
const { encerrar } = require('./helpers/fixtures');

after(async () => { await encerrar(); });

const clienteBase = (extra) => ({
    clienteId: 1,
    clienteNome: 'Cliente',
    clienteEmail: 'cliente@teste.local',
    clienteTelefone: '11999998888',
    totalCompras: 4,
    valorTotal: 1000,
    mediaAvaliacao: 4,
    diasSemComprar: 10,
    segmento: 'Fiel',
    score: 4,
    ...extra,
});

test('cliente Em risco vira o alerta de prioridade 1, com contato', () =>
{
    const alertas = RelatorioService.montarAlertas({
        clientesPontuados: [clienteBase({
            clienteNome: 'Maria', segmento: 'Em risco',
            valorTotal: 5000, diasSemComprar: 75,
        })],
        vendasEmAberto: [],
        tarefasAbertas: [],
    });

    assert.strictEqual(alertas.length, 1);
    assert.strictEqual(alertas[0].prioridade, 1);
    assert.strictEqual(alertas[0].tipo, 'reconquista');
    assert.strictEqual(alertas[0].clienteNome, 'Maria');
    assert.strictEqual(alertas[0].email, 'cliente@teste.local');
    assert.strictEqual(alertas[0].telefone, '11999998888');
    assert.match(alertas[0].mensagem, /75 dias/);
    assert.match(alertas[0].mensagem, /5\.000,00/);
});

test('Em risco mais valioso vem antes do menos valioso', () =>
{
    const alertas = RelatorioService.montarAlertas({
        clientesPontuados: [
            clienteBase({ clienteId: 1, clienteNome: 'Pequeno', segmento: 'Em risco', valorTotal: 300 }),
            clienteBase({ clienteId: 2, clienteNome: 'Grande', segmento: 'Em risco', valorTotal: 9000 }),
        ],
        vendasEmAberto: [],
        tarefasAbertas: [],
    });

    assert.strictEqual(alertas[0].clienteNome, 'Grande');
    assert.strictEqual(alertas[1].clienteNome, 'Pequeno');
});

test('a ordem entre os tipos segue a prioridade de negócio', () =>
{
    const alertas = RelatorioService.montarAlertas({
        clientesPontuados: [
            clienteBase({ clienteId: 1, clienteNome: 'Insatisfeito', mediaAvaliacao: 2, segmento: 'Atenção' }),
            clienteBase({ clienteId: 2, clienteNome: 'Sumido', diasSemComprar: 60, segmento: 'Hibernando' }),
            clienteBase({ clienteId: 3, clienteNome: 'Recuperar', segmento: 'Em risco' }),
        ],
        vendasEmAberto: [{
            id: 10, clienteId: 4, clienteNome: 'Negociando',
            clienteEmail: 'neg@teste.local', clienteTelefone: '11888887777',
            valorTotal: 2500, diasParado: 12, statusVenda: 'Em Andamento',
        }],
        tarefasAbertas: [{ id: 7, nome: 'Enviar proposta', prazo: '2026-08-18 10:00:00', diasParaPrazo: 0 }],
    });

    assert.deepStrictEqual(
        alertas.map((a) => a.tipo),
        ['reconquista', 'venda_parada', 'insatisfacao', 'sem_comprar', 'tarefa_prazo']
    );
});

test('cliente Em risco não é repetido como sem_comprar', () =>
{
    const alertas = RelatorioService.montarAlertas({
        clientesPontuados: [clienteBase({ clienteNome: 'Duplo', segmento: 'Em risco', diasSemComprar: 200 })],
        vendasEmAberto: [],
        tarefasAbertas: [],
    });

    assert.strictEqual(alertas.length, 1);
    assert.strictEqual(alertas[0].tipo, 'reconquista');
});

test('tarefa sem prazo ou com prazo futuro não gera alerta', () =>
{
    const alertas = RelatorioService.montarAlertas({
        clientesPontuados: [],
        vendasEmAberto: [],
        tarefasAbertas: [
            { id: 1, nome: 'Sem prazo', prazo: null, diasParaPrazo: null },
            { id: 2, nome: 'Semana que vem', prazo: '2026-08-25 10:00:00', diasParaPrazo: 7 },
        ],
    });

    assert.strictEqual(alertas.length, 0);
});

test('a lista nunca passa de MAX_ALERTAS', () =>
{
    const muitos = [];
    for (let i = 0; i < 20; i++)
    {
        muitos.push(clienteBase({ clienteId: i, clienteNome: 'C' + i, segmento: 'Em risco', valorTotal: i * 10 }));
    }

    const alertas = RelatorioService.montarAlertas({
        clientesPontuados: muitos, vendasEmAberto: [], tarefasAbertas: [],
    });

    assert.strictEqual(alertas.length, RelatorioService.MAX_ALERTAS);
});

test('carteira vazia devolve lista vazia, sem quebrar', () =>
{
    assert.deepStrictEqual(RelatorioService.montarAlertas({}), []);
    assert.deepStrictEqual(RelatorioService.montarAlertas(null), []);
});
