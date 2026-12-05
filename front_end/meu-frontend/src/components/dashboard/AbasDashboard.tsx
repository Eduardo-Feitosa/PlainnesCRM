import React from 'react';
import styled from 'styled-components';
import { PAGINAS, type PaginaDashboard } from './paginasDashboard';

const Barra = styled.nav`
  display: flex;
  gap: 0.25rem;
  border-bottom: 1px solid var(--pl-line);
  margin: 0 0 1.5rem;

  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
`;

const Aba = styled.button<{ $ativa: boolean }>`
  border: 0;
  background: transparent;
  padding: 0.65rem 1rem;
  font-family: 'Inter', sans-serif;
  font-size: 0.85rem;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  color: ${({ $ativa }) => ($ativa ? 'var(--pl-blue)' : 'var(--pl-muted)')};

  border-bottom: 2px solid ${({ $ativa }) => ($ativa ? 'var(--pl-blue)' : 'transparent')};
  margin-bottom: -1px;
  transition: color 0.15s ease, border-color 0.15s ease;

  &:hover {
    color: var(--pl-navy);
  }

  &:focus-visible {
    outline: 2px solid var(--pl-blue);
    outline-offset: -2px;
    border-radius: 0.4rem 0.4rem 0 0;
  }
`;

interface AbasDashboardProps
{
    paginaAtual: PaginaDashboard;
    onTrocarPagina: (pagina: PaginaDashboard) => void;
}

const AbasDashboard: React.FC<AbasDashboardProps> = ({ paginaAtual, onTrocarPagina }) => (
    <Barra aria-label="Páginas do dashboard">
        {PAGINAS.map((p) => (
            <Aba
                key={p.id}
                type="button"
                $ativa={p.id === paginaAtual}
                aria-current={p.id === paginaAtual ? 'page' : undefined}
                onClick={() => onTrocarPagina(p.id)}
            >
                {p.rotulo}
            </Aba>
        ))}
    </Barra>
);

export default AbasDashboard;
