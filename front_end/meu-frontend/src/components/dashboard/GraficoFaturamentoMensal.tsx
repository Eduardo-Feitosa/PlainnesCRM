import React from 'react';
import {
    Bar, CartesianGrid, ComposedChart, LabelList, Legend, Line,
    ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import ChartCard from './ChartCard';
import TooltipGrafico from './TooltipGrafico';
import {
    CORES, ESTILO_ROTULO, formatarCompetencia, formatarMoeda,
    formatarMoedaCurta, formatarNumero, rotuloMoeda, rotuloNumero,
} from './graficoUtils';
import type { PontoMensal } from '../../services/analise';

const FOLGA_TOPO_BARRA = 1.75;
const FOLGA_TOPO_LINHA = 1.12;

const criarLimiteSuperior = (folga: number) => (dataMax: number): number =>
{
    const max = Number(dataMax);
    if (!Number.isFinite(max) || max <= 0) return 1;
    return Math.ceil(max * folga);
};

const limiteBarra = criarLimiteSuperior(FOLGA_TOPO_BARRA);
const limiteLinha = criarLimiteSuperior(FOLGA_TOPO_LINHA);

const formatarValor = (valor: number, chave: string): string =>
    chave === 'faturamento' ? formatarMoeda(valor) : formatarNumero(valor);

interface GraficoFaturamentoMensalProps
{
    dados: PontoMensal[];
    carregando: boolean;
    titulo?: string;
    descricao?: string;
}

const GraficoFaturamentoMensal: React.FC<GraficoFaturamentoMensalProps> = ({
    dados,
    carregando,
    titulo = 'Faturamento mensal',
    descricao = 'Últimos 12 meses, considerando apenas vendas concluídas.',
}) => (
    <ChartCard
        titulo={titulo}
        descricao={descricao}
        altura={320}
        carregando={carregando}
        vazio={!dados.length}
        mensagemVazio="Registre vendas concluídas para acompanhar a evolução mensal."
    >
        <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={dados} margin={{ top: 28, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={CORES.line} vertical={false} />

                <XAxis
                    dataKey="competencia"
                    tickFormatter={formatarCompetencia}
                    tick={{ fill: CORES.muted, fontSize: 12 }}
                    axisLine={{ stroke: CORES.line }}
                    tickLine={false}
                />

                <YAxis
                    yAxisId="esquerda"
                    domain={[0, limiteBarra]}
                    tickFormatter={formatarMoedaCurta}
                    tick={{ fill: CORES.muted, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={82}
                />

                <YAxis
                    yAxisId="direita"
                    orientation="right"
                    domain={[0, limiteLinha]}
                    tickFormatter={formatarNumero}
                    tick={{ fill: CORES.muted, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    width={40}
                />

                <Tooltip
                    content={
                        <TooltipGrafico
                            formatarValor={formatarValor}
                            formatarTitulo={formatarCompetencia}
                        />
                    }
                    cursor={{ fill: 'rgba(59, 46, 232, 0.06)' }}
                />

                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />

                <Bar
                    yAxisId="esquerda"
                    dataKey="faturamento"
                    name="Faturamento"
                    fill={CORES.blue}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={46}
                >
                    <LabelList
                        dataKey="faturamento"
                        position="top"
                        offset={6}
                        formatter={rotuloMoeda}
                        style={ESTILO_ROTULO}
                    />
                </Bar>

                <Line
                    yAxisId="direita"
                    type="monotone"
                    dataKey="totalVendas"
                    name="Nº de vendas"
                    stroke={CORES.green}
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                >
                    <LabelList
                        dataKey="totalVendas"
                        position="top"
                        offset={14}
                        formatter={rotuloNumero}
                        style={{ ...ESTILO_ROTULO, fill: CORES.green }}
                    />
                </Line>
            </ComposedChart>
        </ResponsiveContainer>
    </ChartCard>
);

export default GraficoFaturamentoMensal;
