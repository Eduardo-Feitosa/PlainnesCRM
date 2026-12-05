export type EstadoBloqueio = 'desbloqueado' | 'bloqueado';
export type FiltroStatus = 'todos' | 'ativo' | 'bloqueado';

export interface UsuarioAdmin {
  id: number;
  nome: string;
  nomeUser: string | null;
  email: string;
  telefone: string | null;
  funcao: string | null;
  codigo: number | null;
  role: 'user' | 'admin';
  estadoBloqueio: EstadoBloqueio;
  dataBloqueio: string | null;
  motivoBloqueio: string | null;
}

export interface DetalheUsuarioAdmin extends UsuarioAdmin {
  dataCadastro: string | null;
  equipe: string | null;
}

export interface BloqueioAdmin extends UsuarioAdmin {
  bloqueadoPorNome: string | null;
}

export interface ResumoAdmin {
  total: number;
  ativas: number;
  bloqueadas: number;
}

export interface RespostaUsuariosAdmin {
  usuarios: UsuarioAdmin[];
  resumo: ResumoAdmin;
}

export interface AcaoSessao {
  texto: string;
  cor: 'bloqueio' | 'desbloqueio' | 'notificacao';
  hora: string;
}

export interface EnvioSessao {
  para: string;
  assunto: string;
  mensagem: string;
  hora: string;
}
