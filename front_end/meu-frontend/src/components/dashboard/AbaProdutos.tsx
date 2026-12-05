import React from 'react';
import {
    Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Pie, PieChart,
    ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import ChartCard from './ChartCard';
import TabelaRanking, { type LinhaRanking } from './TabelaRanking';
import TooltipGrafico from './TooltipGrafico';
import AbaVazia from './AbaVazia';
import { abaProdutosVazia } from './estadoVazioDashboard';
import { GridGraficos, LarguraTotal, TextoSecao, TituloSecao } from './layoutDashboard';
import {
    CORES, ESTILO_ROTULO, PALETA_SERIES, encurtar, formatarMoeda,
    formatarNumero, rotuloMoeda, rotuloNumero,
} from './graficoUtils';
import type { AnaliseProdutos } from '../../services/analise';

interface AbaProdutosProps
{
    dados: AnaliseProdutos | null;
    carregando: boolean;
    erro: boolean;
    onVerProduto: (nome: string) => void;
}

const AbaProdutos: React.FC<AbaProdutosProps> = ({ dados, carregando, erro, onVerProduto }) =>
{
    const topProdutos = dados?.topProdutos ?? [];
    const menosVendidos = dados?.menosVendidos ?? [];
    const porClassificacao = dados?.vendasPorClassificacaoPreco ?? [];
    const porNicho = dados?.produtosPorNicho ?? [];
    const bemAvaliados = dados?.produtosBemAvaliados ?? [];

    const dadosReceita = [...topProdutos]
        .sort((a, b) => b.receita - a.receita)
        .slice(0, 8)
        .map((p) => ({ nome: encurtar(p.produtoNome), receita: p.receita, unidades: p.unidadesVendidas }));

    const dadosBemAvaliados = [...bemAvaliados]
        .sort((a, b) => b.ocorrencias - a.ocorrencias)
        .slice(0, 8)
        .map((p) => ({ nome: encurtar(p.produtoNome), ocorrencias: p.ocorrencias }));

    const linhasTop: LinhaRanking[] = topProdutos.map((p) => ({
        id: p.produtoId,
        nome: p.produtoNome,
        valores: [
            formatarNumero(p.unidadesVendidas),
            formatarMoeda(p.receita),
            p.nicho || '—',
            p.classificacaoPorPreco || '—',
        ],
    }));

    const linhasMenos: LinhaRanking[] = menosVendidos.map((p) => ({
        id: p.produtoId,
        nome: p.produtoNome,
        valores: [formatarNumero(p.unidadesVendidas), formatarMoeda(p.receita)],
    }));

    const formatarValorPadrao = (valor: number, chave: string): string =>
        chave === 'receita' || chave === 'valorMedio' ? formatarMoeda(valor) : formatarNumero(valor);

    if (!carregando && (dados === null || abaProdutosVazia(dados)))
    {
        return <AbaVazia erro={erro} descricao="Cadastre produtos para ver a divisão por nicho, por preço e os rankings." />;
    }

    return (
        <>
            <TituloSecao>Composição do catálogo</TituloSecao>
            <TextoSecao>
                O que você vende, em qual faixa de preço e em quais nichos o seu catálogo está concentrado.
            </TextoSecao>

            <GridGraficos>
                <ChartCard
                    titulo="Vendas por faixa de preço"
                    descricao="Unidades vendidas em cada classificação de preço do produto."
                    altura={290}
                    carregando={carregando}
                    vazio={!porClassificacao.length}
                    mensagemVazio="Classifique seus produtos por preço para ver esta divisão."
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={porClassificacao} margin={{ top: 24, right: 12, left: 4, bottom: 4 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke={CORES.line} vertical={false} />
                            <XAxis
                                dataKey="classificacao"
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
                            <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                            <Bar
                                dataKey="unidadesVendidas"
                                name="Unidades vendidas"
                                fill={CORES.blue}
                                radius={[6, 6, 0, 0]}
                                maxBarSize={54}
                            >
                                <LabelList
                                    dataKey="unidadesVendidas"
                                    position="top"
                                    formatter={rotuloNumero}
                                    style={ESTILO_ROTULO}
                                />
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard
                    titulo="Produtos por nicho"
                    descricao="Quantos produtos cadastrados existem em cada nicho."
                    altura={290}
                    carregando={carregando}
                    vazio={!porNicho.length}
                    mensagemVazio="Cadastre produtos com nicho para ver esta divisão."
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={porNicho}
                                dataKey="totalProdutos"
                                nameKey="nicho"
                                innerRadius="45%"
                                outerRadius="72%"
                                paddingAngle={2}
                            >
                                {porNicho.map((n, i) => (
                                    <Cell key={n.nicho} fill={PALETA_SERIES[i % PALETA_SERIES.length]} />
                                ))}
                                <LabelList
                                    dataKey="totalProdutos"
                                    position="outside"
                                    formatter={rotuloNumero}
                                    style={ESTILO_ROTULO}
                                />
                            </Pie>
                            <Tooltip content={<TooltipGrafico formatarValor={formatarValorPadrao} />} />
                            <Legend wrapperStyle={{ fontSize: 12 }} />
                        </PieChart>
                    </ResponsiveContainer>
                </ChartCard>

                <LarguraTotal>
                    <ChartCard
                        titulo="Receita por produto"
                        descricao="Quanto cada produto trouxe de dinheiro em vendas concluídas."
                        altura={300}
                        carregando={carregando}
                        vazio={!dadosReceita.length}
                        mensagemVazio="Nenhum produto foi vendido ainda."
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={dadosReceita}
                                layout="vertical"
                                margin={{ top: 24, right: 72, left: 4, bottom: 4 }}
                            >
                                <CartesianGrid strokeDasharray="3 3" stroke={CORES.line} horizontal={false} />
                                <XAxis
                                    type="number"
                                    tick={{ fill: CORES.muted, fontSize: 12 }}
                                    axisLine={{ stroke: CORES.line }}
                                    tickLine={false}
                                />
                                <YAxis
                                    type="category"
                                    dataKey="nome"
                                    tick={{ fill: CORES.navy, fontSize: 12 }}
                                    axisLine={false}
                                    tickLine={false}
                                    width={150}
                                />
                                <Tooltip
                                    content={<TooltipGrafico formatarValor={formatarValorPadrao} />}
                                    cursor={{ fill: 'rgba(59, 46, 232, 0.06)' }}
                                />
                                <Bar
                                    dataKey="receita"
                                    name="Receita"
                                    fill={CORES.blue}
                                    radius={[0, 6, 6, 0]}
                                    maxBarSize={26}
                                >
                                    <LabelList
                                        dataKey="receita"
                                        position="right"
                                        formatter={rotuloMoeda}
                                        style={ESTILO_ROTULO}
                                    />
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </LarguraTotal>

                <LarguraTotal>
                    <ChartCard
                        titulo="Produtos das vendas melhor avaliadas"
                        descricao="Quantas vezes cada produto apareceu em vendas com nota 4 ou 5."
                        altura={290}
                        carregando={carregando}
                        vazio={!dadosBemAvaliados.length}
                        mensagemVazio="Nenhuma venda com avaliação 4 ou 5 até agora."
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={dadosBemAvaliados}
                                layout="vertical"
                                margin={{ top: 24, right: 72, left: 4, bottom: 4 }}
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
                                    dataKey="nome"
                                    tick={{ fill: CORES.navy, fontSize: 12 }}
                                    axisLine={false}
                                    tickLine={false}
                                    width={150}
                                />
                                <Tooltip
                                    content={<TooltipGrafico formatarValor={formatarValorPadrao} />}
                                    cursor={{ fill: 'rgba(18, 160, 106, 0.08)' }}
                                />
                                <Bar
                                    dataKey="ocorrencias"
                                    name="Vendas bem avaliadas"
                                    fill={CORES.green}
                                    radius={[0, 6, 6, 0]}
                                    maxBarSize={24}
                                >
                                    <LabelList
                                        dataKey="ocorrencias"
                                        position="right"
                                        formatter={rotuloNumero}
                                        style={ESTILO_ROTULO}
                                    />
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </LarguraTotal>
            </GridGraficos>

            <TituloSecao>Ranking de produtos</TituloSecao>
            <TextoSecao>
                Use o botão de cada linha para abrir a página de produtos já filtrada naquele nome.
            </TextoSecao>

            <GridGraficos>
                <LarguraTotal>
                    <TabelaRanking
                        titulo="Produtos mais vendidos"
                        descricao="Ordenados pela quantidade de unidades vendidas."
                        colunas={['Unidades', 'Receita', 'Nicho', 'Faixa de preço']}
                        linhas={linhasTop}
                        textoBotao="Ver produto"
                        onIr={(l) => onVerProduto(l.nome)}
                        mensagemVazio="Nenhum produto vendido ainda."
                    />
                </LarguraTotal>

                <LarguraTotal>
                    <TabelaRanking
                        titulo="Produtos que menos giram"
                        descricao="A cauda do ranking — candidatos a promoção ou revisão de preço."
                        colunas={['Unidades', 'Receita']}
                        linhas={linhasMenos}
                        textoBotao="Ver produto"
                        onIr={(l) => onVerProduto(l.nome)}
                        mensagemVazio="Nenhum produto vendido ainda."
                    />
                </LarguraTotal>
            </GridGraficos>
        </>
    );
};

export default AbaProdutos;
