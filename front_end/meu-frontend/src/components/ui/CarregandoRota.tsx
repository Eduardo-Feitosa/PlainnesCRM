import React from 'react';
import styled, { keyframes } from 'styled-components';

const girar = keyframes`
  to { transform: rotate(360deg); }
`;

const Area = styled.div`
  min-height: 60vh;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const Disco = styled.span`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 3px solid var(--pl-line);
  border-top-color: var(--pl-blue);
  animation: ${girar} 0.7s linear infinite;
`;

const CarregandoRota: React.FC = () => (
  <Area role="status" aria-live="polite" aria-label="Carregando página">
    <Disco />
  </Area>
);

export default CarregandoRota;
