import React from 'react';
import {
    Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line,
    LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import ChartCard from './ChartCard';
import TabelaRanking, { type LinhaRanking } from './TabelaRanking';
import TooltipGrafico from './TooltipGrafico';
import GraficoFaturamentoMensal from './GraficoFaturamentoMensal';
import AbaVazia from './AbaVazia';
import { abaVendasVazia } from './estadoVazioDashboard';
import { GridGraficos, LarguraTotal, TextoSecao, TituloSecao } from './layoutDashboard';
import {
    CORES, ESTILO_ROTULO, PALETA_SERIES, corDoStatus, formatarCompetencia,
    formatarData, formatarMoeda, formatarMoedaCurta, formatarNumero,
    rotuloMoeda, rotuloNumero,
} from './graficoUtils';
import type { AnaliseVendas } from '../../services/analise';

interface AbaVendasProps
{
    dados: AnaliseVendas | null;
    carregando: boolean;
    erro: boolean;
    onVerVenda: (termo: string) => void;
}

const AbaVendas: React.FC<AbaVendasProps> = ({ dados, carregando, erro, onVerVenda }) =>
{
    const porMes = dados?.vendasPorMes ?? [];
    const porStatus = dados?.vendasPorStatus ?? [];
    const porCanal = dados?.vendasPorCanal ?? [];
    const avaliacoes = dados?.distribuicaoAvaliacoes ?? [];
    const ticketMedio = dados?.ticketMedioPorMes ?? [];
    const funil = dados?.funil ?? [];
    const melhores = dados?.melhoresVendas ?? [];

    const dadosStatus = [...porStatus]
        .sort((a, b) => b.totalVendas - a.totalVendas)
        .map((s) => ({ status: s.status, total: s.totalVendas, valor: s.valorTotal }));

    const dadosAvaliacoes = avaliacoes.map((a) => ({
        nota: `${a.avaliacao} ${a.avaliacao === 1 ? 'estrela' : 'estrelas'}`,
        total: a.totalVendas,
    }));

    const linhasMelhores: LinhaRanking[] = melhores.map((v) => ({
        id: v.vendaId,
        nome: v.clienteNome ?? 'Sem cliente',
        valores: [
            formatarMoeda(v.valorTotal),
            formatarNumero(v.totalItens),
            v.avaliacao === null ? '—' : String(v.avaliacao),
            v.canal || '—',
            formatarData(v.dataVenda),
        ],
    }));

    const formatarValorPadrao = (valor: number, chave: string): string =>
        chave === 'faturamento' || chave === 'valor' || chave === 'ticketMedio'
            ? formatarMoeda(valor)
            : formatarNumero(valor);

    if (!carregando && (dados === null || abaVendasVazia(dados)))
    {
        return <AbaVazia erro={erro} descricao="Registre vendas para ver o funil, os canais e a evolução mensal." />;
    }

    return (
        <>
            <TituloSecao>Desempenho das vendas</TituloSecao>
            <TextoSecao>
                Taxa de conversão de <strong>{dados?.taxaConversao ?? 0}%</strong> e cancelamento de{' '}
                <strong>{dados?.taxaCancelamento ?? 0}%</strong> sobre todas as vendas registradas.
            </TextoSecao>

            <GridGraficos>
                <LarguraTotal>
                    <GraficoFaturamentoMensal dados={porMes} carregando={carregando} />
                </LarguraTotal>

                <ChartCard
                    titulo="Vendas por situação"
                    descricao="Concluídas, em andamento, pendentes e canceladas."
                    altura={280}
                    carregando={carregando}
                    vazio={!dadosStatus.length}
                    mensagemVazio="Nenhuma venda registrada até agora."
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={dadosStatus}
                            layout="vertical"
                            margin={{ top: 24, right: 52, left: 4, bottom: 4 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" stroke={CORES.line} horizontal={false} />
                            <XAxis
                                type="number"
                                tick={{ fill: CORES.muted, fontSize: 12 }}
                                axisLine={{ stroke: CORES.line }}
                                tickLine={false}
                                allowDecimals={false}
                            />
                            <YAxis
                                type="category"
                                dataKey="status"
                                tick={{ fill: CORES.navy, fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                                width={110}
                            />
                            <Tooltip
                                content={<TooltipGrafico formatarValor={formatarValorPadrao} />}
                                cursor={{ fill: 'rgba(59, 46, 232, 0.06)' }}
                            />
                            <Bar dataKey="total" name="Vendas" radius={[0, 6, 6, 0]} maxBarSize={34}>
                                {dadosStatus.map((item) => (
                                    <Cell key={item.status} fill={corDoStatus(item.status)} />
                                ))}
                                <LabelList
                                    dataKey="total"
                                    position="right"
                                    formatter={rotuloNumero}
                                    style={ESTILO_ROTULO}
                                />
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard
                    titulo="Funil de vendas"
                    descricao="Quantas vendas alcançaram cada etapa até serem concluídas."
                    altura={280}
                    carregando={carregando}
                    vazio={!funil.length || funil.every((f) => f.total === 0)}
                    mensagemVazio="Registre vendas para montar o funil."
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={funil}
                            layout="vertical"
                            margin={{ top: 24, right: 52, left: 4, bottom: 4 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" stroke={CORES.line} horizontal={false} />
                            <XAxis
                                type="number"
                                tick={{ fill: CORES.muted, fontSize: 12 }}
                                axisLine={{ stroke: CORES.line }}
                                tickLine={false}
                                allowDecimals={false}
                            />
                            <YAxis
                                type="category"
                                dataKey="etapa"
                                tick={{ fill: CORES.navy, fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                                width={110}
                            />
                            <Tooltip
                                content={<TooltipGrafico formatarValor={formatarValorPadrao} />}
                                cursor={{ fill: 'rgba(59, 46, 232, 0.06)' }}
                            />
                            <Bar dataKey="total" name="Vendas" radius={[0, 6, 6, 0]} maxBarSize={34}>
                                {funil.map((etapa, i) => (
                                    <Cell key={etapa.etapa} fill={PALETA_SERIES[i % PALETA_SERIES.length]} />
                                ))}
                                <LabelList
                                    dataKey="total"
                                    position="right"
                                    formatter={rotuloNumero}
                                    style={ESTILO_ROTULO}
                                />
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard
                    titulo="Vendas por canal"
                    descricao="De onde vêm as vendas concluídas."
                    altura={280}
                    carregando={carregando}
                    vazio={!porCanal.length}
                    mensagemVazio="Informe o canal nas vendas para ver esta divisão."
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={porCanal} margin={{ top: 24, right: 12, left: 4, bottom: 4 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={CORES.line} vertical={false} />
                            <XAxis
                                dataKey="canal"
                                tick={{ fill: CORES.muted, fontSize: 12 }}
                                axisLine={{ stroke: CORES.line }}
                                tickLine={false}
                            />
                            <YAxis
                                tick={{ fill: CORES.muted, fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                                allowDecimals={false}
                                width={40}
                            />
                            <Tooltip
                                content={<TooltipGrafico formatarValor={formatarValorPadrao} />}
                                cursor={{ fill: 'rgba(59, 46, 232, 0.06)' }}
                            />
                            <Bar dataKey="totalVendas" name="Vendas" radius={[6, 6, 0, 0]} maxBarSize={48}>
                                {porCanal.map((c, i) => (
                                    <Cell key={c.canal} fill={PALETA_SERIES[i % PALETA_SERIES.length]} />
                                ))}
                                <LabelList
                                    dataKey="totalVendas"
                                    position="top"
                                    formatter={rotuloNumero}
                                    style={ESTILO_ROTULO}
                                />
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard
                    titulo="Como os clientes avaliam"
                    descricao="Distribuição das notas de 1 a 5 nas vendas concluídas."
                    altura={280}
                    carregando={carregando}
                    vazio={!dadosAvaliacoes.length}
                    mensagemVazio="Nenhuma venda foi avaliada até agora."
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dadosAvaliacoes} margin={{ top: 24, right: 12, left: 4, bottom: 4 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={CORES.line} vertical={false} />
                            <XAxis
                                dataKey="nota"
                                tick={{ fill: CORES.muted, fontSize: 12 }}
                                axisLine={{ stroke: CORES.line }}
                                tickLine={false}
                            />
                            <YAxis
                                tick={{ fill: CORES.muted, fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                                allowDecimals={false}
                                width={40}
                            />
                            <Tooltip
                                content={<TooltipGrafico formatarValor={formatarValorPadrao} />}
                                cursor={{ fill: 'rgba(18, 160, 106, 0.08)' }}
                            />
                            <Bar
                                dataKey="total"
                                name="Vendas"
                                fill={CORES.green}
                                radius={[6, 6, 0, 0]}
                                maxBarSize={48}
                            >
                                <LabelList
                                    dataKey="total"
                                    position="top"
                                    formatter={rotuloNumero}
                                    style={ESTILO_ROTULO}
                                />
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

                <LarguraTotal>
                    <ChartCard
                        titulo="Ticket médio por mês"
                        descricao="Valor médio de cada venda concluída ao longo do tempo."
                        altura={280}
                        carregando={carregando}
                        vazio={!ticketMedio.length}
                        mensagemVazio="Registre vendas concluídas para calcular o ticket médio."
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={ticketMedio} margin={{ top: 24, right: 12, left: 4, bottom: 4 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke={CORES.line} vertical={false} />
                                <XAxis
                                    dataKey="competencia"
                                    tickFormatter={formatarCompetencia}
                                    tick={{ fill: CORES.muted, fontSize: 12 }}
                                    axisLine={{ stroke: CORES.line }}
                                    tickLine={false}
                                />
                                <YAxis
                                    tickFormatter={formatarMoedaCurta}
                                    tick={{ fill: CORES.muted, fontSize: 12 }}
                                    axisLine={false}
                                    tickLine={false}
                                    width={82}
                                />
                                <Tooltip
                                    content={
                                        <TooltipGrafico
                                            formatarValor={formatarValorPadrao}
                                            formatarTitulo={formatarCompetencia}
                                        />
                                    }
                                    cursor={{ stroke: CORES.coralDark, strokeWidth: 1 }}
                                />
                                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                                <Line
                                    type="monotone"
                                    dataKey="ticketMedio"
                                    name="Ticket médio"
                                    stroke={CORES.coralDark}
                                    strokeWidth={2.5}
                                    dot={{ r: 3 }}
                                >
                                    <LabelList
                                        dataKey="ticketMedio"
                                        position="top"
                                        offset={10}
                                        formatter={rotuloMoeda}
                                        style={ESTILO_ROTULO}
                                    />
                                </Line>
                            </LineChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </LarguraTotal>

                <LarguraTotal>
                    <TabelaRanking
                        titulo="Maiores vendas"
                        descricao="As vendas concluídas de maior valor."
                        colunas={['Valor', 'Itens', 'Avaliação', 'Canal', 'Data']}
                        linhas={linhasMelhores}
                        textoBotao="Ver venda"
                        onIr={(l) => onVerVenda(l.nome)}
                        mensagemVazio="Nenhuma venda concluída ainda."
                    />
                </LarguraTotal>
            </GridGraficos>
        </>
    );
};

export default AbaVendas;
