const test = require('node:test');
const { after } = require('node:test');
const assert = require('node:assert');
const modeloAnalise = require('../src/models/Analise');
const { criarUsuario, criarCliente, criarVenda, limpar, encerrar } = require('./helpers/fixtures');

after(async () => { await encerrar(); });

test('metricasPorCliente devolve e-mail e telefone junto com os números', async (t) =>
{
    t.after(async () => { await limpar(); });

    const dono = await criarUsuario('analise-contato');
    const clienteId = await criarCliente(dono.id, {
        nome: 'Contato Teste', email: 'contato@teste.local', telefone: '11955554444',
    });
    await criarVenda(dono.id, clienteId, { valorTotal: 300, statusVenda: 'Concluída', avaliacao: 4 });

    const metricas = await modeloAnalise.metricasPorCliente(dono.id);
    const linha = metricas.find((m) => m.clienteId === clienteId);

    assert.ok(linha, 'cliente deveria aparecer nas métricas');
    assert.strictEqual(linha.clienteEmail, 'contato@teste.local');
    assert.strictEqual(linha.clienteTelefone, '11955554444');
    assert.strictEqual(linha.clienteNome, 'Contato Teste');
    assert.strictEqual(linha.totalCompras, 1);
    assert.strictEqual(linha.valorTotal, 300);
});
