import { API_URL } from '../config/api';
import type { ErroApi } from './vendas';
import type { FiltrosTarefa, StatusAtribuicao, Tarefa, TarefaDetalhe, TarefaFormValues } from '../types/tarefa';

const token = () => localStorage.getItem('token');
const headers = (bodyJson = true): Record<string, string> =>
{
    const t = token();
    return {
        ...(bodyJson ? { 'Content-Type': 'application/json' } : {}),
        ...(t ? { Authorization: `Bearer ${t}` } : {}),
    };
};

export interface RespostaTarefa
{
    mensagem?: string;
    tarefa: Tarefa;
}

const corpoDoEnvio = (dados: TarefaFormValues) => ({
    nome: dados.nome,
    descricao: dados.descricao || null,
    prazo: dados.prazo || null,
    ...(dados.equipeId ? { equipeId: dados.equipeId } : {}),
    atribuidos: dados.atribuidos,
});

export const listarTarefas = async (filtros: FiltrosTarefa = {}): Promise<Tarefa[]> =>
{
    const qs = new URLSearchParams();
    if (filtros.equipeId) qs.set('equipeId', String(filtros.equipeId));
    if (filtros.status) qs.set('status', filtros.status);
    if (filtros.termo) qs.set('termo', filtros.termo);
    if (filtros.apenasMinhas) qs.set('apenasMinhas', 'true');

    const sufixo = qs.toString() ? `?${qs.toString()}` : '';
    const r = await fetch(`${API_URL}/tarefas${sufixo}`, { headers: headers(false) });
    if (r.status === 401) { const j: ErroApi = await r.json().catch(() => ({})); return Promise.reject(j); }
    if (!r.ok) { const j: ErroApi = await r.json().catch(() => ({ erro: 'Falha ao listar tarefas.' })); return Promise.reject(j); }
    return r.json() as Promise<Tarefa[]>;
};

export const buscarTarefaPorId = async (id: number): Promise<TarefaDetalhe> =>
{
    const r = await fetch(`${API_URL}/tarefas/${id}`, { headers: headers(false) });
    if (r.status === 401) { const j: ErroApi = await r.json().catch(() => ({})); return Promise.reject(j); }
    if (r.status === 404) return Promise.reject({ erro: 'Tarefa não encontrada.' });
    if (!r.ok) { const j: ErroApi = await r.json().catch(() => ({ erro: 'Falha ao buscar a tarefa.' })); return Promise.reject(j); }
    return r.json() as Promise<TarefaDetalhe>;
};

export const criarTarefa = async (dados: TarefaFormValues): Promise<RespostaTarefa> =>
{
    const r = await fetch(`${API_URL}/tarefas`, { method: 'POST', headers: headers(), body: JSON.stringify(corpoDoEnvio(dados)) });
    if (r.status === 401) { const j: ErroApi = await r.json().catch(() => ({})); return Promise.reject(j); }
    if (!r.ok) { const j: ErroApi = await r.json().catch(() => ({ erro: 'Falha ao criar a tarefa.' })); return Promise.reject(j); }
    return r.json() as Promise<RespostaTarefa>;
};

export const atualizarTarefa = async (id: number, dados: TarefaFormValues): Promise<RespostaTarefa> =>
{
    const r = await fetch(`${API_URL}/tarefas/${id}`, { method: 'PUT', headers: headers(), body: JSON.stringify(corpoDoEnvio(dados)) });
    if (r.status === 401) { const j: ErroApi = await r.json().catch(() => ({})); return Promise.reject(j); }
    if (r.status === 404) return Promise.reject({ erro: 'Tarefa não encontrada.' });
    if (!r.ok) { const j: ErroApi = await r.json().catch(() => ({ erro: 'Falha ao atualizar a tarefa.' })); return Promise.reject(j); }
    return r.json() as Promise<RespostaTarefa>;
};

export const deletarTarefa = async (id: number): Promise<{ mensagem?: string }> =>
{
    const r = await fetch(`${API_URL}/tarefas/${id}`, { method: 'DELETE', headers: headers(false) });
    if (r.status === 401) { const j: ErroApi = await r.json().catch(() => ({})); return Promise.reject(j); }
    if (r.status === 404) return Promise.reject({ erro: 'Tarefa não encontrada.' });
    if (!r.ok) { const j: ErroApi = await r.json().catch(() => ({ erro: 'Falha ao excluir a tarefa.' })); return Promise.reject(j); }
    return r.json() as Promise<{ mensagem?: string }>;
};

export const atualizarStatusTarefa = async (id: number, status: StatusAtribuicao): Promise<{ mensagem?: string; status: StatusAtribuicao }> =>
{
    const r = await fetch(`${API_URL}/tarefas/${id}/status`, { method: 'PUT', headers: headers(), body: JSON.stringify({ status }) });
    if (r.status === 401) { const j: ErroApi = await r.json().catch(() => ({})); return Promise.reject(j); }
    if (!r.ok) { const j: ErroApi = await r.json().catch(() => ({ erro: 'Falha ao atualizar o status.' })); return Promise.reject(j); }
    return r.json() as Promise<{ mensagem?: string; status: StatusAtribuicao }>;
};
