import React from 'react';
import styled from 'styled-components';

const Wrapper = styled.div`
  background: #fff;
  border: 1px solid var(--pl-line);
  border-radius: 1rem;
  padding: 1.25rem 1.5rem;
  box-shadow: 0 18px 45px -38px rgba(27, 26, 74, 0.55);
  font-family: 'Inter', sans-serif;
  min-width: 0;
`;

const Titulo = styled.h2`
  font-size: 1rem;
  font-weight: 800;
  color: var(--pl-navy);
  margin: 0 0 0.2rem;
`;

const Descricao = styled.p`
  font-size: 0.78rem;
  color: var(--pl-muted);
  margin: 0 0 1rem;
  font-weight: 500;
`;

const Rolagem = styled.div`
  overflow-x: auto;
`;

const Tabela = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.84rem;

  th {
    text-align: left;
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--pl-muted);
    padding: 0 0.6rem 0.6rem 0;
    white-space: nowrap;
  }

  td {
    padding: 0.6rem 0.6rem 0.6rem 0;
    border-top: 1px solid var(--pl-line);
    color: var(--pl-navy);
    vertical-align: middle;
  }

  td:last-child,
  th:last-child {
    text-align: right;
    padding-right: 0;
  }
`;

const Posicao = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.5rem;
  height: 1.5rem;
  border-radius: 0.45rem;
  background: var(--pl-blue-soft);
  color: var(--pl-blue-dark);
  font-size: 0.72rem;
  font-weight: 800;
`;

const Nome = styled.strong`
  font-weight: 700;
  overflow-wrap: anywhere;
`;

const Etiqueta = styled.span<{ $cor: string }>`
  display: inline-block;
  padding: 0.18rem 0.55rem;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 800;
  color: #fff;
  background: ${({ $cor }) => $cor};
  white-space: nowrap;
`;

const BotaoVer = styled.button`
  background: transparent;
  color: var(--pl-blue-dark);
  border: 1px solid var(--pl-line);
  border-radius: 0.5rem;
  padding: 0.3rem 0.7rem;
  font-family: 'Inter', sans-serif;
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.15s ease, color 0.15s ease;

  &:hover {
    background: var(--pl-blue);
    border-color: var(--pl-blue);
    color: #fff;
  }

  &:focus-visible {
    outline: 2px solid var(--pl-blue);
    outline-offset: 2px;
  }
`;

const Vazio = styled.p`
  color: var(--pl-muted);
  font-size: 0.85rem;
  margin: 0;
  padding: 1rem 0;
  text-align: center;
`;

export interface LinhaRanking
{
    id: number | string;
    nome: string;
    valores: string[];
    etiqueta?: { texto: string; cor: string };
}

interface TabelaRankingProps
{
    titulo: string;
    descricao?: string;
    colunas: string[];
    linhas: LinhaRanking[];
    textoBotao?: string;
    onIr?: (linha: LinhaRanking) => void;
    mensagemVazio?: string;
}

const TabelaRanking: React.FC<TabelaRankingProps> = ({
    titulo,
    descricao,
    colunas,
    linhas,
    textoBotao = 'Ver',
    onIr,
    mensagemVazio = 'Nenhum registro para exibir.',
}) => (
    <Wrapper>
        <Titulo>{titulo}</Titulo>
        {descricao && <Descricao>{descricao}</Descricao>}

        {linhas.length === 0 ? (
            <Vazio>{mensagemVazio}</Vazio>
        ) : (
            <Rolagem>
                <Tabela>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Nome</th>
                            {colunas.map((c) => <th key={c}>{c}</th>)}
                            {onIr && <th aria-label="Ações" />}
                        </tr>
                    </thead>
                    <tbody>
                        {linhas.map((linha, indice) => (
                            <tr key={linha.id}>
                                <td><Posicao>{indice + 1}</Posicao></td>
                                <td>
                                    <Nome>{linha.nome}</Nome>
                                    {linha.etiqueta && (
                                        <>
                                            {' '}
                                            <Etiqueta $cor={linha.etiqueta.cor}>{linha.etiqueta.texto}</Etiqueta>
                                        </>
                                    )}
                                </td>
                                {linha.valores.map((v, i) => <td key={`${linha.id}-${i}`}>{v}</td>)}
                                {onIr && (
                                    <td>
                                        <BotaoVer type="button" onClick={() => onIr(linha)}>
                                            {textoBotao}
                                        </BotaoVer>
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </Tabela>
            </Rolagem>
        )}
    </Wrapper>
);

export default TabelaRanking;
