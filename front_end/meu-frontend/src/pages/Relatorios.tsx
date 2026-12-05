import React, { useCallback, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import DocumentoRelatorio from '../components/relatorio/DocumentoRelatorio';
import EmptyState from '../components/ui/EmptyState';
import CabecalhoNotificacoes from '../components/relatorio/CabecalhoNotificacoes';
import PreviaEmailModal from '../components/relatorio/PreviaEmailModal';
import { useDataRefresh } from '../contexts/DataRefreshContext';
import { buscarRelatorio } from '../services/relatorio';
import BotaoExportarPDF from '../components/relatorio/BotaoExportarPDF';
import type { Relatorio } from '../types/relatorio';

const INTERVALO_ATUALIZACAO_MS = 60_000;

const Eyebrow = styled.div`
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--pl-muted);
  margin-bottom: 0.4rem;
  font-family: 'Inter', sans-serif;
`;

const PageTitle = styled.h1`
  font-size: 1.75rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--pl-navy);
  margin: 0 0 0.25rem;
  font-family: 'Inter', sans-serif;
`;

const PageSubtitle = styled.p`
  color: var(--pl-muted);
  font-size: 0.95rem;
  margin: 0 0 1.5rem;
  font-family: 'Inter', sans-serif;
`;

const BarraAcoes = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
`;

const Atualizado = styled.span`
  font-size: 0.8rem;
  color: var(--pl-muted);
  font-family: 'Inter', sans-serif;
  margin-left: auto;
`;

const BotaoSecundario = styled.button`
  border: 1px solid var(--pl-line);
  background: #fff;
  color: var(--pl-navy);
  border-radius: 0.7rem;
  padding: 0.55rem 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  font-family: 'Inter', sans-serif;
  cursor: pointer;
  transition: background-color 0.15s ease;

  &:hover:not(:disabled) {
    background-color: var(--pl-blue-soft);
  }

  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
`;

const LinkPDF = styled.span`
  a, button {
    display: inline-block;
    border: none;
    cursor: pointer;
    background: var(--pl-navy);
    color: #fff;
    border-radius: 0.7rem;
    padding: 0.55rem 1rem;
    font-size: 0.875rem;
    font-weight: 600;
    font-family: 'Inter', sans-serif;
    text-decoration: none;
  }
`;

const CardErro = styled.div`
  background: #fff;
  border: 1px solid var(--pl-line);
  border-radius: 1rem;
  padding: 1.25rem 1.5rem;
  color: #b3261e;
  font-size: 0.9rem;
  font-family: 'Inter', sans-serif;
`;

const CardVazio = styled.div`
  background: #fff;
  border: 1px solid var(--pl-line);
  border-radius: 1rem;
`;

const Relatorios: React.FC = () =>
{
    const [relatorio, setRelatorio] = useState<Relatorio | null>(null);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');
    const [previaAberta, setPreviaAberta] = useState(false);
    const { versoes } = useDataRefresh();

    const requisicaoAtual = useRef(0);

    const carregar = useCallback(async (mostrarSpinner: boolean) =>
    {
        const minhaVez = ++requisicaoAtual.current;
        if (mostrarSpinner) setCarregando(true);

        try
        {
            const dados = await buscarRelatorio();
            if (minhaVez !== requisicaoAtual.current) return;
            setRelatorio(dados);
            setErro('');
        }
        catch (e)
        {
            if (minhaVez !== requisicaoAtual.current) return;
            const mensagem = (e as { erro?: string })?.erro || 'Não foi possível carregar o relatório.';
            setErro(mensagem);
        }
        finally
        {
            if (minhaVez === requisicaoAtual.current) setCarregando(false);
        }
    }, []);

    useEffect(() =>
    {
        void carregar(true);
    }, [carregar, versoes.relatorio]);

    useEffect(() =>
    {
        const timer = setInterval(() => { void carregar(false); }, INTERVALO_ATUALIZACAO_MS);
        return () => clearInterval(timer);
    }, [carregar]);

    useEffect(() =>
    {
        const aoVoltar = () =>
        {
            if (document.visibilityState === 'visible') void carregar(false);
        };
        document.addEventListener('visibilitychange', aoVoltar);
        window.addEventListener('focus', aoVoltar);
        return () =>
        {
            document.removeEventListener('visibilitychange', aoVoltar);
            window.removeEventListener('focus', aoVoltar);
        };
    }, [carregar]);

    const horaAtualizacao = relatorio
        ? new Date(relatorio.geradoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        : null;

    return (
        <>
            <Eyebrow>Análises</Eyebrow>
            <PageTitle>Relatórios</PageTitle>
            <PageSubtitle>
                O retrato do seu negócio agora, com quem você precisa contatar hoje.
            </PageSubtitle>

            <CabecalhoNotificacoes />

            <BarraAcoes>
                <BotaoSecundario type="button" onClick={() => void carregar(true)} disabled={carregando}>
                    {carregando ? 'Atualizando…' : 'Atualizar'}
                </BotaoSecundario>
                {relatorio && (
                    <LinkPDF>
                        <BotaoExportarPDF relatorio={relatorio} />
                    </LinkPDF>
                )}
                <BotaoSecundario type="button" onClick={() => setPreviaAberta(true)}>
                    Ver prévia do e-mail
                </BotaoSecundario>
                {horaAtualizacao && <Atualizado>Atualizado às {horaAtualizacao}</Atualizado>}
            </BarraAcoes>

            {erro && !relatorio && <CardErro>{erro}</CardErro>}

            {!erro && !relatorio && carregando && (
                <CardVazio>
                    <EmptyState title="Montando seu relatório…" description="Buscando clientes, vendas e tarefas." />
                </CardVazio>
            )}

            {relatorio && <DocumentoRelatorio relatorio={relatorio} />}

            <PreviaEmailModal aberto={previaAberta} onFechar={() => setPreviaAberta(false)} />
        </>
    );
};

export default Relatorios;
