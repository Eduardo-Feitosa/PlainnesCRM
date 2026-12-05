import { API_URL } from '../config/api';
import type { ErroApi } from './vendas';
import type {
  RespostaUsuariosAdmin,
  DetalheUsuarioAdmin,
  BloqueioAdmin,
  FiltroStatus,
} from '../types/admin';

const token = () => localStorage.getItem('token');
const headers = (bodyJson = true): Record<string, string> =>
{
    const t = token();
    return {
        ...(bodyJson ? { 'Content-Type': 'application/json' } : {}),
        ...(t ? { Authorization: `Bearer ${t}` } : {}),
    };
};

const tratar = async <T>(r: Response, fallback: string): Promise<T> =>
{
    if (!r.ok)
    {
        const j: ErroApi = await r.json().catch(() => ({ erro: fallback }));
        return Promise.reject(j);
    }
    return r.json() as Promise<T>;
};

export const listarUsuariosAdmin = async (
    busca: string,
    status: FiltroStatus,
): Promise<RespostaUsuariosAdmin> =>
{
    const parametros = new URLSearchParams();
    if (busca.trim()) parametros.set('busca', busca.trim());
    if (status !== 'todos') parametros.set('status', status);

    const sufixo = parametros.toString() ? `?${parametros.toString()}` : '';
    const r = await fetch(`${API_URL}/admin/usuarios${sufixo}`, { headers: headers(false) });
    return tratar<RespostaUsuariosAdmin>(r, 'Falha ao listar usuários.');
};

export const detalharUsuarioAdmin = async (id: number): Promise<DetalheUsuarioAdmin> =>
{
    const r = await fetch(`${API_URL}/admin/usuarios/${id}`, { headers: headers(false) });
    return tratar<DetalheUsuarioAdmin>(r, 'Falha ao carregar o usuário.');
};

export const listarBloqueiosAdmin = async (): Promise<BloqueioAdmin[]> =>
{
    const r = await fetch(`${API_URL}/admin/bloqueios`, { headers: headers(false) });
    return tratar<BloqueioAdmin[]>(r, 'Falha ao listar bloqueios.');
};

export const bloquearUsuarioAdmin = async (id: number, motivo: string): Promise<void> =>
{
    const r = await fetch(`${API_URL}/admin/usuarios/${id}/bloquear`, {
        method: 'PATCH',
        headers: headers(),
        body: JSON.stringify({ motivo }),
    });
    await tratar<{ mensagem: string }>(r, 'Falha ao bloquear a conta.');
};

export const desbloquearUsuarioAdmin = async (id: number): Promise<void> =>
{
    const r = await fetch(`${API_URL}/admin/usuarios/${id}/desbloquear`, {
        method: 'PATCH',
        headers: headers(false),
    });
    await tratar<{ mensagem: string }>(r, 'Falha ao desbloquear a conta.');
};

export const notificarUsuariosAdmin = async (
    usuarioIds: number[],
    assunto: string,
    mensagem: string,
): Promise<number> =>
{
    const r = await fetch(`${API_URL}/admin/notificacoes`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ usuarioIds, assunto, mensagem }),
    });
    const corpo = await tratar<{ enviadas: number }>(r, 'Falha ao enviar a notificação.');
    return corpo.enviadas;
};
