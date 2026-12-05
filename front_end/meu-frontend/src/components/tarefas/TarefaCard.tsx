import React from 'react';
import styled from 'styled-components';
import { StatusChip } from '../ui/StatusChip';
import { formatDateTimeBR } from '../../utils/masks';
import {
    rotuloStatus, rotuloStatusTarefa, type StatusAtribuicao, type StatusTarefa, type Tarefa,
} from '../../types/tarefa';

const TRES_DIAS_MS = 3 * 24 * 60 * 60 * 1000;

export const situacaoPrazo = (prazo: string | null, agora: number = Date.now()): 'vencido' | 'proximo' | 'normal' | 'sem-prazo' =>
{
    if (!prazo) return 'sem-prazo';
    const data = new Date(prazo);
    if (Number.isNaN(data.getTime())) return 'sem-prazo';
    const diferenca = data.getTime() - agora;
    if (diferenca < 0) return 'vencido';
    if (diferenca <= TRES_DIAS_MS) return 'proximo';
    return 'normal';
};

const toneDoStatusTarefa = (status: StatusTarefa) =>
{
    if (status === 'concluida') return 'success' as const;
    if (status === 'em andamento') return 'warning' as const;
    return 'neutral' as const;
};

const toneDoStatus = (status: StatusAtribuicao | null) =>
{
    if (status === 'concluido') return 'success' as const;
    if (status === 'aceito') return 'warning' as const;
    return 'neutral' as const;
};

const Card = styled.article<{ $alerta: boolean }>`
  border: 1px solid ${({ $alerta }) => ($alerta ? 'rgba(221,56,74,0.45)' : 'var(--pl-line)')};
  border-radius: 1rem;
  padding: 1rem 1.15rem;
  background: #fff;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  min-width: 0;
`;

const Topo = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  min-width: 0;
`;

const SelosStatus = styled.div`
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.4rem;
`;

const Nome = styled.h4`
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--pl-navy);
  font-family: 'Inter', sans-serif;
  min-width: 0;
  overflow-wrap: anywhere;
`;

const Descricao = styled.p`
  margin: 0;
  font-size: 0.85rem;
  color: var(--pl-muted);
  font-family: 'Inter', sans-serif;
  overflow-wrap: anywhere;
`;

const LinhaMeta = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.9rem;
  font-size: 0.78rem;
  color: var(--pl-muted);
  font-family: 'Inter', sans-serif;
`;

const Prazo = styled.span<{ $situacao: string }>`
  font-weight: 600;
  color: ${({ $situacao }) =>
    $situacao === 'vencido' ? '#B02A3C' :
    $situacao === 'proximo' ? '#B46A14' :
    'var(--pl-muted)'};
`;

const Acoes = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
`;

const SelectStatus = styled.select`
  height: 34px;
  padding: 0 0.6rem;
  border-radius: 0.55rem;
  border: 1px solid var(--pl-line);
  background: #f7f7fc;
  color: var(--pl-navy);
  font-size: 0.8rem;
  font-family: 'Inter', sans-serif;
  outline: none;
  cursor: pointer;
`;

const BotaoAcao = styled.button<{ $tone?: 'delete' }>`
  all: unset;
  cursor: pointer;
  height: 34px;
  padding: 0 0.7rem;
  display: inline-flex;
  align-items: center;
  border-radius: 0.55rem;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: 'Inter', sans-serif;
  color: ${({ $tone }) => ($tone === 'delete' ? '#B02A3C' : 'var(--pl-blue)')};
  background: ${({ $tone }) => ($tone === 'delete' ? 'rgba(221,56,74,0.08)' : '#eee9ff')};

  &:hover { opacity: 0.85; }
`;

export interface TarefaCardProps
{
    tarefa: Tarefa;
    onEditar: (tarefa: Tarefa) => void;
    onExcluir: (tarefa: Tarefa) => void;
    onMudarStatus: (tarefa: Tarefa, status: StatusAtribuicao) => void;
    agora: number;
}

export const TarefaCard: React.FC<TarefaCardProps> = ({ tarefa, onEditar, onExcluir, onMudarStatus, agora }) =>
{
    const situacao = situacaoPrazo(tarefa.prazo, agora);
    const statusGeral: StatusTarefa = tarefa.status ?? 'pendente';
    const alerta = situacao === 'vencido' && statusGeral !== 'concluida';

    return (
        <Card $alerta={alerta}>
            <Topo>
                <Nome>{tarefa.nome}</Nome>
                <SelosStatus>
                    <StatusChip label={rotuloStatusTarefa[statusGeral]} tone={toneDoStatusTarefa(statusGeral)} />
                    {tarefa.meuStatus && (
                        <StatusChip
                            label={`Você: ${rotuloStatus[tarefa.meuStatus]}`}
                            tone={toneDoStatus(tarefa.meuStatus)}
                        />
                    )}
                </SelosStatus>
            </Topo>

            {tarefa.descricao && <Descricao>{tarefa.descricao}</Descricao>}

            <LinhaMeta>
                <span>Equipe: {tarefa.equipeNome}</span>
                <span>Criada por {tarefa.criadoPorNome}</span>
                <span>{tarefa.totalConcluidos}/{tarefa.totalAtribuidos} concluído</span>
                <Prazo $situacao={situacao}>
                    {situacao === 'sem-prazo'
                        ? 'Sem prazo'
                        : `${situacao === 'vencido' ? 'Venceu em' : 'Prazo'} ${formatDateTimeBR(tarefa.prazo)}`}
                </Prazo>
            </LinhaMeta>

            <Acoes>
                {tarefa.meuStatus && (
                    <SelectStatus
                        aria-label={`Status da minha atribuição em ${tarefa.nome}`}
                        value={tarefa.meuStatus}
                        onChange={(e) => onMudarStatus(tarefa, e.target.value as StatusAtribuicao)}
                    >
                        <option value="pendente">Pendente</option>
                        <option value="aceito">Em andamento</option>
                        <option value="concluido">Concluída</option>
                    </SelectStatus>
                )}
                {tarefa.souCriadorEquipe && (
                    <>
                        <BotaoAcao type="button" onClick={() => onEditar(tarefa)}>Editar</BotaoAcao>
                        <BotaoAcao type="button" $tone="delete" onClick={() => onExcluir(tarefa)}>Excluir</BotaoAcao>
                    </>
                )}
            </Acoes>
        </Card>
    );
};

export default TarefaCard;
