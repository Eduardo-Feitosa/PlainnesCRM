import React from 'react';
import styled from 'styled-components';
import type { AlertaRelatorio, ContatoCliente, Relatorio } from '../../types/relatorio';

export const formatarMoeda = (valor: number): string =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0);

export const formatarData = (iso: string | null): string =>
{
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const Folha = styled.article`
  background: #fff;
  border: 1px solid var(--pl-line);
  border-radius: 0.75rem;
  padding: 3rem 3.25rem;
  box-shadow: 0 18px 45px -38px rgba(27, 26, 74, 0.55);
  font-family: 'Inter', sans-serif;
  color: var(--pl-navy);
  line-height: 1.75;

  @media (max-width: 767.98px) {
    padding: 1.75rem 1.25rem;
  }
`;

const Timbre = styled.header`
  border-bottom: 2px solid var(--pl-navy);
  padding-bottom: 1rem;
  margin-bottom: 2rem;
`;

const TituloDocumento = styled.h1`
  font-size: 1.6rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin: 0;
`;

const LinhaTimbre = styled.div`
  font-size: 0.85rem;
  color: var(--pl-muted);
  margin-top: 0.25rem;
`;

const Secao = styled.section`
  margin-bottom: 2rem;
`;

const TituloSecao = styled.h2`
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--pl-muted);
  margin: 0 0 0.75rem;
  padding-bottom: 0.35rem;
  border-bottom: 1px solid var(--pl-line);
`;

const Paragrafo = styled.p`
  margin: 0 0 0.5rem;
  font-size: 0.95rem;

  strong {
    font-weight: 700;
  }
`;

const Contato = styled.span`
  font-weight: 700;
  color: var(--pl-blue);
  white-space: nowrap;
`;

const ListaAlertas = styled.ol`
  margin: 0;
  padding-left: 1.25rem;

  li {
    margin-bottom: 0.85rem;
    font-size: 0.95rem;
  }
`;

const RotuloAlerta = styled.span`
  display: inline-block;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--pl-coral);
  margin-right: 0.4rem;
`;

const Lista = styled.ul`
  margin: 0;
  padding-left: 1.25rem;

  li {
    margin-bottom: 0.4rem;
    font-size: 0.95rem;
  }
`;

const Vazio = styled.p`
  margin: 0;
  font-size: 0.9rem;
  color: var(--pl-muted);
  font-style: italic;
`;

const Rodape = styled.footer`
  margin-top: 2.5rem;
  padding-top: 1rem;
  border-top: 1px solid var(--pl-line);
  font-size: 0.78rem;
  color: var(--pl-muted);
`;

const LinhaContato: React.FC<{ email: string | null; telefone: string | null }> = ({ email, telefone }) =>
{
    if (!email && !telefone) return null;
    return (
        <>
            {' '}Contato:{' '}
            {telefone && <Contato>{telefone}</Contato>}
            {telefone && email && ' · '}
            {email && <Contato>{email}</Contato>}
        </>
    );
};

const ItemAlerta: React.FC<{ alerta: AlertaRelatorio }> = ({ alerta }) => (
    <li>
        <RotuloAlerta>{alerta.titulo}</RotuloAlerta>
        {alerta.mensagem}
        <LinhaContato email={alerta.email} telefone={alerta.telefone} />
    </li>
);

const ItemContato: React.FC<{ contato: ContatoCliente }> = ({ contato }) => (
    <li>
        <strong>{contato.clienteNome}</strong>
        {' — '}
        {contato.totalCompras > 0
            ? `${contato.totalCompras} compra(s), ${formatarMoeda(contato.valorTotal)}, última em ${formatarData(contato.ultimaCompra)}`
            : 'nunca comprou'}
        <LinhaContato email={contato.email} telefone={contato.telefone} />
    </li>
);

interface DocumentoRelatorioProps
{
    relatorio: Relatorio;
}

export const DocumentoRelatorio: React.FC<DocumentoRelatorioProps> = ({ relatorio }) =>
{
    const { destaques, resumo } = relatorio;

    return (
        <Folha>
            <Timbre>
                <TituloDocumento>Relatório diário</TituloDocumento>
                <LinhaTimbre>
                    PlainnessCRM · {relatorio.usuario.nome} · gerado em {formatarData(relatorio.geradoEm)}
                </LinhaTimbre>
            </Timbre>

            <Secao>
                <TituloSecao>O que precisa da sua atenção</TituloSecao>
                {relatorio.alertas.length > 0 ? (
                    <ListaAlertas>
                        {relatorio.alertas.map((a, i) => (
                            <ItemAlerta key={`${a.tipo}-${a.clienteId ?? 'x'}-${i}`} alerta={a} />
                        ))}
                    </ListaAlertas>
                ) : (
                    <Vazio>Nada urgente hoje. Nenhum cliente esfriando, nenhuma venda parada e nenhum prazo vencendo.</Vazio>
                )}
            </Secao>

            <Secao>
                <TituloSecao>Destaques</TituloSecao>
                {destaques.melhorCliente ? (
                    <Paragrafo>
                        <strong>Melhor cliente:</strong> {destaques.melhorCliente.clienteNome}
                        {' — segmento '}{destaques.melhorCliente.segmento}
                        {', nota '}{destaques.melhorCliente.score.toFixed(2)}{' de 5'}
                        {', '}{destaques.melhorCliente.totalCompras}{' compra(s) somando '}
                        {formatarMoeda(destaques.melhorCliente.valorTotal)}.
                        <LinhaContato
                            email={destaques.melhorCliente.clienteEmail}
                            telefone={destaques.melhorCliente.clienteTelefone}
                        />
                    </Paragrafo>
                ) : (
                    <Paragrafo><strong>Melhor cliente:</strong> ainda não há vendas concluídas.</Paragrafo>
                )}

                <Paragrafo>
                    <strong>Produto mais comprado:</strong>{' '}
                    {destaques.produtoMaisComprado
                        ? `${destaques.produtoMaisComprado.produtoNome} — ${destaques.produtoMaisComprado.unidadesVendidas} unidade(s), ${formatarMoeda(destaques.produtoMaisComprado.receita)} de receita.`
                        : 'nenhum produto vendido até agora.'}
                </Paragrafo>

                <Paragrafo>
                    <strong>Melhor venda:</strong>{' '}
                    {destaques.melhorVenda
                        ? `${formatarMoeda(destaques.melhorVenda.valorTotal)} para ${destaques.melhorVenda.clienteNome ?? 'cliente removido'} em ${formatarData(destaques.melhorVenda.dataVenda)}.`
                        : 'nenhuma venda concluída até agora.'}
                </Paragrafo>
            </Secao>

            <Secao>
                <TituloSecao>Números do negócio</TituloSecao>
                <Paragrafo>
                    Carteira de <strong>{resumo.totalClientes}</strong> cliente(s), sendo{' '}
                    <strong>{resumo.clientesAtivos}</strong> ativo(s).{' '}
                    <strong>{resumo.vendasConcluidas}</strong> venda(s) concluída(s) somando{' '}
                    <strong>{formatarMoeda(resumo.faturamentoTotal)}</strong>, das quais{' '}
                    <strong>{formatarMoeda(resumo.faturamentoMes)}</strong> neste mês.
                    Ticket médio de <strong>{formatarMoeda(resumo.ticketMedio)}</strong>.
                </Paragrafo>
            </Secao>

            <Secao>
                <TituloSecao>Tarefas ativas ({relatorio.tarefasAbertas.length})</TituloSecao>
                {relatorio.tarefasAbertas.length > 0 ? (
                    <Lista>
                        {relatorio.tarefasAbertas.map((t) => (
                            <li key={t.id}>
                                <strong>{t.nome}</strong>
                                {' — equipe '}{t.equipeNome}
                                {', status '}{t.statusAtribuicao}
                                {t.prazo ? `, prazo em ${formatarData(t.prazo)}` : ', sem prazo'}
                                {t.diasParaPrazo !== null && t.diasParaPrazo < 0 && ' (vencida)'}
                                {t.diasParaPrazo === 0 && ' (vence hoje)'}
                            </li>
                        ))}
                    </Lista>
                ) : (
                    <Vazio>Nenhuma tarefa atribuída a você em aberto.</Vazio>
                )}
            </Secao>

            <Secao>
                <TituloSecao>Vendas em andamento ({relatorio.vendasEmAberto.length})</TituloSecao>
                {relatorio.vendasEmAberto.length > 0 ? (
                    <Lista>
                        {relatorio.vendasEmAberto.map((v) => (
                            <li key={v.id}>
                                <strong>{v.clienteNome}</strong>
                                {' — '}{formatarMoeda(v.valorTotal)}
                                {', '}{v.statusVenda}
                                {v.diasParado !== null && ` há ${v.diasParado} dia(s)`}
                                {v.canal ? `, via ${v.canal}` : ''}
                                <LinhaContato email={v.clienteEmail} telefone={v.clienteTelefone} />
                            </li>
                        ))}
                    </Lista>
                ) : (
                    <Vazio>Nenhuma venda em aberto.</Vazio>
                )}
            </Secao>

            <Secao>
                <TituloSecao>Clientes inativos ({relatorio.clientesInativos.length})</TituloSecao>
                {relatorio.clientesInativos.length > 0 ? (
                    <Lista>
                        {relatorio.clientesInativos.map((c) => <ItemContato key={c.clienteId} contato={c} />)}
                    </Lista>
                ) : (
                    <Vazio>Nenhum cliente marcado como inativo.</Vazio>
                )}
            </Secao>

            <Secao>
                <TituloSecao>Sem comprar há 30 dias ou mais ({relatorio.clientesSemComprar.length})</TituloSecao>
                {relatorio.clientesSemComprar.length > 0 ? (
                    <Lista>
                        {relatorio.clientesSemComprar.map((c) => <ItemContato key={c.clienteId} contato={c} />)}
                    </Lista>
                ) : (
                    <Vazio>Toda a carteira comprou nos últimos 30 dias.</Vazio>
                )}
            </Secao>

            <Rodape>
                Notas de cliente calculadas pelo modelo RFM + Avaliação, critério{' '}
                {relatorio.criterioNota === 'quintil' ? 'por quintil (carteira grande)' : 'por faixa fixa (carteira pequena)'}.
            </Rodape>
        </Folha>
    );
};

export default DocumentoRelatorio;
