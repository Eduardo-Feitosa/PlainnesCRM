import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import { formatarData, formatarMoeda } from '../components/relatorio/DocumentoRelatorio';
import type { ContatoCliente, Relatorio } from '../types/relatorio';

const CORES = {
    navy: '#1b1a4a',
    muted: '#6b6a8f',
    linha: '#e5e5f0',
    coral: '#ff6b5e',
    azul: '#3b2ee8',
};

const estilos = StyleSheet.create({
    pagina: {
        paddingTop: 42,
        paddingBottom: 52,
        paddingHorizontal: 46,
        fontSize: 10,
        color: CORES.navy,
        lineHeight: 1.6,
    },
    timbre: {
        borderBottomWidth: 2,
        borderBottomColor: CORES.navy,
        paddingBottom: 10,
        marginBottom: 20,
    },
    titulo: { fontSize: 19, fontWeight: 'bold' },
    subtitulo: { fontSize: 9, color: CORES.muted, marginTop: 3 },
    secao: { marginBottom: 18 },
    tituloSecao: {
        fontSize: 8,
        color: CORES.muted,
        letterSpacing: 1.2,
        marginBottom: 6,
        paddingBottom: 3,
        borderBottomWidth: 1,
        borderBottomColor: CORES.linha,
    },
    paragrafo: { marginBottom: 4 },
    item: { marginBottom: 6 },
    rotulo: { color: CORES.coral, fontSize: 8, letterSpacing: 0.8 },
    contato: { color: CORES.azul, fontSize: 9 },
    vazio: { color: CORES.muted, fontStyle: 'italic' },
    rodape: {
        position: 'absolute',
        bottom: 26,
        left: 46,
        right: 46,
        borderTopWidth: 1,
        borderTopColor: CORES.linha,
        paddingTop: 6,
        fontSize: 8,
        color: CORES.muted,
    },
});

const linhaContato = (email: string | null, telefone: string | null): string =>
{
    const partes = [telefone, email].filter(Boolean);
    return partes.length ? `Contato: ${partes.join(' · ')}` : '';
};

const linhaDoContato = (c: ContatoCliente): string =>
{
    const historico = c.totalCompras > 0
        ? `${c.totalCompras} compra(s), ${formatarMoeda(c.valorTotal)}, última em ${formatarData(c.ultimaCompra)}`
        : 'nunca comprou';
    return `${c.clienteNome} — ${historico}`;
};

interface RelatorioPDFProps
{
    relatorio: Relatorio;
}

export const RelatorioPDF: React.FC<RelatorioPDFProps> = ({ relatorio }) =>
{
    const { destaques, resumo } = relatorio;

    return (
        <Document title="Relatório diário - PlainnessCRM" author="PlainnessCRM">
            <Page size="A4" style={estilos.pagina}>
                <View style={estilos.timbre}>
                    <Text style={estilos.titulo}>Relatório diário</Text>
                    <Text style={estilos.subtitulo}>
                        PlainnessCRM · {relatorio.usuario.nome} · gerado em {formatarData(relatorio.geradoEm)}
                    </Text>
                </View>

                <View style={estilos.secao}>
                    <Text style={estilos.tituloSecao}>O QUE PRECISA DA SUA ATENÇÃO</Text>
                    {relatorio.alertas.length > 0 ? relatorio.alertas.map((a, i) => (
                        <View key={`${a.tipo}-${i}`} style={estilos.item}>
                            <Text style={estilos.rotulo}>{a.titulo.toUpperCase()}</Text>
                            <Text>{a.mensagem}</Text>
                            {linhaContato(a.email, a.telefone) !== '' && (
                                <Text style={estilos.contato}>{linhaContato(a.email, a.telefone)}</Text>
                            )}
                        </View>
                    )) : (
                        <Text style={estilos.vazio}>Nada urgente hoje.</Text>
                    )}
                </View>

                <View style={estilos.secao}>
                    <Text style={estilos.tituloSecao}>DESTAQUES</Text>
                    <Text style={estilos.paragrafo}>
                        Melhor cliente: {destaques.melhorCliente
                            ? `${destaques.melhorCliente.clienteNome} — segmento ${destaques.melhorCliente.segmento}, nota ${destaques.melhorCliente.score.toFixed(2)} de 5, ${destaques.melhorCliente.totalCompras} compra(s) somando ${formatarMoeda(destaques.melhorCliente.valorTotal)}.`
                            : 'ainda não há vendas concluídas.'}
                    </Text>
                    {destaques.melhorCliente && linhaContato(destaques.melhorCliente.clienteEmail, destaques.melhorCliente.clienteTelefone) !== '' && (
                        <Text style={estilos.contato}>
                            {linhaContato(destaques.melhorCliente.clienteEmail, destaques.melhorCliente.clienteTelefone)}
                        </Text>
                    )}
                    <Text style={estilos.paragrafo}>
                        Produto mais comprado: {destaques.produtoMaisComprado
                            ? `${destaques.produtoMaisComprado.produtoNome} — ${destaques.produtoMaisComprado.unidadesVendidas} unidade(s), ${formatarMoeda(destaques.produtoMaisComprado.receita)} de receita.`
                            : 'nenhum produto vendido até agora.'}
                    </Text>
                    <Text style={estilos.paragrafo}>
                        Melhor venda: {destaques.melhorVenda
                            ? `${formatarMoeda(destaques.melhorVenda.valorTotal)} para ${destaques.melhorVenda.clienteNome ?? 'cliente removido'} em ${formatarData(destaques.melhorVenda.dataVenda)}.`
                            : 'nenhuma venda concluída até agora.'}
                    </Text>
                </View>

                <View style={estilos.secao}>
                    <Text style={estilos.tituloSecao}>NÚMEROS DO NEGÓCIO</Text>
                    <Text>
                        Carteira de {resumo.totalClientes} cliente(s), sendo {resumo.clientesAtivos} ativo(s).
                        {' '}{resumo.vendasConcluidas} venda(s) concluída(s) somando {formatarMoeda(resumo.faturamentoTotal)},
                        das quais {formatarMoeda(resumo.faturamentoMes)} neste mês.
                        Ticket médio de {formatarMoeda(resumo.ticketMedio)}.
                    </Text>
                </View>

                <View style={estilos.secao}>
                    <Text style={estilos.tituloSecao}>TAREFAS ATIVAS ({relatorio.tarefasAbertas.length})</Text>
                    {relatorio.tarefasAbertas.length > 0 ? relatorio.tarefasAbertas.map((t) => (
                        <Text key={t.id} style={estilos.item}>
                            {t.nome} — equipe {t.equipeNome}, status {t.statusAtribuicao}
                            {t.prazo ? `, prazo em ${formatarData(t.prazo)}` : ', sem prazo'}
                            {t.diasParaPrazo !== null && t.diasParaPrazo < 0 ? ' (vencida)' : ''}
                        </Text>
                    )) : <Text style={estilos.vazio}>Nenhuma tarefa atribuída a você em aberto.</Text>}
                </View>

                <View style={estilos.secao}>
                    <Text style={estilos.tituloSecao}>VENDAS EM ANDAMENTO ({relatorio.vendasEmAberto.length})</Text>
                    {relatorio.vendasEmAberto.length > 0 ? relatorio.vendasEmAberto.map((v) => (
                        <View key={v.id} style={estilos.item}>
                            <Text>
                                {v.clienteNome} — {formatarMoeda(v.valorTotal)}, {v.statusVenda}
                                {v.diasParado !== null ? ` há ${v.diasParado} dia(s)` : ''}
                            </Text>
                            {linhaContato(v.clienteEmail, v.clienteTelefone) !== '' && (
                                <Text style={estilos.contato}>{linhaContato(v.clienteEmail, v.clienteTelefone)}</Text>
                            )}
                        </View>
                    )) : <Text style={estilos.vazio}>Nenhuma venda em aberto.</Text>}
                </View>

                <View style={estilos.secao}>
                    <Text style={estilos.tituloSecao}>CLIENTES INATIVOS ({relatorio.clientesInativos.length})</Text>
                    {relatorio.clientesInativos.length > 0 ? relatorio.clientesInativos.map((c) => (
                        <View key={c.clienteId} style={estilos.item}>
                            <Text>{linhaDoContato(c)}</Text>
                            {linhaContato(c.email, c.telefone) !== '' && (
                                <Text style={estilos.contato}>{linhaContato(c.email, c.telefone)}</Text>
                            )}
                        </View>
                    )) : <Text style={estilos.vazio}>Nenhum cliente marcado como inativo.</Text>}
                </View>

                <View style={estilos.secao}>
                    <Text style={estilos.tituloSecao}>
                        SEM COMPRAR HÁ 30 DIAS OU MAIS ({relatorio.clientesSemComprar.length})
                    </Text>
                    {relatorio.clientesSemComprar.length > 0 ? relatorio.clientesSemComprar.map((c) => (
                        <View key={c.clienteId} style={estilos.item}>
                            <Text>{linhaDoContato(c)}</Text>
                            {linhaContato(c.email, c.telefone) !== '' && (
                                <Text style={estilos.contato}>{linhaContato(c.email, c.telefone)}</Text>
                            )}
                        </View>
                    )) : <Text style={estilos.vazio}>Toda a carteira comprou nos últimos 30 dias.</Text>}
                </View>

                <Text
                    style={estilos.rodape}
                    render={({ pageNumber, totalPages }) =>
                        `PlainnessCRM · notas calculadas pelo modelo RFM + Avaliação · página ${pageNumber} de ${totalPages}`
                    }
                    fixed
                />
            </Page>
        </Document>
    );
};

export const nomeArquivoRelatorio = (relatorio: Relatorio): string =>
{
    const d = new Date(relatorio.geradoEm);
    if (Number.isNaN(d.getTime())) return 'relatorio-plainness-hoje.pdf';
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `relatorio-plainness-${d.getFullYear()}-${mes}-${dia}.pdf`;
};

export default RelatorioPDF;
