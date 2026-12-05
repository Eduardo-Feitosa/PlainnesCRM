import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { useAuth } from '../../contexts/AuthContext';
import { buscarPreferencia, salvarPreferencia } from '../../services/relatorio';
import { ToastMessage, type ToastVariant } from '../feedback/ToastMessage';
import type { FrequenciaRelatorio, PreferenciaRelatorio } from '../../types/relatorio';

const DIAS_SEMANA: Array<{ valor: number; rotulo: string }> = [
    { valor: 1, rotulo: 'Segunda' },
    { valor: 2, rotulo: 'Terça' },
    { valor: 3, rotulo: 'Quarta' },
    { valor: 4, rotulo: 'Quinta' },
    { valor: 5, rotulo: 'Sexta' },
    { valor: 6, rotulo: 'Sábado' },
    { valor: 7, rotulo: 'Domingo' },
];

const DIAS_MES = Array.from({ length: 28 }, (_, i) => i + 1);
const HORAS = Array.from({ length: 24 }, (_, i) => i);

const Card = styled.section`
  background: #fff;
  border: 1px solid var(--pl-line);
  border-radius: 1rem;
  padding: 1.25rem 1.5rem;
  margin-bottom: 1.25rem;
  font-family: 'Inter', sans-serif;
  box-shadow: 0 18px 45px -38px rgba(27, 26, 74, 0.55);
`;

const Topo = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
`;

const Texto = styled.div`
  flex: 1;
  min-width: 240px;
`;

const Pergunta = styled.h2`
  margin: 0 0 0.2rem;
  font-size: 1rem;
  font-weight: 700;
  color: var(--pl-navy);
`;

const Explicacao = styled.p`
  margin: 0;
  font-size: 0.875rem;
  color: var(--pl-muted);

  strong {
    color: var(--pl-navy);
  }
`;

const Interruptor = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--pl-navy);
  user-select: none;

  input {
    width: 18px;
    height: 18px;
    accent-color: var(--pl-blue);
    cursor: pointer;
  }
`;

const Opcoes = styled.div`
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--pl-line);
`;

const Campo = styled.label`
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--pl-muted);
`;

const Selecao = styled.select`
  border: 1px solid var(--pl-line);
  border-radius: 0.6rem;
  padding: 0.5rem 0.75rem;
  font-size: 0.9rem;
  font-family: 'Inter', sans-serif;
  color: var(--pl-navy);
  background: #fff;
  min-width: 140px;
  text-transform: none;
  letter-spacing: normal;
  font-weight: 500;
`;

const Acoes = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 0.6rem;
  margin-left: auto;
`;

const BotaoPrimario = styled.button`
  background: var(--pl-blue);
  color: #fff;
  border: none;
  border-radius: 0.7rem;
  padding: 0.6rem 1.1rem;
  font-size: 0.875rem;
  font-weight: 600;
  font-family: 'Inter', sans-serif;
  cursor: pointer;

  &:disabled { opacity: 0.6; cursor: default; }
`;

export const CabecalhoNotificacoes: React.FC = () =>
{
    const { usuario } = useAuth();

    const [preferencia, setPreferencia] = useState<PreferenciaRelatorio>({
        ativo: false, frequencia: 'diario', horaEnvio: 8,
        diaSemana: null, diaMes: null, ultimoEnvioEm: null,
    });
    const [salvando, setSalvando] = useState(false);
    const [toast, setToast] = useState<{ texto: string; variante: ToastVariant } | null>(null);

    useEffect(() =>
    {
        let ativo = true;
        buscarPreferencia()
            .then((p) => { if (ativo) setPreferencia(p); })
            .catch(() => {  });
        return () => { ativo = false; };
    }, []);

    const trocarFrequencia = (frequencia: FrequenciaRelatorio) =>
    {
        setPreferencia((p) => ({
            ...p,
            frequencia,
            diaSemana: frequencia === 'semanal' ? (p.diaSemana ?? 1) : null,
            diaMes: frequencia === 'mensal' ? (p.diaMes ?? 1) : null,
        }));
    };

    const salvar = async () =>
    {
        setSalvando(true);
        try
        {
            const { mensagem, preferencia: salva } = await salvarPreferencia(preferencia);
            setPreferencia(salva);
            setToast({ texto: mensagem, variante: 'success' });
        }
        catch (e)
        {
            const erro = (e as { erro?: string })?.erro || 'Não foi possível salvar suas preferências.';
            setToast({ texto: erro, variante: 'error' });
        }
        finally
        {
            setSalvando(false);
        }
    };

    return (
        <Card>
            <Topo>
                <Texto>
                    <Pergunta>Quer receber este relatório por e-mail?</Pergunta>
                    <Explicacao>
                        Enviaremos as atividades do dia para <strong>{usuario?.email ?? 'seu e-mail cadastrado'}</strong>,
                        com quem contatar, vendas paradas e prazos vencendo.
                    </Explicacao>
                </Texto>

                <Interruptor>
                    <input
                        type="checkbox"
                        checked={preferencia.ativo}
                        onChange={(e) => setPreferencia((p) => ({ ...p, ativo: e.target.checked }))}
                    />
                    {preferencia.ativo ? 'Ativado' : 'Desativado'}
                </Interruptor>
            </Topo>

            <Opcoes>
                {preferencia.ativo && (
                    <>
                        <Campo>
                            Frequência
                            <Selecao
                                value={preferencia.frequencia}
                                onChange={(e) => trocarFrequencia(e.target.value as FrequenciaRelatorio)}
                            >
                                <option value="diario">Todo dia</option>
                                <option value="semanal">Toda semana</option>
                                <option value="mensal">Todo mês</option>
                            </Selecao>
                        </Campo>

                        {preferencia.frequencia === 'semanal' && (
                            <Campo>
                                Dia da semana
                                <Selecao
                                    value={preferencia.diaSemana ?? 1}
                                    onChange={(e) => setPreferencia((p) => ({ ...p, diaSemana: Number(e.target.value) }))}
                                >
                                    {DIAS_SEMANA.map((d) => (
                                        <option key={d.valor} value={d.valor}>{d.rotulo}</option>
                                    ))}
                                </Selecao>
                            </Campo>
                        )}

                        {preferencia.frequencia === 'mensal' && (
                            <Campo>
                                Dia do mês
                                <Selecao
                                    value={preferencia.diaMes ?? 1}
                                    onChange={(e) => setPreferencia((p) => ({ ...p, diaMes: Number(e.target.value) }))}
                                >
                                    {DIAS_MES.map((d) => <option key={d} value={d}>Dia {d}</option>)}
                                </Selecao>
                            </Campo>
                        )}

                        <Campo>
                            Horário
                            <Selecao
                                value={preferencia.horaEnvio}
                                onChange={(e) => setPreferencia((p) => ({ ...p, horaEnvio: Number(e.target.value) }))}
                            >
                                {HORAS.map((h) => (
                                    <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                                ))}
                            </Selecao>
                        </Campo>
                    </>
                )}

                <Acoes>
                    <BotaoPrimario type="button" onClick={() => void salvar()} disabled={salvando}>
                        {salvando ? 'Salvando…' : 'Salvar'}
                    </BotaoPrimario>
                </Acoes>
            </Opcoes>

            {toast && (
                <ToastMessage
                    variant={toast.variante}
                    message={toast.texto}
                    visible
                    onClose={() => setToast(null)}
                />
            )}
        </Card>
    );
};

export default CabecalhoNotificacoes;
