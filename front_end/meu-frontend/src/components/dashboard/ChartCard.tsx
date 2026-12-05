import React from 'react';
import styled from 'styled-components';

const Card = styled.section`
  background: #fff;
  border: 1px solid var(--pl-line);
  border-radius: 1rem;
  padding: 1.25rem 1.5rem 1rem;
  box-shadow: 0 18px 45px -38px rgba(27, 26, 74, 0.55);
  font-family: 'Inter', sans-serif;
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const Cabecalho = styled.header`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
`;

const Titulo = styled.h2`
  font-size: 1rem;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--pl-navy);
  margin: 0 0 0.2rem;
`;

const Descricao = styled.p`
  font-size: 0.78rem;
  color: var(--pl-muted);
  margin: 0;
  font-weight: 500;
`;

const Corpo = styled.div<{ $altura: number }>`
  width: 100%;
  height: ${({ $altura }) => $altura}px;
  min-width: 0;
`;

const Vazio = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  text-align: center;
  color: var(--pl-muted);
  font-size: 0.85rem;
  border: 1px dashed var(--pl-line);
  border-radius: 0.75rem;
  padding: 1rem;
`;

const VazioTitulo = styled.strong`
  color: var(--pl-navy-soft);
  font-size: 0.9rem;
`;

const Esqueleto = styled.div`
  height: 100%;
  border-radius: 0.75rem;
  background: linear-gradient(
    90deg,
    rgba(27, 26, 74, 0.05) 0%,
    rgba(27, 26, 74, 0.1) 50%,
    rgba(27, 26, 74, 0.05) 100%
  );
  background-size: 200% 100%;
  animation: chart-skeleton 1.25s ease-in-out infinite;

  @keyframes chart-skeleton {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
`;

interface ChartCardProps
{
    titulo: string;
    descricao?: string;
    altura?: number;
    carregando?: boolean;
    vazio?: boolean;
    mensagemVazio?: string;
    acao?: React.ReactNode;
    children: React.ReactNode;
}

const ChartCard: React.FC<ChartCardProps> = ({
    titulo,
    descricao,
    altura = 280,
    carregando = false,
    vazio = false,
    mensagemVazio = 'Cadastre e registre vendas para ver este gráfico.',
    acao,
    children,
}) => (
    <Card>
        <Cabecalho>
            <div>
                <Titulo>{titulo}</Titulo>
                {descricao && <Descricao>{descricao}</Descricao>}
            </div>
            {acao}
        </Cabecalho>

        <Corpo $altura={altura}>
            {carregando ? (
                <Esqueleto />
            ) : vazio ? (
                <Vazio>
                    <VazioTitulo>Ainda sem dados</VazioTitulo>
                    <span>{mensagemVazio}</span>
                </Vazio>
            ) : (
                children
            )}
        </Corpo>
    </Card>
);

export default ChartCard;
