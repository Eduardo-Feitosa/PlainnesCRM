import { API_URL } from '../config/api';
import type { ErroApi } from './vendas';
import type { PreferenciaRelatorio, PreviaEmail, Relatorio } from '../types/relatorio';

const token = () => localStorage.getItem('token');

const headers = (bodyJson = false): Record<string, string> =>
{
    const t = token();
    return {
        ...(bodyJson ? { 'Content-Type': 'application/json' } : {}),
        ...(t ? { Authorization: `Bearer ${t}` } : {}),
    };
};

export const buscarRelatorio = async (): Promise<Relatorio> =>
{
    const r = await fetch(`${API_URL}/relatorio`, { headers: headers() });
    if (r.status === 401) { const j: ErroApi = await r.json().catch(() => ({})); return Promise.reject(j); }
    if (!r.ok) { const j: ErroApi = await r.json().catch(() => ({ erro: 'Falha ao carregar o relatório.' })); return Promise.reject(j); }
    return r.json() as Promise<Relatorio>;
};

export const buscarPreferencia = async (): Promise<PreferenciaRelatorio> =>
{
    const r = await fetch(`${API_URL}/relatorio/preferencia`, { headers: headers() });
    if (r.status === 401) { const j: ErroApi = await r.json().catch(() => ({})); return Promise.reject(j); }
    if (!r.ok) { const j: ErroApi = await r.json().catch(() => ({ erro: 'Falha ao carregar suas preferências.' })); return Promise.reject(j); }
    return r.json() as Promise<PreferenciaRelatorio>;
};

export const salvarPreferencia = async (
    dados: Omit<PreferenciaRelatorio, 'ultimoEnvioEm'>
): Promise<{ mensagem: string; preferencia: PreferenciaRelatorio }> =>
{
    const r = await fetch(`${API_URL}/relatorio/preferencia`, {
        method: 'PUT',
        headers: headers(true),
        body: JSON.stringify({
            ativo: dados.ativo,
            frequencia: dados.frequencia,
            horaEnvio: dados.horaEnvio,
            diaSemana: dados.frequencia === 'semanal' ? dados.diaSemana : null,
            diaMes: dados.frequencia === 'mensal' ? dados.diaMes : null,
        }),
    });
    if (r.status === 401) { const j: ErroApi = await r.json().catch(() => ({})); return Promise.reject(j); }
    if (!r.ok) { const j: ErroApi = await r.json().catch(() => ({ erro: 'Falha ao salvar suas preferências.' })); return Promise.reject(j); }
    return r.json() as Promise<{ mensagem: string; preferencia: PreferenciaRelatorio }>;
};

export const buscarPreviaEmail = async (): Promise<PreviaEmail> =>
{
    const r = await fetch(`${API_URL}/relatorio/previa-email`, { headers: headers() });
    if (r.status === 401) { const j: ErroApi = await r.json().catch(() => ({})); return Promise.reject(j); }
    if (!r.ok) { const j: ErroApi = await r.json().catch(() => ({ erro: 'Falha ao gerar a prévia do e-mail.' })); return Promise.reject(j); }
    return r.json() as Promise<PreviaEmail>;
};
