import React, { useCallback, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { PageHeader } from '../components/ui/PageHeader';
import { ConfigCard } from '../components/layout/ConfigCard';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ToastMessage, type ToastVariant } from '../components/feedback/ToastMessage';
import { TarefaForm } from '../components/tarefas/TarefaForm';
import { TarefaCard } from '../components/tarefas/TarefaCard';
import { useAgora } from '../utils/useAgora';
import { listarEquipes } from '../services/equipes';
import {
    listarTarefas, buscarTarefaPorId, criarTarefa, atualizarTarefa, deletarTarefa, atualizarStatusTarefa,
} from '../services/tarefas';
import type { Equipe } from '../types/equipe';
import type { StatusAtribuicao, StatusTarefa, Tarefa, TarefaDetalhe, TarefaFormValues } from '../types/tarefa';

const PrimaryButton = styled.button`
  min-width: 170px;
  height: 44px;
  padding: 0 1.1rem;
  background-color: var(--pl-blue);
  color: #fff;
  border: 1px solid var(--pl-blue);
  border-radius: 0.75rem;
  font-size: 0.92rem;
  font-weight: 600;
  cursor: pointer;
  font-family: 'Inter', sans-serif;

  &:hover { background-color: var(--pl-blue-dark); border-color: var(--pl-blue-dark); }
`;

const FormCard = styled(ConfigCard)`
  margin-bottom: 1.5rem;
`;

const Abas = styled.div`
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
`;

const Aba = styled.button<{ $ativa: boolean }>`
  all: unset;
  cursor: pointer;
  padding: 0.45rem 0.9rem;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 600;
  font-family: 'Inter', sans-serif;
  border: 1px solid ${({ $ativa }) => ($ativa ? 'var(--pl-blue)' : 'var(--pl-line)')};
  background: ${({ $ativa }) => ($ativa ? '#eee9ff' : '#fff')};
  color: ${({ $ativa }) => ($ativa ? 'var(--pl-blue)' : 'var(--pl-navy)')};
`;

const Filtros = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-bottom: 1rem;

  & select, & input {
    height: 40px;
    padding: 0 0.85rem;
    border-radius: 0.7rem;
    border: 1px solid var(--pl-line);
    background: #f7f7fc;
    color: var(--pl-navy);
    font-size: 0.85rem;
    font-family: 'Inter', sans-serif;
    outline: none;
    min-width: 0;
  }

  & input { flex: 1 1 220px; }
`;

const Lista = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  min-width: 0;
`;

const CountBadge = styled.span`
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 14px;
  border-radius: 999px;
  background: #eee9ff;
  color: var(--pl-blue);
  font-size: 0.9rem;
  font-weight: 600;
  font-family: 'Inter', sans-serif;
  white-space: nowrap;
`;

const HeaderRight = styled.div`
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
  min-width: 0;
`;

const mensagemErroApi = (data: any, fallback: string): string =>
{
    if (!data) return fallback;
    if (typeof data === 'string') return data;
    if (typeof data.erro === 'string') return data.erro;
    if (typeof data.mensagem === 'string') return data.mensagem;
    return fallback;
};

const Tarefas: React.FC = () =>
{
    const agora = useAgora(60000);

    const [tarefas, setTarefas] = useState<Tarefa[]>([]);
    const [equipes, setEquipes] = useState<Equipe[]>([]);
    const [carregando, setCarregando] = useState(true);

    const [mostrarForm, setMostrarForm] = useState(false);
    const [editando, setEditando] = useState<TarefaDetalhe | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const [apenasMinhas, setApenasMinhas] = useState(false);
    const [filtroEquipe, setFiltroEquipe] = useState('');
    const [filtroStatus, setFiltroStatus] = useState('');
    const [termo, setTermo] = useState('');
    const [termoDebounced, setTermoDebounced] = useState('');

    const [paraExcluir, setParaExcluir] = useState<Tarefa | null>(null);
    const [excluindo, setExcluindo] = useState(false);

    const [toast, setToast] = useState<{ variant: ToastVariant; message: string; visible: boolean }>({
        variant: 'success', message: '', visible: false,
    });
    const exibirToast = useCallback((variant: ToastVariant, message: string) =>
    {
        setToast({ variant, message, visible: true });
    }, []);

    const carregarEquipes = useCallback(async () =>
    {
        try { setEquipes(await listarEquipes()); }
        catch { setEquipes([]); }
    }, []);

    useEffect(() =>
    {
        const timer = setTimeout(() => setTermoDebounced(termo), 300);
        return () => clearTimeout(timer);
    }, [termo]);

    const requisicaoRef = useRef(0);

    const carregarTarefas = useCallback(async () =>
    {
        const idRequisicao = ++requisicaoRef.current;
        setCarregando(true);
        try
        {
            const lista = await listarTarefas({
                equipeId: filtroEquipe ? Number(filtroEquipe) : null,
                status: (filtroStatus || null) as StatusTarefa | null,
                termo: termoDebounced.trim() || null,
                apenasMinhas,
            });
            if (requisicaoRef.current !== idRequisicao) return;
            setTarefas(lista);
        }
        catch (err: any)
        {
            if (requisicaoRef.current !== idRequisicao) return;
            exibirToast('error', mensagemErroApi(err, 'Erro ao carregar tarefas.'));
            setTarefas([]);
        }
        finally
        {
            if (requisicaoRef.current === idRequisicao) setCarregando(false);
        }
    }, [filtroEquipe, filtroStatus, termoDebounced, apenasMinhas, exibirToast]);

    useEffect(() => { carregarEquipes(); }, [carregarEquipes]);
    useEffect(() => { carregarTarefas(); }, [carregarTarefas]);

    const alternarForm = () =>
    {
        setMostrarForm((antes) => !antes);
        setEditando(null);
    };

    const abrirEdicao = async (tarefa: Tarefa) =>
    {
        try
        {
            const detalhe = await buscarTarefaPorId(tarefa.id);
            setEditando(detalhe);
            setMostrarForm(true);
        }
        catch (err: any)
        {
            exibirToast('error', mensagemErroApi(err, 'Erro ao abrir a tarefa.'));
        }
    };

    const handleSubmit = async (values: TarefaFormValues) =>
    {
        setSubmitting(true);
        try
        {
            if (editando)
            {
                await atualizarTarefa(editando.id, values);
                exibirToast('success', 'Tarefa atualizada com sucesso!');
            }
            else
            {
                await criarTarefa(values);
                exibirToast('success', 'Tarefa criada com sucesso!');
            }
            setMostrarForm(false);
            setEditando(null);
            await carregarTarefas();
        }
        catch (err: any)
        {
            exibirToast('error', mensagemErroApi(err, 'Erro ao salvar a tarefa.'));
        }
        finally
        {
            setSubmitting(false);
        }
    };

    const confirmarExclusao = async () =>
    {
        if (!paraExcluir) return;
        setExcluindo(true);
        try
        {
            await deletarTarefa(paraExcluir.id);
            exibirToast('success', 'Tarefa excluída com sucesso!');
            setParaExcluir(null);
            await carregarTarefas();
        }
        catch (err: any)
        {
            exibirToast('error', mensagemErroApi(err, 'Erro ao excluir a tarefa.'));
        }
        finally
        {
            setExcluindo(false);
        }
    };

    const mudarStatus = async (tarefa: Tarefa, status: StatusAtribuicao) =>
    {
        try
        {
            await atualizarStatusTarefa(tarefa.id, status);
            await carregarTarefas();
        }
        catch (err: any)
        {
            exibirToast('error', mensagemErroApi(err, 'Erro ao atualizar o status.'));
        }
    };

    const souCriadorDeAlgumaEquipe = equipes.some((e) => e.souCriador);

    return (
        <>
            <PageHeader
                eyebrow="Operação"
                title="Tarefas"
                subtitle="Crie tarefas nas suas equipes e acompanhe quem está responsável por cada uma."
                actions={
                    souCriadorDeAlgumaEquipe
                        ? <PrimaryButton onClick={alternarForm}>{mostrarForm ? 'Fechar formulário' : 'Nova tarefa'}</PrimaryButton>
                        : undefined
                }
            />

            {mostrarForm && (
                <FormCard title={editando ? `Editar tarefa — ${editando.nome}` : 'Criar nova tarefa'}>
                    <TarefaForm
                        equipes={equipes}
                        initialValue={editando}
                        onSubmit={handleSubmit}
                        onCancel={alternarForm}
                        submitting={submitting}
                    />
                </FormCard>
            )}

            <ConfigCard
                title="Tarefas"
                headerRight={
                    <HeaderRight>
                        <CountBadge>Total: {tarefas.length}</CountBadge>
                        {carregando ? <span style={{ color: 'var(--pl-muted)', fontSize: '0.85rem' }}>carregando...</span> : null}
                    </HeaderRight>
                }
            >
                <Abas>
                    <Aba type="button" $ativa={!apenasMinhas} onClick={() => setApenasMinhas(false)}>Todas</Aba>
                    <Aba type="button" $ativa={apenasMinhas} onClick={() => setApenasMinhas(true)}>Minhas tarefas</Aba>
                </Abas>

                <Filtros>
                    <select value={filtroEquipe} onChange={(e) => setFiltroEquipe(e.target.value)} aria-label="Filtrar por equipe">
                        <option value="">Todas as equipes</option>
                        {equipes.map((e) => <option key={e.id} value={String(e.id)}>{e.nome}</option>)}
                    </select>
                    <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} aria-label="Filtrar por status">
                        <option value="">Todos os status</option>
                        <option value="pendente">Pendente</option>
                        <option value="em andamento">Em andamento</option>
                        <option value="concluida">Concluída</option>
                    </select>
                    <input
                        type="search"
                        placeholder="Buscar pelo nome da tarefa..."
                        value={termo}
                        onChange={(e) => setTermo(e.target.value)}
                    />
                </Filtros>

                {tarefas.length === 0 ? (
                    <EmptyState
                        title={carregando ? 'Carregando tarefas...' : 'Nenhuma tarefa encontrada'}
                        description={carregando
                            ? 'Aguarde enquanto sincronizamos os dados.'
                            : souCriadorDeAlgumaEquipe
                                ? 'Crie uma tarefa ou ajuste os filtros acima.'
                                : 'Você verá aqui as tarefas das equipes das quais participa.'}
                    />
                ) : (
                    <Lista>
                        {tarefas.map((tarefa) => (
                            <TarefaCard
                                key={tarefa.id}
                                tarefa={tarefa}
                                onEditar={abrirEdicao}
                                onExcluir={setParaExcluir}
                                onMudarStatus={mudarStatus}
                                agora={agora}
                            />
                        ))}
                    </Lista>
                )}
            </ConfigCard>

            <ConfirmDialog
                show={Boolean(paraExcluir)}
                title={excluindo ? 'Excluindo...' : 'Excluir tarefa'}
                message={paraExcluir
                    ? `Tem certeza que deseja excluir a tarefa "${paraExcluir.nome}"? As atribuições dela também serão removidas.`
                    : ''}
                confirmLabel={excluindo ? 'Excluindo...' : 'Excluir'}
                cancelLabel="Cancelar"
                onCancel={() => { if (!excluindo) setParaExcluir(null); }}
                onConfirm={confirmarExclusao}
            />

            <ToastMessage
                variant={toast.variant}
                message={toast.message}
                visible={toast.visible}
                onClose={() => setToast((t) => ({ ...t, visible: false }))}
            />
        </>
    );
};

export default Tarefas;
