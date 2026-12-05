import styled from 'styled-components';

export const GridGraficos = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.25rem;
  margin-top: 1.25rem;

  @media (min-width: 1200px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const GridDestaques = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1.25rem;
  margin-top: 1.25rem;
`;

export const LarguraTotal = styled.div`
  grid-column: 1 / -1;
  min-width: 0;
`;

export const TituloSecao = styled.h2`
  font-size: 1.05rem;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--pl-navy);
  font-family: 'Inter', sans-serif;
  margin: 2rem 0 0;
`;

export const TextoSecao = styled.p`
  font-size: 0.85rem;
  color: var(--pl-muted);
  font-family: 'Inter', sans-serif;
  margin: 0.25rem 0 0;
  max-width: 70ch;
`;
