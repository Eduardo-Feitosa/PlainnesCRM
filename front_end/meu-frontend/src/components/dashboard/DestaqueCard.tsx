import React from 'react';
import styled from 'styled-components';

const Card = styled.article<{ $accent: 'blue' | 'green' | 'coral' }>`
  background: #fff;
  border: 1px solid var(--pl-line);
  border-radius: 1rem;
  padding: 1.25rem 1.5rem;
  box-shadow: 0 18px 45px -38px rgba(27, 26, 74, 0.55);
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  font-family: 'Inter', sans-serif;
  min-width: 0;

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 4px;
    background: ${({ $accent }) =>
      $accent === 'green'
        ? 'var(--pl-green)'
        : $accent === 'coral'
        ? 'var(--pl-coral-dark)'
        : 'var(--pl-blue)'};
  }
`;

const Rotulo = styled.span`
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--pl-muted);
`;

const Nome = styled.strong`
  font-size: 1.15rem;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--pl-navy);
  line-height: 1.25;
  overflow-wrap: anywhere;
`;

const Detalhe = styled.span`
  font-size: 0.82rem;
  color: var(--pl-muted);
  font-weight: 500;
`;

const Botao = styled.button`
  margin-top: 0.5rem;
  align-self: flex-start;
  background: var(--pl-blue-soft);
  color: var(--pl-blue-dark);
  border: 1px solid transparent;
  border-radius: 0.6rem;
  padding: 0.45rem 0.9rem;
  font-family: 'Inter', sans-serif;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;

  &:hover {
    background: var(--pl-blue);
    color: #fff;
  }

  &:focus-visible {
    outline: 2px solid var(--pl-blue);
    outline-offset: 2px;
  }
`;

const Vazio = styled.span`
  font-size: 0.9rem;
  color: var(--pl-muted);
  font-weight: 600;
`;

interface DestaqueCardProps
{
    rotulo: string;
    nome: string | null;
    detalhe?: string;
    accent?: 'blue' | 'green' | 'coral';
    textoBotao?: string;
    onIr?: () => void;
    mensagemVazio?: string;
}

const DestaqueCard: React.FC<DestaqueCardProps> = ({
    rotulo,
    nome,
    detalhe,
    accent = 'blue',
    textoBotao = 'Ver detalhes',
    onIr,
    mensagemVazio = 'Sem dados ainda',
}) => (
    <Card $accent={accent}>
        <Rotulo>{rotulo}</Rotulo>

        {nome ? (
            <>
                <Nome>{nome}</Nome>
                {detalhe && <Detalhe>{detalhe}</Detalhe>}
                {onIr && (
                    <Botao type="button" onClick={onIr}>
                        {textoBotao}
                    </Botao>
                )}
            </>
        ) : (
            <Vazio>{mensagemVazio}</Vazio>
        )}
    </Card>
);

export default DestaqueCard;
