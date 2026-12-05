const fs = require('node:fs/promises');
const path = require('node:path');
const nodemailer = require('nodemailer');
const { formatarMoeda } = require('./RelatorioService');
const RelatorioPdfService = require('./RelatorioPdfService');

const AVISO_SEM_ALERTAS = 'Nada urgente hoje.';

const ASSUNTO = 'PlainnessCRM - Atividades de hoje';
const CABECALHO = 'Atividades de hoje';

const PASTA_OUTBOX = path.join(__dirname, '..', '..', 'outbox');

const envioAtivo = () => process.env.EMAIL_RELATORIO_ENVIO_ATIVO === 'true';

const escapar = (valor) => String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const dataLegivel = (iso) =>
{
    const d = iso ? new Date(iso) : new Date();
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const contatoEmTexto = (alerta) =>
{
    const partes = [];
    if (alerta.telefone) partes.push(alerta.telefone);
    if (alerta.email) partes.push(alerta.email);
    return partes.length ? `    Contato: ${partes.join(' | ')}` : '';
};

const montarTexto = (relatorio) =>
{
    const linhas = [];

    linhas.push(CABECALHO.toUpperCase());
    linhas.push(`PlainnessCRM - ${dataLegivel(relatorio.geradoEm)}`);
    linhas.push('');
    linhas.push(`Ola, ${relatorio.usuario.nome}!`);
    linhas.push('');

    linhas.push('O QUE PRECISA DA SUA ATENCAO');
    if (!relatorio.alertas.length) linhas.push(AVISO_SEM_ALERTAS);
    for (const a of relatorio.alertas)
    {
        linhas.push(`- ${a.titulo}: ${a.mensagem}`);
        const contato = contatoEmTexto(a);
        if (contato) linhas.push(contato);
    }
    linhas.push('');

    const d = relatorio.destaques;
    linhas.push('RESUMO DO NEGOCIO');
    if (d.melhorCliente)
    {
        linhas.push(
            `- Melhor cliente: ${d.melhorCliente.clienteNome} ` +
            `(${d.melhorCliente.segmento}, ${formatarMoeda(d.melhorCliente.valorTotal)} em ` +
            `${d.melhorCliente.totalCompras} compras)`
        );
    }
    if (d.produtoMaisComprado)
    {
        linhas.push(
            `- Produto mais comprado: ${d.produtoMaisComprado.produtoNome} ` +
            `(${d.produtoMaisComprado.unidadesVendidas} unidades)`
        );
    }
    linhas.push(`- Faturamento do mes: ${formatarMoeda(relatorio.resumo.faturamentoMes)}`);
    linhas.push(`- Ticket medio: ${formatarMoeda(relatorio.resumo.ticketMedio)}`);
    linhas.push('');

    if (relatorio.vendasEmAberto.length)
    {
        const soma = relatorio.vendasEmAberto.reduce((t, v) => t + v.valorTotal, 0);
        linhas.push(
            `VENDAS EM ABERTO: ${relatorio.vendasEmAberto.length} negociacao(oes), ` +
            `${formatarMoeda(soma)} no total`
        );
        linhas.push('');
    }

    if (relatorio.tarefasAbertas.length)
    {
        linhas.push(`SUAS TAREFAS (${relatorio.tarefasAbertas.length} em aberto)`);
        for (const t of relatorio.tarefasAbertas.slice(0, 5))
        {
            linhas.push(`- ${t.nome}${t.equipeNome ? ` (${t.equipeNome})` : ''}`);
        }
        linhas.push('');
    }

    linhas.push('O relatorio completo esta no PDF em anexo.');
    linhas.push('');
    linhas.push('Voce recebe este e-mail porque ativou as notificacoes na pagina de');
    linhas.push('Relatorios do PlainnessCRM. Para parar, desative por la.');

    return linhas.join('\n');
};

const montarHtml = (relatorio) =>
{
    const d = relatorio.destaques;

    const alertasHtml = relatorio.alertas.map((a) =>
    {
        const contatos = [];
        if (a.telefone)
        {
            contatos.push(`<strong style="color:#1b1a4a;">${escapar(a.telefone)}</strong>`);
        }
        if (a.email)
        {
            contatos.push(`<strong style="color:#1b1a4a;">${escapar(a.email)}</strong>`);
        }

        return `
        <tr>
          <td style="padding:14px 18px;border-bottom:1px solid #ececf4;">
            <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#6b6a8f;">
              ${escapar(a.titulo)}
            </div>
            <div style="font-size:15px;color:#1b1a4a;margin-top:4px;">
              ${escapar(a.mensagem)}
            </div>
            ${contatos.length
              ? `<div style="font-size:13px;color:#6b6a8f;margin-top:6px;">Contato: ${contatos.join(' &nbsp;|&nbsp; ')}</div>`
              : ''}
          </td>
        </tr>`;
    }).join('') || `
        <tr>
          <td style="padding:14px 18px;font-size:15px;color:#6b6a8f;font-style:italic;">
            ${escapar(AVISO_SEM_ALERTAS)}
          </td>
        </tr>`;

    const resumoHtml = [
        d.melhorCliente
            ? `<li>Melhor cliente: <strong>${escapar(d.melhorCliente.clienteNome)}</strong> (${escapar(d.melhorCliente.segmento)}, ${formatarMoeda(d.melhorCliente.valorTotal)} em ${d.melhorCliente.totalCompras} compras)</li>`
            : '',
        d.produtoMaisComprado
            ? `<li>Produto mais comprado: <strong>${escapar(d.produtoMaisComprado.produtoNome)}</strong> (${d.produtoMaisComprado.unidadesVendidas} unidades)</li>`
            : '',
        `<li>Faturamento do mês: <strong>${formatarMoeda(relatorio.resumo.faturamentoMes)}</strong></li>`,
        `<li>Ticket médio: <strong>${formatarMoeda(relatorio.resumo.ticketMedio)}</strong></li>`,
    ].filter(Boolean).join('');

    const tarefasHtml = relatorio.tarefasAbertas.length
        ? `<p style="margin:18px 0 6px;font-size:14px;color:#1b1a4a;">
             <strong>Suas tarefas:</strong> ${relatorio.tarefasAbertas.length} em aberto.
           </p>
           <ul style="margin:0;padding-left:18px;font-size:14px;color:#1b1a4a;line-height:1.7;">
             ${relatorio.tarefasAbertas.slice(0, 5).map((t) =>
                 `<li>${escapar(t.nome)}${t.equipeNome ? ` <span style="color:#6b6a8f;">(${escapar(t.equipeNome)})</span>` : ''}</li>`
             ).join('')}
           </ul>`
        : '';

    return `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>${escapar(ASSUNTO)}</title></head>
<body style="margin:0;padding:24px;background:#f4f4fa;font-family:Inter,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e5f0;">
    <tr>
      <td style="background:#1b1a4a;padding:22px 24px;">
        <div style="color:#ffffff;font-size:20px;font-weight:800;">${escapar(CABECALHO)}</div>
        <div style="color:rgba(255,255,255,.7);font-size:13px;margin-top:2px;">
          PlainnessCRM &middot; ${escapar(dataLegivel(relatorio.geradoEm))}
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:20px 24px 8px;font-size:15px;color:#1b1a4a;">
        Olá, <strong>${escapar(relatorio.usuario.nome)}</strong>!
      </td>
    </tr>
    <tr>
      <td style="padding:0 24px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #ececf4;border-radius:10px;">
          ${alertasHtml}
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:18px 24px 4px;">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#6b6a8f;">
          Resumo do negócio
        </div>
        <ul style="margin:8px 0 0;padding-left:18px;font-size:14px;color:#1b1a4a;line-height:1.7;">
          ${resumoHtml}
        </ul>
        ${tarefasHtml}
        <p style="margin:18px 0 0;font-size:14px;color:#1b1a4a;">
          O relatório completo está no <strong>PDF em anexo</strong>.
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding:18px 24px 24px;font-size:12px;color:#8a89a8;border-top:1px solid #ececf4;">
        Você recebe este e-mail porque ativou as notificações na página de Relatórios
        do PlainnessCRM. Para parar, desative por lá.
      </td>
    </tr>
  </table>
</body>
</html>`;
};

const gravarNoOutbox = async (destinatario, html, pdf) =>
{
    await fs.mkdir(PASTA_OUTBOX, { recursive: true });

    const carimbo = new Date().toISOString().replace(/[:.]/g, '-');
    const alvo = String(destinatario).replace(/[^a-z0-9]/gi, '_').slice(0, 40);
    const base = path.join(PASTA_OUTBOX, `${carimbo}__${alvo}`);

    await fs.writeFile(`${base}.html`, html, 'utf8');
    await fs.writeFile(`${base}.pdf`, pdf);
    return { caminho: `${base}.html`, caminhoPdf: `${base}.pdf` };
};

let transporterPadrao = null;
const obterTransporter = () =>
{
    if (transporterPadrao) return transporterPadrao;
    transporterPadrao = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: Number(process.env.EMAIL_PORT || 587),
        secure: false,
        requireTLS: true,
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD },
        tls: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
    });
    return transporterPadrao;
};

const entregar = async (destinatario, relatorio, transporterInjetado = null) =>
{
    if (!relatorio) return { entregue: false, modo: 'nenhum', motivo: 'sem_relatorio' };

    const html = montarHtml(relatorio);
    const pdf = await RelatorioPdfService.gerarPdf(relatorio);

    if (!envioAtivo())
    {
        const { caminho, caminhoPdf } = await gravarNoOutbox(destinatario, html, pdf);
        console.log(`📄 [dry-run] relatório de ${destinatario} gravado em ${caminho} (+ PDF)`);
        return { entregue: false, modo: 'dry-run', caminho, caminhoPdf };
    }

    const transporter = transporterInjetado || obterTransporter();
    await transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: destinatario,
        subject: ASSUNTO,
        text: montarTexto(relatorio),
        html,
        attachments: [{
            filename: RelatorioPdfService.nomeArquivo(relatorio),
            content: pdf,
            contentType: 'application/pdf',
        }],
    });

    return { entregue: true, modo: 'smtp' };
};

module.exports = {
    ASSUNTO,
    CABECALHO,
    PASTA_OUTBOX,
    envioAtivo,
    montarTexto,
    montarHtml,
    entregar,
};
