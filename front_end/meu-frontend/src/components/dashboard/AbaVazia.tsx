import React from 'react';
import styled from 'styled-components';
import EmptyState from '../ui/EmptyState';

const Card = styled.section`
  background: #fff;
  border: 1px solid var(--pl-line);
  border-radius: 1rem;
  box-shadow: 0 18px 45px -38px rgba(27, 26, 74, 0.55);
  font-family: 'Inter', sans-serif;
  margin-top: 1.25rem;
`;

const IconeErro = (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
);

interface AbaVaziaProps
{
    erro: boolean;
    descricao: string;
}

const AbaVazia: React.FC<AbaVaziaProps> = ({ erro, descricao }) => (
    <Card>
        {erro ? (
            <EmptyState
                icon={IconeErro}
                title="Não foi possível carregar os dados"
                description="Verifique sua conexão e recarregue a página."
            />
        ) : (
            <EmptyState
                title="Nada para analisar ainda"
                description={descricao}
            />
        )}
    </Card>
);

export default AbaVazia;
