import React from 'react';
import styled from 'styled-components';

const Balao = styled.div`
  background: #fff;
  border: 1px solid var(--pl-line);
  border-radius: 0.7rem;
  padding: 0.65rem 0.85rem;
  box-shadow: 0 14px 32px -20px rgba(27, 26, 74, 0.6);
  font-family: 'Inter', sans-serif;
  font-size: 0.8rem;
  min-width: 140px;
`;

const Titulo = styled.strong`
  display: block;
  color: var(--pl-navy);
  font-size: 0.82rem;
  font-weight: 800;
  margin-bottom: 0.35rem;
  overflow-wrap: anywhere;
`;

const Linha = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.85rem;
  padding: 0.12rem 0;
`;

const Marcador = styled.span<{ $cor: string }>`
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 50%;
  background: ${({ $cor }) => $cor};
  flex-shrink: 0;
`;

const Rotulo = styled.span`
  color: var(--pl-muted);
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 0.4rem;
`;

const Valor = styled.span`
  color: var(--pl-navy);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
`;

interface ItemTooltip
{
    name?: string | number;
    value?: string | number;
    color?: string;
    dataKey?: string | number;
    payload?: Record<string, unknown>;
}

interface TooltipGraficoProps
{
    active?: boolean;
    payload?: ItemTooltip[];
    label?: string | number;
    formatarValor?: (valor: number, chave: string) => string;
    formatarTitulo?: (label: string) => string;
}

const TooltipGrafico: React.FC<TooltipGraficoProps> = ({
    active,
    payload,
    label,
    formatarValor,
    formatarTitulo,
}) =>
{
    if (!active || !payload || !payload.length) return null;

    const titulo = formatarTitulo ? formatarTitulo(String(label ?? '')) : String(label ?? '');

    return (
        <Balao>
            {titulo && <Titulo>{titulo}</Titulo>}

            {payload.map((item, indice) =>
            {
                const chave = String(item.dataKey ?? '');
                const bruto = Number(item.value ?? 0);
                const texto = formatarValor ? formatarValor(bruto, chave) : String(item.value ?? '');

                return (
                    <Linha key={`${chave}-${indice}`}>
                        <Rotulo>
                            <Marcador $cor={item.color ?? 'var(--pl-blue)'} />
                            {item.name ?? chave}
                        </Rotulo>
                        <Valor>{texto}</Valor>
                    </Linha>
                );
            })}
        </Balao>
    );
};

export default TooltipGrafico;
