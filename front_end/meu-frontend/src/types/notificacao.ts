export type TipoNotificacao = 'convite_equipe' | 'tarefa_atribuida' | 'lead_dia' | 'solicitacao_colaborador' | 'aviso_admin';

export interface Notificacao
{
    id: number;
    usuarioId: number;
    tipo: TipoNotificacao | string;
    assunto?: string | null;
    mensagem: string;
    link: string | null;
    referenciaId: number | null;
    lida: boolean;
    dataCriacao: string;
}
