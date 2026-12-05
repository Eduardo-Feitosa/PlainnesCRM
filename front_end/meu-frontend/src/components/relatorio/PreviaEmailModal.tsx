import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { buscarPreviaEmail } from '../../services/relatorio';
import type { PreviaEmail } from '../../types/relatorio';

const Fundo = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(27, 26, 74, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  z-index: 1060;
`;

const Caixa = styled.div`
  background: #fff;
  border-radius: 1rem;
  width: 100%;
  max-width: 720px;
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  font-family: 'Inter', sans-serif;
`;

const Cabecalho = styled.header`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--pl-line);
`;

const Titulo = styled.h2`
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--pl-navy);
`;

const Fechar = styled.button`
  margin-left: auto;
  border: 1px solid var(--pl-line);
  background: transparent;
  color: var(--pl-navy);
  border-radius: 0.6rem;
  padding: 0.4rem 0.8rem;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;

  &:hover { background: var(--pl-blue-soft); }
`;

const Faixa = styled.div`
  background: #fff7ed;
  border-bottom: 1px solid var(--pl-line);
  padding: 0.6rem 1.25rem;
  font-size: 0.8rem;
  color: #9a6a00;
`;

const Corpo = styled.div`
  flex: 1;
  overflow: auto;
  background: #f4f4fa;
`;

const Quadro = styled.iframe`
  width: 100%;
  min-height: 520px;
  border: none;
  display: block;
`;

const Aviso = styled.p`
  margin: 0;
  padding: 2.5rem 1.5rem;
  text-align: center;
  color: var(--pl-muted);
  font-size: 0.9rem;
`;

interface PreviaEmailModalProps
{
    aberto: boolean;
    onFechar: () => void;
}

export const PreviaEmailModal: React.FC<PreviaEmailModalProps> = ({ aberto, onFechar }) =>
{
    const [previa, setPrevia] = useState<PreviaEmail | null>(null);
    const [carregando, setCarregando] = useState(false);
    const [erro, setErro] = useState('');

    useEffect(() =>
    {
        if (!aberto) return;

        let ativo = true;
        setCarregando(true);
        setErro('');

        buscarPreviaEmail()
            .then((p) => { if (ativo) setPrevia(p); })
            .catch((e) =>
            {
                if (!ativo) return;
                setErro((e as { erro?: string })?.erro || 'Não foi possível gerar a prévia.');
            })
            .finally(() => { if (ativo) setCarregando(false); });

        return () => { ativo = false; };
    }, [aberto]);

    useEffect(() =>
    {
        if (!aberto) return;
        const aoTeclar = (e: KeyboardEvent) => { if (e.key === 'Escape') onFechar(); };
        window.addEventListener('keydown', aoTeclar);
        return () => window.removeEventListener('keydown', aoTeclar);
    }, [aberto, onFechar]);

    if (!aberto) return null;

    return (
        <Fundo onClick={onFechar} role="presentation">
            <Caixa onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Prévia do e-mail">
                <Cabecalho>
                    <Titulo>Prévia do seu e-mail</Titulo>
                    <Fechar type="button" onClick={onFechar}>Fechar</Fechar>
                </Cabecalho>

                <Faixa>
                    Isto é apenas uma prévia. Nenhum e-mail é enviado por este sistema.
                </Faixa>

                <Corpo>
                    {carregando && <Aviso>Gerando a prévia…</Aviso>}
                    {!carregando && erro && <Aviso>{erro}</Aviso>}
                    {!carregando && !erro && previa && !previa.temAlertas && (
                        <Aviso>
                            Hoje não há nada que precise da sua atenção, então nenhum e-mail seria gerado.
                        </Aviso>
                    )}
                    {!carregando && !erro && previa && previa.temAlertas && (
                        <Quadro
                            title="Prévia do e-mail de atividades"
                            srcDoc={previa.html}
                            sandbox=""
                        />
                    )}
                </Corpo>
            </Caixa>
        </Fundo>
    );
};

export default PreviaEmailModal;
