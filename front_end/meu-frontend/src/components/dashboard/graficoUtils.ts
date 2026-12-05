export const CORES = {
    navy: '#1b1a4a',
    navySoft: '#4b4a73',
    muted: '#7a799b',
    blue: '#3b2ee8',
    blueDark: '#2a1fc4',
    blueSoft: '#eeebfd',
    coral: '#ff9aa6',
    coralDark: '#f4536a',
    green: '#12a06a',
    line: '#e6e4f5',
    amber: '#e8a13b',
} as const;

export const PALETA_SERIES = [
    CORES.blue,
    CORES.green,
    CORES.coralDark,
    CORES.amber,
    CORES.navySoft,
    CORES.coral,
    CORES.blueDark,
    CORES.muted,
];

export const COR_POR_STATUS: Record<string, string> = {
    'Concluída': CORES.green,
    'Em Andamento': CORES.blue,
    'Pendente': CORES.amber,
    'Cancelada': CORES.coralDark,
};

export const corDoStatus = (status: string): string =>
    COR_POR_STATUS[status] ?? CORES.muted;

export const COR_POR_SEGMENTO: Record<string, string> = {
    'Campeão': CORES.green,
    'Fiel': CORES.blue,
    'Promissor': CORES.amber,
    'Em risco': CORES.coralDark,
    'Hibernando': CORES.muted,
    'Atenção': CORES.navySoft,
    'Sem compras': CORES.line,
};

export const corDoSegmento = (segmento: string): string =>
    COR_POR_SEGMENTO[segmento] ?? CORES.muted;

export const formatarMoeda = (valor: number): string =>
{
    const n = Number.isFinite(valor) ? valor : 0;
    try
    {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);
    }
    catch
    {
        return `R$ ${n.toFixed(2)}`;
    }
};

export const formatarNumero = (valor: number): string =>
{
    const n = Number.isFinite(valor) ? valor : 0;
    try { return new Intl.NumberFormat('pt-BR').format(n); }
    catch { return String(Math.round(n)); }
};

export const formatarMoedaCurta = (valor: number): string =>
{
    const n = Number.isFinite(valor) ? valor : 0;
    if (Math.abs(n) >= 1_000_000) return `R$ ${(n / 1_000_000).toFixed(1).replace('.', ',')} mi`;
    if (Math.abs(n) >= 1_000)     return `R$ ${(n / 1_000).toFixed(1).replace('.', ',')} mil`;
    return formatarMoeda(n);
};

const MESES_ABREVIADOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export const formatarCompetencia = (competencia: string): string =>
{
    if (typeof competencia !== 'string' || !competencia.includes('-')) return competencia ?? '';
    const [ano, mes] = competencia.split('-');
    const indice = Number(mes) - 1;
    if (indice < 0 || indice > 11) return competencia;
    return `${MESES_ABREVIADOS[indice]}/${ano.slice(2)}`;
};

export const formatarData = (valor: string | null): string =>
{
    if (!valor) return '—';
    const d = new Date(valor);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('pt-BR');
};

export const encurtar = (texto: string, limite = 18): string =>
{
    const t = String(texto ?? '');
    return t.length > limite ? `${t.slice(0, limite - 1)}…` : t;
};

export const ESTILO_ROTULO = {
    fill: CORES.navy,
    fontSize: 11,
    fontWeight: 700,
} as const;

export const rotuloNumero = (valor: unknown): string =>
{
    const n = Number(valor);
    if (!Number.isFinite(n) || n === 0) return '';
    return formatarNumero(n);
};

export const rotuloMoeda = (valor: unknown): string =>
{
    const n = Number(valor);
    if (!Number.isFinite(n) || n === 0) return '';
    return formatarMoedaCurta(n);
};

export const rotuloNota = (valor: unknown): string =>
{
    const n = Number(valor);
    if (!Number.isFinite(n)) return '';
    return n.toFixed(1);
};
