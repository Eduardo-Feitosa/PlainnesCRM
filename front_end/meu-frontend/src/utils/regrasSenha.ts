export const SENHA_MIN = 15;
export const SENHA_MAX = 64;

export const MENSAGEM_REGRA_SENHA =
  'A senha deve ter de 15 a 64 caracteres e conter ao menos uma letra e um número.';

export const DICA_REGRA_SENHA = 'De 15 a 64 caracteres, com pelo menos 1 letra e 1 número.';

const TEM_LETRA = /\p{L}/u;
const TEM_NUMERO = /\d/;

export const senhaAtendeRegra = (senha: string): boolean =>
  senha.length >= SENHA_MIN &&
  senha.length <= SENHA_MAX &&
  TEM_LETRA.test(senha) &&
  TEM_NUMERO.test(senha);

export const validarSenhaNova = (senha: string, rotulo = 'Senha'): string | null => {
  if (!senha.trim()) return `${rotulo} é obrigatória`;
  if (!senhaAtendeRegra(senha)) return MENSAGEM_REGRA_SENHA;
  return null;
};
