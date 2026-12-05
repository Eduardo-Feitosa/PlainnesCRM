const PDFDocument = require('pdfkit');
const { formatarMoeda } = require('./RelatorioService');

const CORES = {
    marinho: '#1b1a4a',
    cinza: '#6b6a8f',
    claro: '#8a89a8',
    linha: '#e5e5f0',
};

const moeda = (valor) => formatarMoeda(valor).replace(/ /g, ' ');

const formatarData = (valor) =>
{
    if (!valor) return '-';
    const d = valor instanceof Date ? valor : new Date(String(valor).replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const linhaContato = (email, telefone) =>
{
    const partes = [telefone, email].filter(Boolean);
    return partes.length ? `Contato: ${partes.join(' · ')}` : '';
};

const linhaDoContato = (c) =>
{
    const historico = c.totalCompras > 0
        ? `${c.totalCompras} compra(s), ${moeda(c.valorTotal)}, última em ${formatarData(c.ultimaCompra)}`
        : 'nunca comprou';
    return `${c.clienteNome} — ${historico}`;
};

const montarConteudo = (relatorio) =>
{
    const blocos = [];
    const add = (tipo, texto) => { if (texto) blocos.push({ tipo, texto }); };
    const { destaques, resumo } = relatorio;
    const lista = (v) => (Array.isArray(v) ? v : []);

    add('titulo', 'Relatório do PlainnessCRM');
    add('subtitulo', `${relatorio.usuario?.nome ?? ''} · gerado em ${formatarData(relatorio.geradoEm)}`);

    add('secao', 'O QUE PRECISA DA SUA ATENÇÃO');
    const alertas = lista(relatorio.alertas);
    if (alertas.length)
    {
        for (const a of alertas)
        {
            add('rotulo', String(a.titulo || '').toUpperCase());
            add('texto', a.mensagem);
            add('contato', linhaContato(a.email, a.telefone));
        }
    }
    else add('vazio', 'Nada urgente hoje.');

    add('secao', 'DESTAQUES');
    const mc = destaques?.melhorCliente;
    add('texto', `Melhor cliente: ${mc
        ? `${mc.clienteNome} — segmento ${mc.segmento}, nota ${Number(mc.score).toFixed(2)} de 5, ${mc.totalCompras} compra(s) somando ${moeda(mc.valorTotal)}.`
        : 'ainda não há vendas concluídas.'}`);
    if (mc) add('contato', linhaContato(mc.clienteEmail, mc.clienteTelefone));
    const pm = destaques?.produtoMaisComprado;
    add('texto', `Produto mais comprado: ${pm
        ? `${pm.produtoNome} — ${pm.unidadesVendidas} unidade(s), ${moeda(pm.receita)} de receita.`
        : 'nenhum produto vendido até agora.'}`);
    const mv = destaques?.melhorVenda;
    add('texto', `Melhor venda: ${mv
        ? `${moeda(mv.valorTotal)} para ${mv.clienteNome ?? 'cliente removido'} em ${formatarData(mv.dataVenda)}.`
        : 'nenhuma venda concluída até agora.'}`);

    add('secao', 'NÚMEROS DO NEGÓCIO');
    add('texto',
        `Carteira de ${resumo.totalClientes} cliente(s), sendo ${resumo.clientesAtivos} ativo(s). ` +
        `${resumo.vendasConcluidas} venda(s) concluída(s) somando ${moeda(resumo.faturamentoTotal)}, ` +
        `das quais ${moeda(resumo.faturamentoMes)} neste mês. ` +
        `Ticket médio de ${moeda(resumo.ticketMedio)}.`);

    const tarefas = lista(relatorio.tarefasAbertas);
    add('secao', `TAREFAS ATIVAS (${tarefas.length})`);
    if (tarefas.length)
    {
        for (const t of tarefas)
        {
            add('texto',
                `${t.nome} — equipe ${t.equipeNome}` +
                (t.prazo ? `, prazo em ${formatarData(t.prazo)}` : ', sem prazo') +
                (t.diasParaPrazo !== null && t.diasParaPrazo !== undefined && t.diasParaPrazo < 0 ? ' (vencida)' : ''));
        }
    }
    else add('vazio', 'Nenhuma tarefa atribuída a você em aberto.');

    const vendas = lista(relatorio.vendasEmAberto);
    add('secao', `VENDAS EM ANDAMENTO (${vendas.length})`);
    if (vendas.length)
    {
        for (const v of vendas)
        {
            add('texto',
                `${v.clienteNome} — ${moeda(v.valorTotal)}, ${v.statusVenda}` +
                (v.diasParado !== null && v.diasParado !== undefined ? ` há ${v.diasParado} dia(s)` : ''));
            add('contato', linhaContato(v.clienteEmail, v.clienteTelefone));
        }
    }
    else add('vazio', 'Nenhuma venda em aberto.');

    const inativos = lista(relatorio.clientesInativos);
    add('secao', `CLIENTES INATIVOS (${inativos.length})`);
    if (inativos.length)
    {
        for (const c of inativos)
        {
            add('texto', linhaDoContato(c));
            add('contato', linhaContato(c.email, c.telefone));
        }
    }
    else add('vazio', 'Nenhum cliente marcado como inativo.');

    const semComprar = lista(relatorio.clientesSemComprar);
    add('secao', `SEM COMPRAR HÁ 30 DIAS OU MAIS (${semComprar.length})`);
    if (semComprar.length)
    {
        for (const c of semComprar)
        {
            add('texto', linhaDoContato(c));
            add('contato', linhaContato(c.email, c.telefone));
        }
    }
    else add('vazio', 'Toda a carteira comprou nos últimos 30 dias.');

    return blocos;
};

const ESTILOS = {
    titulo:    { fonte: 'Helvetica-Bold', tamanho: 20, cor: CORES.marinho, antes: 0,  depois: 2 },
    subtitulo: { fonte: 'Helvetica',      tamanho: 10, cor: CORES.cinza,   antes: 0,  depois: 10 },
    secao:     { fonte: 'Helvetica-Bold', tamanho: 10, cor: CORES.cinza,   antes: 14, depois: 6 },
    rotulo:    { fonte: 'Helvetica-Bold', tamanho: 9,  cor: CORES.cinza,   antes: 6,  depois: 1 },
    texto:     { fonte: 'Helvetica',      tamanho: 11, cor: CORES.marinho, antes: 2,  depois: 2 },
    contato:   { fonte: 'Helvetica',      tamanho: 9,  cor: CORES.cinza,   antes: 0,  depois: 2 },
    vazio:     { fonte: 'Helvetica-Oblique', tamanho: 10, cor: CORES.claro, antes: 2, depois: 2 },
};

const gerarPdf = (relatorio) => new Promise((resolve, reject) =>
{
    const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 50, bottom: 60, left: 50, right: 50 },
        bufferPages: true,
        info: { Title: 'Relatório - PlainnessCRM', Author: 'PlainnessCRM' },
    });

    const partes = [];
    doc.on('data', (p) => partes.push(p));
    doc.on('end', () => resolve(Buffer.concat(partes)));
    doc.on('error', reject);

    const largura = doc.page.width - doc.page.margins.left - doc.page.margins.right;

    for (const bloco of montarConteudo(relatorio))
    {
        const e = ESTILOS[bloco.tipo] || ESTILOS.texto;
        if (e.antes) doc.moveDown(e.antes / 12);
        const texto = bloco.texto.replace(/R\$ (?=\d)/g, 'R$ ');
        doc.font(e.fonte).fontSize(e.tamanho).fillColor(e.cor).text(texto, { width: largura });
        if (bloco.tipo === 'secao')
        {
            const y = doc.y + 2;
            doc.moveTo(doc.page.margins.left, y).lineTo(doc.page.margins.left + largura, y)
                .lineWidth(0.5).strokeColor(CORES.linha).stroke();
            doc.y = y;
        }
        if (e.depois) doc.moveDown(e.depois / 12);
    }

    const { start, count } = doc.bufferedPageRange();
    for (let i = start; i < start + count; i++)
    {
        doc.switchToPage(i);
        const margemInferior = doc.page.margins.bottom;
        const yRodape = doc.page.height - margemInferior + 20;
        doc.page.margins.bottom = 0;
        doc.font('Helvetica').fontSize(8).fillColor(CORES.claro).text(
            `PlainnessCRM · notas calculadas pelo modelo RFM + Avaliação · página ${i - start + 1} de ${count}`,
            doc.page.margins.left, yRodape,
            { width: largura, align: 'center', lineBreak: false }
        );
        doc.page.margins.bottom = margemInferior;
    }

    doc.end();
});

const nomeArquivo = (relatorio) =>
{
    const d = new Date(relatorio && relatorio.geradoEm);
    if (Number.isNaN(d.getTime())) return 'relatorio-plainness-hoje.pdf';
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `relatorio-plainness-${d.getFullYear()}-${mes}-${dia}.pdf`;
};

module.exports = { gerarPdf, montarConteudo, nomeArquivo };
