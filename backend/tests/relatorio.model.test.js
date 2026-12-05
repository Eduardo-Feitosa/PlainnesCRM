const test = require('node:test');
const { after } = require('node:test');
const assert = require('node:assert');
const modeloRelatorio = require('../src/models/Relatorio');
const modeloTarefa = require('../src/models/Tarefa');
const modeloTarefaMembro = require('../src/models/TarefaMembro');
const {
    criarUsuario, criarCliente, criarVenda, criarEquipe,
    limpar, encerrar,
} = require('./helpers/fixtures');

after(async () => { await encerrar(); });

const diasAtras = (n) =>
{
    const d = new Date();
    d.setDate(d.getDate() - n);
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mes}-${dia}`;
};

test('vendasEmAberto traz só Pendente/Em Andamento, com contato e dias parado', async (t) =>
{
    t.after(async () => { await limpar(); });

    const dono = await criarUsuario('rel-aberto');
    const outro = await criarUsuario('rel-outro');

    const clienteId = await criarCliente(dono.id, {
        nome: 'Lead Quente', email: 'lead@teste.local', telefone: '11977776666',
    });
    await criarVenda(dono.id, clienteId, { valorTotal: 900, statusVenda: 'Em Andamento', dataVenda: diasAtras(10) });
    await criarVenda(dono.id, clienteId, { valorTotal: 100, statusVenda: 'Pendente', dataVenda: diasAtras(3) });
    await criarVenda(dono.id, clienteId, { valorTotal: 500, statusVenda: 'Concluída', dataVenda: diasAtras(1) });

    const abertas = await modeloRelatorio.vendasEmAberto(dono.id);
    assert.strictEqual(abertas.length, 2);
    assert.strictEqual(abertas[0].valorTotal, 900);
    assert.strictEqual(abertas[0].clienteNome, 'Lead Quente');
    assert.strictEqual(abertas[0].clienteEmail, 'lead@teste.local');
    assert.strictEqual(abertas[0].clienteTelefone, '11977776666');
    assert.strictEqual(abertas[0].diasParado, 10);

    assert.strictEqual((await modeloRelatorio.vendasEmAberto(outro.id)).length, 0);
});

test('tarefasAbertasDoUsuario traz só as minhas não concluídas', async (t) =>
{
    t.after(async () => { await limpar(); });

    const dono = await criarUsuario('rel-tarefa-dono');
    const membro = await criarUsuario('rel-tarefa-membro');
    const equipeId = await criarEquipe(dono.id);

    const pendenteId = await modeloTarefa.criar(null, {
        nome: 'Ligar para o cliente', descricao: 'urgente',
        prazo: diasAtras(1) + ' 12:00:00', equipeId, criadoPor: dono.id,
    });
    const concluidaId = await modeloTarefa.criar(null, {
        nome: 'Tarefa fechada', descricao: null, prazo: null, equipeId, criadoPor: dono.id,
    });
    const deOutroId = await modeloTarefa.criar(null, {
        nome: 'Tarefa do dono', descricao: null, prazo: null, equipeId, criadoPor: dono.id,
    });

    await modeloTarefaMembro.atribuir(null, pendenteId, membro.id);
    await modeloTarefaMembro.atribuir(null, concluidaId, membro.id);
    await modeloTarefaMembro.atualizarStatus(concluidaId, membro.id, 'concluido');
    await modeloTarefaMembro.atribuir(null, deOutroId, dono.id);

    const minhas = await modeloRelatorio.tarefasAbertasDoUsuario(membro.id);
    assert.strictEqual(minhas.length, 1);
    assert.strictEqual(minhas[0].id, pendenteId);
    assert.strictEqual(minhas[0].nome, 'Ligar para o cliente');
    assert.strictEqual(minhas[0].statusAtribuicao, 'pendente');
    assert.strictEqual(minhas[0].equipeNome, 'Equipe Teste');
    assert.strictEqual(minhas[0].diasParaPrazo, -1);
});

test('clientesInativos e clientesSemComprar separam os dois conceitos', async (t) =>
{
    t.after(async () => { await limpar(); });

    const dono = await criarUsuario('rel-inativo');

    const marcadoId = await criarCliente(dono.id, {
        nome: 'Marcado Inativo', email: 'marcado@teste.local',
        telefone: '11900001111', statusCliente: 'Inativo',
    });
    await criarVenda(dono.id, marcadoId, { valorTotal: 200, statusVenda: 'Concluída', dataVenda: diasAtras(1) });

    const esfriouId = await criarCliente(dono.id, {
        nome: 'Esfriou', email: 'esfriou@teste.local',
        telefone: '11900002222', statusCliente: 'Ativo',
    });
    await criarVenda(dono.id, esfriouId, { valorTotal: 700, statusVenda: 'Concluída', dataVenda: diasAtras(90) });

    const fielId = await criarCliente(dono.id, { nome: 'Fiel', statusCliente: 'Ativo' });
    await criarVenda(dono.id, fielId, { valorTotal: 150, statusVenda: 'Concluída', dataVenda: diasAtras(2) });

    const inativos = await modeloRelatorio.clientesInativos(dono.id);
    assert.strictEqual(inativos.length, 1);
    assert.strictEqual(inativos[0].clienteId, marcadoId);
    assert.strictEqual(inativos[0].email, 'marcado@teste.local');
    assert.strictEqual(inativos[0].telefone, '11900001111');
    assert.strictEqual(inativos[0].valorTotal, 200);

    const semComprar = await modeloRelatorio.clientesSemComprar(dono.id, 30);
    const nomes = semComprar.map((c) => c.clienteNome);
    assert.ok(nomes.includes('Esfriou'));
    assert.ok(!nomes.includes('Fiel'), 'quem comprou há 2 dias não pode entrar');
    const esfriou = semComprar.find((c) => c.clienteId === esfriouId);
    assert.strictEqual(esfriou.diasSemComprar, 90);
});

test('resumoDoNegocio soma só as vendas concluídas', async (t) =>
{
    t.after(async () => { await limpar(); });

    const dono = await criarUsuario('rel-resumo');
    const clienteId = await criarCliente(dono.id, { statusCliente: 'Ativo' });
    await criarCliente(dono.id, { statusCliente: 'Inativo' });

    await criarVenda(dono.id, clienteId, { valorTotal: 400, statusVenda: 'Concluída', dataVenda: diasAtras(1) });
    await criarVenda(dono.id, clienteId, { valorTotal: 200, statusVenda: 'Concluída', dataVenda: diasAtras(2) });
    await criarVenda(dono.id, clienteId, { valorTotal: 999, statusVenda: 'Pendente', dataVenda: diasAtras(1) });

    const resumo = await modeloRelatorio.resumoDoNegocio(dono.id);
    assert.strictEqual(resumo.totalClientes, 2);
    assert.strictEqual(resumo.clientesAtivos, 1);
    assert.strictEqual(resumo.vendasConcluidas, 2);
    assert.strictEqual(resumo.faturamentoTotal, 600);
    assert.strictEqual(resumo.ticketMedio, 300);
});
