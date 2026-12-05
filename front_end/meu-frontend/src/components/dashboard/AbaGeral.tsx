import React from 'react';
import {
    Bar, BarChart, CartesianGrid, Cell, LabelList, Legend,
    ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import ChartCard from './ChartCard';
import DestaqueCard from './DestaqueCard';
import TooltipGrafico from './TooltipGrafico';
import GraficoFaturamentoMensal from './GraficoFaturamentoMensal';
import AbaVazia from './AbaVazia';
import { abaGeralVazia } from './estadoVazioDashboard';
import { GridDestaques, GridGraficos, LarguraTotal, TextoSecao, TituloSecao } from './layoutDashboard';
import {
    CORES, ESTILO_ROTULO, corDoStatus, encurtar,
    formatarMoeda, formatarNumero, rotuloNota, rotuloNumero,
} from './graficoUtils';
import type { AnaliseGeral } from '../../services/analise';

interface AbaGeralProps
{
    dados: AnaliseGeral | null;
    carregando: boolean;
    erro: boolean;
    onVerCliente: (nome: string) => void;
    onVerProduto: (nome: string) => void;
    onVerVenda: (termo: string) => void;
}

const AbaGeral: React.FC<AbaGeralProps> = ({ dados, carregando, erro, onVerCliente, onVerProduto, onVerVenda }) =>
{
    const melhoresClientes = dados?.melhoresClientes ?? [];
    const menosProvaveis = dados?.clientesMenosProvaveis ?? [];
    const vendasPorMes = dados?.vendasPorMes ?? [];
    const vendasPorStatus = dados?.vendasPorStatus ?? [];
    const topProdutos = dados?.topProdutos ?? [];
    const porClassificacao = dados?.vendasPorClassificacaoPreco ?? [];

    const dadosTopClientes = [...melhoresClientes]
        .sort((a, b) => b.score - a.score)
        .map((c) => ({ nome: encurtar(c.clienteNome), score: c.score, valor: c.valorTotal, compras: c.totalCompras }));

    const dadosPioresClientes = [...menosProvaveis]
        .sort((a, b) => a.score - b.score)
        .map((c) => ({ nome: encurtar(c.clienteNome), score: c.score, compras: c.totalCompras }));

    const dadosStatus = [...vendasPorStatus]
        .sort((a, b) => b.totalVendas - a.totalVendas)
        .map((s) => ({ status: s.status, total: s.totalVendas, valor: s.valorTotal }));

    const dadosProdutos = [...topProdutos]
        .sort((a, b) => b.unidadesVendidas - a.unidadesVendidas)
        .slice(0, 8)
        .map((p) => ({ nome: encurtar(p.produtoNome), unidades: p.unidadesVendidas, receita: p.receita }));

    const dadosMes = vendasPorMes.map((m) => ({
        competencia: m.competencia,
        faturamento: m.faturamento,
        totalVendas: m.totalVendas,
    }));

    const melhorCliente = dados?.melhorCliente ?? null;
    const melhorProduto = dados?.melhorProduto ?? null;
    const melhorVenda = dados?.melhorVenda ?? null;

    const formatarValorPadrao = (valor: number, chave: string): string =>
        chave === 'faturamento' || chave === 'receita' || chave === 'valor'
            ? formatarMoeda(valor)
            : formatarNumero(valor);

    if (!carregando && (dados === null || abaGeralVazia(dados)))
    {
        return <AbaVazia erro={erro} descricao="Cadastre clientes e produtos e registre vendas para ver os gráficos desta página." />;
    }

    return (
        <>
            <TituloSecao>Destaques do período</TituloSecao>
            <TextoSecao>
                Os melhores resultados da sua operação. Use os botões para abrir a lista completa
                já filtrada no registro em destaque.
            </TextoSecao>

            <GridDestaques>
                <DestaqueCard
                    rotulo="Melhor cliente"
                    accent="green"
                    nome={melhorCliente?.clienteNome ?? null}
                    detalhe={melhorCliente
                        ? `Nota ${melhorCliente.score} de 5 · ${melhorCliente.totalCompras} compras · ${formatarMoeda(melhorCliente.valorTotal)}`
                        : undefined}
                    textoBotao="Ver cliente"
                    onIr={melhorCliente ? () => onVerCliente(melhorCliente.clienteNome) : undefined}
                    mensagemVazio="Nenhuma venda concluída ainda"
                />

                <DestaqueCard
                    rotulo="Produto mais vendido"
                    accent="blue"
                    nome={melhorProduto?.produtoNome ?? null}
                    detalhe={melhorProduto
                        ? `${formatarNumero(melhorProduto.unidadesVendidas)} unidades · ${formatarMoeda(melhorProduto.receita)}`
                        : undefined}
                    textoBotao="Ver produto"
                    onIr={melhorProduto ? () => onVerProduto(melhorProduto.produtoNome) : undefined}
                    mensagemVazio="Nenhum produto vendido ainda"
                />

                <DestaqueCard
                    rotulo="Melhor venda"
                    accent="coral"
                    nome={melhorVenda ? formatarMoeda(melhorVenda.valorTotal) : null}
                    detalhe={melhorVenda
                        ? `${melhorVenda.clienteNome ?? 'Sem cliente'} · ${melhorVenda.totalItens} itens`
                        : undefined}
                    textoBotao="Ver venda"
                    onIr={melhorVenda?.clienteNome ? () => onVerVenda(melhorVenda.clienteNome as string) : undefined}
                    mensagemVazio="Nenhuma venda concluída ainda"
                />
            </GridDestaques>

            <TituloSecao>Panorama do negócio</TituloSecao>
            <TextoSecao>
                Evolução das vendas, situação da carteira e composição do que você vende.
            </TextoSecao>

            <GridGraficos>
                <LarguraTotal>
                    <GraficoFaturamentoMensal dados={dadosMes} carregando={carregando} />
                </LarguraTotal>

                <ChartCard
                    titulo="Vendas por situação"
                    descricao="Quantas vendas estão concluídas, em andamento, pendentes ou canceladas."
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
                    titulo="Vendas por faixa de preço"
                    descricao="Mostra se o negócio gira com produtos mais baratos ou mais caros."
                    altura={280}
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

                <LarguraTotal>
                    <ChartCard
                        titulo="Produtos mais vendidos"
                        descricao="Unidades vendidas em vendas concluídas."
                        altura={300}
                        carregando={carregando}
                        vazio={!dadosProdutos.length}
                        mensagemVazio="Nenhum produto foi vendido ainda."
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={dadosProdutos}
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
                                    dataKey="unidades"
                                    name="Unidades"
                                    fill={CORES.green}
                                    radius={[0, 6, 6, 0]}
                                    maxBarSize={26}
                                >
                                    <LabelList
                                        dataKey="unidades"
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

            <TituloSecao>Ranking de clientes</TituloSecao>
            <TextoSecao>
                Nota de 1 a 5 calculada pelo modelo RFM + Avaliação, cruzando recência, frequência,
                valor gasto e satisfação. Critério em uso:{' '}
                <strong>{dados?.criterioNota === 'quintil' ? 'quintis da carteira' : 'faixas fixas'}</strong>.
            </TextoSecao>

            <GridGraficos>
                <ChartCard
                    titulo="Top 10 melhores clientes"
                    descricao="Maior nota final — quem mais sustenta o seu negócio."
                    altura={320}
                    carregando={carregando}
                    vazio={!dadosTopClientes.length}
                    mensagemVazio="Registre vendas concluídas para montar o ranking."
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={dadosTopClientes}
                            layout="vertical"
                            margin={{ top: 24, right: 52, left: 4, bottom: 4 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" stroke={CORES.line} horizontal={false} />
                            <XAxis
                                type="number"
                                domain={[0, 5]}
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
                                width={140}
                            />
                            <Tooltip
                                content={<TooltipGrafico formatarValor={formatarValorPadrao} />}
                                cursor={{ fill: 'rgba(18, 160, 106, 0.08)' }}
                            />
                            <Bar
                                dataKey="score"
                                name="Nota (1 a 5)"
                                fill={CORES.green}
                                radius={[0, 6, 6, 0]}
                                maxBarSize={24}
                            >
                                <LabelList
                                    dataKey="score"
                                    position="right"
                                    formatter={rotuloNota}
                                    style={ESTILO_ROTULO}
                                />
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard
                    titulo="Top 10 clientes menos prováveis"
                    descricao="Menor nota final — quem tem menos chance de comprar de novo."
                    altura={320}
                    carregando={carregando}
                    vazio={!dadosPioresClientes.length}
                    mensagemVazio="Cadastre clientes para ver esta análise."
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={dadosPioresClientes}
                            layout="vertical"
                            margin={{ top: 24, right: 52, left: 4, bottom: 4 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" stroke={CORES.line} horizontal={false} />
                            <XAxis
                                type="number"
                                domain={[0, 5]}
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
                                width={140}
                            />
                            <Tooltip
                                content={<TooltipGrafico formatarValor={formatarValorPadrao} />}
                                cursor={{ fill: 'rgba(244, 83, 106, 0.08)' }}
                            />
                            <Bar
                                dataKey="score"
                                name="Nota (1 a 5)"
                                fill={CORES.coralDark}
                                radius={[0, 6, 6, 0]}
                                maxBarSize={24}
                            >
                                <LabelList
                                    dataKey="score"
                                    position="right"
                                    formatter={rotuloNota}
                                    style={ESTILO_ROTULO}
                                />
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>
            </GridGraficos>
        </>
    );
};

export default AbaGeral;
