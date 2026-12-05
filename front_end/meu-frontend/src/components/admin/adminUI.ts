import styled, { css } from 'styled-components';

export const CORES_ESTADO = {
    erro: '#B02A3C',
    erroForte: '#DD384A',
    erroFundo: 'rgba(221, 56, 74, 0.10)',
    ok: '#168050',
    okForte: '#1A995E',
    okFundo: 'rgba(26, 153, 94, 0.10)',
    aviso: '#B46A14',
    avisoForte: '#F29534',
    avisoFundo: 'rgba(242, 149, 52, 0.14)',
} as const;

export const AreaAdmin = styled.div`
  display: flex;
  min-height: 100vh;
  background-color: var(--pl-canvas);
  color: var(--pl-navy);
  font-family: 'Inter', sans-serif;
`;

export const Conteudo = styled.main`
  flex: 1;
  min-width: 0;
  padding: 1.75rem 2rem 3rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
`;

export const Cartao = styled.section`
  background-color: #fff;
  border-radius: 1rem;
  padding: 1.6rem;
  box-shadow: 0 8px 26px rgba(27, 26, 74, 0.06);
`;

const baseBotao = css`
  height: 2.75rem;
  padding: 0 1.25rem;
  border-radius: 0.7rem;
  font-size: 0.875rem;
  font-weight: 600;
  font-family: 'Inter', sans-serif;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
`;

export const BotaoPrimario = styled.button`
  ${baseBotao}
  border: none;
  background-color: var(--pl-blue);
  color: #fff;
  &:hover:not(:disabled):not([aria-disabled='true']) { background-color: var(--pl-blue-dark); }
  &:disabled,
  &[aria-disabled='true'] { background-color: var(--pl-muted); cursor: not-allowed; }
`;

export const BotaoSecundario = styled.button`
  ${baseBotao}
  border: 1px solid var(--pl-line);
  background-color: #fff;
  color: var(--pl-navy);
  &:hover:not(:disabled) { background-color: var(--pl-canvas); }
`;

export const Pill = styled.span<{ $tom?: 'roxo' | 'erro' }>`
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border-radius: 999px;
  padding: 0.4rem 1rem;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: 'Inter', sans-serif;
  background-color: ${({ $tom }) => ($tom === 'erro' ? CORES_ESTADO.erroFundo : 'var(--pl-blue-soft)')};
  color: ${({ $tom }) => ($tom === 'erro' ? CORES_ESTADO.erro : 'var(--pl-blue)')};
`;

export const Overlay = styled.div`
  position: fixed;
  inset: 0;
  background-color: rgba(27, 26, 74, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  z-index: 1050;
`;

export const Modal = styled.div<{ $largura?: string }>`
  width: 100%;
  max-width: ${({ $largura }) => $largura || '30rem'};
  background-color: #fff;
  border-radius: 1rem;
  padding: 1.9rem;
  box-shadow: 0 30px 70px rgba(27, 26, 74, 0.3);
  font-family: 'Inter', sans-serif;
  color: var(--pl-navy);
`;

export const Rotulo = styled.label`
  display: block;
  margin-bottom: 0.5rem;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: 'Inter', sans-serif;
`;

const baseCampo = css`
  width: 100%;
  padding: 0.75rem 0.9rem;
  border-radius: 0.7rem;
  border: 1px solid var(--pl-line);
  background-color: #fff;
  font-size: 0.9rem;
  font-family: 'Inter', sans-serif;
  color: var(--pl-navy);
  &:focus { outline: none; border-color: var(--pl-blue); }
  &::placeholder { color: var(--pl-muted); }
`;

export const Campo = styled.input`
  ${baseCampo}
  height: 2.9rem;
`;

export const TextArea = styled.textarea`
  ${baseCampo}
  min-height: 9rem;
  resize: vertical;
`;

export const MensagemErro = styled.p`
  margin: 0.4rem 0 0;
  font-size: 0.8rem;
  font-weight: 600;
  color: ${CORES_ESTADO.erro};
`;

const CORES_AVATAR = ['var(--pl-blue)', 'var(--pl-navy)', 'var(--pl-navy-soft)', 'var(--pl-coral-dark)', 'var(--pl-green)'];
export const corAvatar = (id: number) => CORES_AVATAR[id % CORES_AVATAR.length];

export const iniciais = (nome: string) =>
{
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 0 || !partes[0]) return '';
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
};
