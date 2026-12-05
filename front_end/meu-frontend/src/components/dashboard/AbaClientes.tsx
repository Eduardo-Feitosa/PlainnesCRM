import React from 'react';
import {
    Bar, BarChart, CartesianGrid, Cell, LabelList, PolarAngleAxis, PolarGrid,
    PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import ChartCard from './ChartCard';
import TabelaRanking, { type LinhaRanking } from './TabelaRanking';
import TooltipGrafico from './TooltipGrafico';
import AbaVazia from './AbaVazia';
import { abaClientesVazia } from './estadoVazioDashboard';
import { GridGraficos, LarguraTotal, TextoSecao, TituloSecao } from './layoutDashboard';
import {
    CORES, ESTILO_ROTULO, corDoSegmento, formatarData, formatarMoeda,
    formatarNumero, rotuloNota, rotuloNumero,
} from './graficoUtils';
import type { AnaliseClientes } from '../../services/analise';

interface AbaClientesProps
{
    dados: AnaliseClientes | null;
    carregando: boolean;
    erro: boolean;
    onVerCliente: (nome: string) => void;
}

const AbaClientes: React.FC<AbaClientesProps> = ({ dados, carregando, erro, onVerCliente }) =>
{
    const melhores = dados?.melhoresClientes ?? [];
    const piores = dados?.clientesMenosProvaveis ?? [];
    const leads = dados?.leadsNoFunil ?? [];
    const reativar = dados?.clientesParaReativar ?? [];
    const segmentos = dados?.distribuicaoSegmentos ?? [];
    const mediaEixos = dados?.mediaEixos ?? [];

    const linhasMelhores: LinhaRanking[] = melhores.map((c) => ({
        id: c.clienteId,
        nome: c.clienteNome,
        etiqueta: { texto: c.segmento, cor: corDoSegmento(c.segmento) },
        valores: [
            String(c.score),
            formatarNumero(c.totalCompras),
            formatarMoeda(c.valorTotal),
            c.mediaAvaliacao === null ? '—' : c.mediaAvaliacao.toFixed(1),
            formatarData(c.ultimaCompra),
        ],
    }));

    const linhasPiores: LinhaRanking[] = piores.map((c) => ({
        id: c.clienteId,
        nome: c.clienteNome,
        etiqueta: { texto: c.segmento, cor: corDoSegmento(c.segmento) },
        valores: [
            String(c.score),
            formatarNumero(c.totalCompras),
            c.diasSemComprar === null ? 'Nunca comprou' : `${formatarNumero(c.diasSemComprar)} dias`,
        ],
    }));

    const linhasLeads: LinhaRanking[] = leads.map((l) => ({
        id: l.clienteId,
        nome: l.clienteNome,
        valores: [
            formatarNumero(l.vendasEmAberto),
            formatarMoeda(l.valorEmAberto),
            formatarData(l.ultimaMovimentacao),
        ],
    }));

    const linhasReativar: LinhaRanking[] = reativar.map((c) => ({
        id: c.clienteId,
        nome: c.clienteNome,
        valores: [
            String(c.score),
            formatarNumero(c.totalCompras),
            c.diasSemComprar === null ? '—' : `${formatarNumero(c.diasSemComprar)} dias`,
        ],
    }));

    const dadosSegmentos = [...segmentos].sort((a, b) => b.total - a.total);

    const formatarValorPadrao = (valor: number, chave: string): string =>
        chave === 'valor' ? formatarMoeda(valor) : formatarNumero(valor);

    if (!carregando && (dados === null || abaClientesVazia(dados)))
    {
        return <AbaVazia erro={erro} descricao="Cadastre clientes para ver a segmentação e os rankings desta página." />;
    }

    return (
        <>
            <TituloSecao>Perfil da carteira</TituloSecao>
            <TextoSecao>
                Como os seus clientes se distribuem pelos segmentos do modelo RFM e onde a
                carteira está forte ou fraca. Notas de 1 a 5 em cada eixo.
            </TextoSecao>

            <GridGraficos>
                <ChartCard
                    titulo="Clientes por segmento"
                    descricao="Campeão, Fiel, Promissor, Em risco, Hibernando e sem compras."
                    altura={300}
                    carregando={carregando}
                    vazio={!dadosSegmentos.length}
                    mensagemVazio="Cadastre clientes para ver a segmentação."
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={dadosSegmentos}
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
                                dataKey="segmento"
                                tick={{ fill: CORES.navy, fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                                width={110}
                            />
                            <Tooltip
                                content={<TooltipGrafico formatarValor={formatarValorPadrao} />}
                                cursor={{ fill: 'rgba(59, 46, 232, 0.06)' }}
                            />
                            <Bar dataKey="total" name="Clientes" radius={[0, 6, 6, 0]} maxBarSize={28}>
                                {dadosSegmentos.map((s) => (
                                    <Cell key={s.segmento} fill={corDoSegmento(s.segmento)} />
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
                    titulo="Força média da carteira"
                    descricao="Nota média de 1 a 5 em cada eixo do modelo — quanto maior a área, melhor."
                    altura={300}
                    carregando={carregando}
                    vazio={!mediaEixos.length}
                    mensagemVazio="Registre vendas concluídas para calcular as médias."
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <RadarChart data={mediaEixos} outerRadius="72%">
                            <PolarGrid stroke={CORES.line} />
                            <PolarAngleAxis dataKey="eixo" tick={{ fill: CORES.navy, fontSize: 12 }} />
                            <PolarRadiusAxis
                                domain={[0, 5]}
                                tick={{ fill: CORES.muted, fontSize: 11 }}
                                axisLine={false}
                            />
                            <Tooltip content={<TooltipGrafico formatarValor={(v) => v.toFixed(2)} />} />
                            <Radar
                                name="Nota média"
                                dataKey="nota"
                                stroke={CORES.blue}
                                fill={CORES.blue}
                                fillOpacity={0.28}
                            >
                                <LabelList
                                    dataKey="nota"
                                    position="top"
                                    formatter={rotuloNota}
                                    style={ESTILO_ROTULO}
                                />
                            </Radar>
                        </RadarChart>
                    </ResponsiveContainer>
                </ChartCard>
            </GridGraficos>

            <TituloSecao>Quem são os seus clientes</TituloSecao>
            <TextoSecao>
                Use o botão de cada linha para abrir a página de clientes já filtrada naquele nome.
            </TextoSecao>

            <GridGraficos>
                <LarguraTotal>
                    <TabelaRanking
                        titulo="Top 10 melhores clientes"
                        descricao="Ordenados pela nota final do modelo RFM + Avaliação."
                        colunas={['Nota', 'Compras', 'Total gasto', 'Avaliação', 'Última compra']}
                        linhas={linhasMelhores}
                        textoBotao="Ver cliente"
                        onIr={(l) => onVerCliente(l.nome)}
                        mensagemVazio="Nenhuma venda concluída ainda."
                    />
                </LarguraTotal>

                <LarguraTotal>
                    <TabelaRanking
                        titulo="Top 10 clientes menos prováveis"
                        descricao="Menor nota do modelo — quem tem menos chance de comprar novamente."
                        colunas={['Nota', 'Compras', 'Sem comprar há']}
                        linhas={linhasPiores}
                        textoBotao="Ver cliente"
                        onIr={(l) => onVerCliente(l.nome)}
                        mensagemVazio="Cadastre clientes para ver esta análise."
                    />
                </LarguraTotal>

                <TabelaRanking
                    titulo="Leads no funil"
                    descricao="Estão negociando (venda pendente ou em andamento) e nunca fecharam."
                    colunas={['Em aberto', 'Valor', 'Movimentação']}
                    linhas={linhasLeads}
                    textoBotao="Ver cliente"
                    onIr={(l) => onVerCliente(l.nome)}
                    mensagemVazio="Nenhum lead em negociação no momento."
                />

                <TabelaRanking
                    titulo="Clientes para reativar"
                    descricao="Compravam bem e pararam — vale uma abordagem de reconquista."
                    colunas={['Nota', 'Compras', 'Sem comprar há']}
                    linhas={linhasReativar}
                    textoBotao="Ver cliente"
                    onIr={(l) => onVerCliente(l.nome)}
                    mensagemVazio="Nenhum cliente em risco de abandono."
                />
            </GridGraficos>
        </>
    );
};

export default AbaClientes;
