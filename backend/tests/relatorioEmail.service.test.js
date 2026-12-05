const test = require('node:test');
const { after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const RelatorioEmailService = require('../src/services/RelatorioEmailService');
const { encerrar } = require('./helpers/fixtures');

after(async () => { await encerrar(); });

const relatorioFalso = (extra) => ({
    geradoEm: '2026-08-18T11:00:00.000Z',
    usuario: { nome: 'Eduardo', email: 'eduardo@teste.local' },
    criterioNota: 'faixa',
    resumo: {
        totalClientes: 9, clientesAtivos: 7, vendasConcluidas: 5,
        faturamentoTotal: 4200, faturamentoMes: 1500, ticketMedio: 840,
    },
    destaques: {
        melhorCliente: {
            clienteId: 1, clienteNome: 'Maria Souza',
            clienteEmail: 'maria@teste.local', clienteTelefone: '11999998888',
            score: 4.7, segmento: 'Campeão', totalCompras: 6, valorTotal: 3000,
        },
        produtoMaisComprado: { produtoId: 2, produtoNome: 'Consultoria', unidadesVendidas: 8, receita: 2400 },
        melhorVenda: { vendaId: 3, clienteNome: 'Maria Souza', valorTotal: 900, dataVenda: '2026-08-10' },
    },
    alertas: [{
        prioridade: 1, tipo: 'reconquista', titulo: 'Contate hoje',
        mensagem: 'João Lima já gastou R$ 2.000,00 com você, mas não compra há 45 dias.',
        clienteId: 4, clienteNome: 'João Lima',
        email: 'joao@teste.local', telefone: '11977776666',
    }],
    tarefasAbertas: [{ id: 1, nome: 'Enviar proposta', prazo: '2026-08-18 10:00:00', equipeNome: 'Comercial', diasParaPrazo: 0 }],
    vendasEmAberto: [{ id: 5, clienteNome: 'João Lima', valorTotal: 1200, statusVenda: 'Em Andamento', diasParado: 9 }],
    clientesInativos: [],
    clientesSemComprar: [],
    ...extra,
});

test('o e-mail traz o cabeçalho, o alerta e o contato do cliente', () =>
{
    const html = RelatorioEmailService.montarHtml(relatorioFalso());
    const texto = RelatorioEmailService.montarTexto(relatorioFalso());

    for (const conteudo of [html, texto])
    {
        assert.match(conteudo, /atividades de hoje/i);
        assert.match(conteudo, /João Lima/);
        assert.match(conteudo, /não compra há 45 dias/);
        assert.match(conteudo, /joao@teste\.local/);
        assert.match(conteudo, /11977776666/);
        assert.match(conteudo, /Enviar proposta/);
    }

    assert.match(html, /<html/i);
    assert.ok(!/<html/i.test(texto), 'a versão texto não pode ter HTML');
});

test('caracteres especiais do nome são escapados no HTML', () =>
{
    const html = RelatorioEmailService.montarHtml(relatorioFalso({
        alertas: [{
            prioridade: 1, tipo: 'reconquista', titulo: 'Contate hoje',
            mensagem: 'Cliente <script>alert(1)</script> precisa de contato.',
            clienteId: 9, clienteNome: 'X', email: null, telefone: null,
        }],
    }));

    assert.ok(!html.includes('<script>'), 'não pode injetar tag no corpo do e-mail');
    assert.match(html, /&lt;script&gt;/);
});

test('entregar NÃO chama sendMail com a flag desligada: grava no outbox', async () =>
{
    process.env.EMAIL_RELATORIO_ENVIO_ATIVO = 'false';

    const transporterQueExplode = {
        sendMail: async () =>
        {
            throw new Error('sendMail NUNCA pode ser chamado com a flag desligada');
        },
    };

    const resultado = await RelatorioEmailService.entregar(
        'eduardo@teste.local', relatorioFalso(), transporterQueExplode
    );

    assert.strictEqual(resultado.entregue, false);
    assert.strictEqual(resultado.modo, 'dry-run');
    assert.ok(resultado.caminho, 'deveria devolver o caminho do arquivo gravado');
    assert.ok(fs.existsSync(resultado.caminho));

    const conteudo = fs.readFileSync(resultado.caminho, 'utf8');
    assert.match(conteudo, /Atividades de hoje/);

    assert.ok(resultado.caminhoPdf && fs.existsSync(resultado.caminhoPdf));
    assert.strictEqual(fs.readFileSync(resultado.caminhoPdf).subarray(0, 5).toString('latin1'), '%PDF-');

    fs.unlinkSync(resultado.caminho);
    fs.unlinkSync(resultado.caminhoPdf);
});

test('com a flag ligada, envia o e-mail com o PDF do relatório anexado', async () =>
{
    process.env.EMAIL_RELATORIO_ENVIO_ATIVO = 'true';
    try
    {
        const enviados = [];
        const transporterFalso = { sendMail: async (msg) => { enviados.push(msg); } };

        const resultado = await RelatorioEmailService.entregar(
            'eduardo@teste.local', relatorioFalso(), transporterFalso
        );

        assert.strictEqual(resultado.entregue, true);
        assert.strictEqual(resultado.modo, 'smtp');
        assert.strictEqual(enviados.length, 1);

        const [msg] = enviados;
        assert.strictEqual(msg.to, 'eduardo@teste.local');
        assert.match(msg.html, /Atividades de hoje/);
        assert.strictEqual(msg.attachments.length, 1);
        const [anexo] = msg.attachments;
        assert.match(anexo.filename, /^relatorio-plainness-\d{4}-\d{2}-\d{2}\.pdf$/);
        assert.strictEqual(anexo.contentType, 'application/pdf');
        assert.strictEqual(anexo.content.subarray(0, 5).toString('latin1'), '%PDF-');
    }
    finally
    {
        process.env.EMAIL_RELATORIO_ENVIO_ATIVO = 'false';
    }
});

test('relatório sem alertas também é enviado, com o aviso "Nada urgente hoje."', async () =>
{
    process.env.EMAIL_RELATORIO_ENVIO_ATIVO = 'true';
    try
    {
        const enviados = [];
        const transporterFalso = { sendMail: async (msg) => { enviados.push(msg); } };

        const resultado = await RelatorioEmailService.entregar(
            'eduardo@teste.local', relatorioFalso({ alertas: [] }), transporterFalso
        );

        assert.strictEqual(resultado.modo, 'smtp');
        assert.strictEqual(enviados.length, 1);
        assert.match(enviados[0].html, /Nada urgente hoje\./);
        assert.match(enviados[0].text, /Nada urgente hoje\./);
        assert.strictEqual(enviados[0].attachments.length, 1);
    }
    finally
    {
        process.env.EMAIL_RELATORIO_ENVIO_ATIVO = 'false';
    }
});

test('envioAtivo só é verdadeiro com a string exata "true"', () =>
{
    process.env.EMAIL_RELATORIO_ENVIO_ATIVO = 'false';
    assert.strictEqual(RelatorioEmailService.envioAtivo(), false);

    delete process.env.EMAIL_RELATORIO_ENVIO_ATIVO;
    assert.strictEqual(RelatorioEmailService.envioAtivo(), false);

    process.env.EMAIL_RELATORIO_ENVIO_ATIVO = '1';
    assert.strictEqual(RelatorioEmailService.envioAtivo(), false);

    process.env.EMAIL_RELATORIO_ENVIO_ATIVO = 'true';
    assert.strictEqual(RelatorioEmailService.envioAtivo(), true);

    process.env.EMAIL_RELATORIO_ENVIO_ATIVO = 'false';
});
