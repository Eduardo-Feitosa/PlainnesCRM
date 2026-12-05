export type StatusAtribuicao = 'pendente' | 'aceito' | 'concluido';

export type StatusTarefa = 'pendente' | 'em andamento' | 'concluida';

export interface AtribuidoTarefa
{
    usuarioId: number;
    nome: string;
    nomeUser: string | null;
    funcao: string | null;
    statusAtribuicao: StatusAtribuicao;
    dataAtribuicao: string;
}

export interface Tarefa
{
    id: number;
    nome: string;
    descricao: string | null;
    prazo: string | null;
    status: StatusTarefa;
    equipeId: number;
    equipeNome: string;
    criadoPor: number;
    criadoPorNome: string;
    souCriadorEquipe: boolean;
    totalAtribuidos: number;
    totalConcluidos: number;
    meuStatus: StatusAtribuicao | null;
}

export interface TarefaDetalhe extends Tarefa
{
    atribuidos: AtribuidoTarefa[];
}

export interface TarefaFormValues
{
    nome: string;
    descricao: string | null;
    prazo: string | null;
    equipeId: number | null;
    atribuidos: number[];
}

export interface FiltrosTarefa
{
    equipeId?: number | null;
    status?: StatusTarefa | null;
    termo?: string | null;
    apenasMinhas?: boolean;
}

export const rotuloStatus: Record<StatusAtribuicao, string> = {
    pendente: 'Pendente',
    aceito: 'Em andamento',
    concluido: 'Concluída',
};

export const rotuloStatusTarefa: Record<StatusTarefa, string> = {
    pendente: 'Pendente',
    'em andamento': 'Em andamento',
    concluida: 'Concluída',
};
