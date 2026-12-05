import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusChip } from '../../components/ui/StatusChip';
import { EmptyState } from '../../components/ui/EmptyState';
import { ToastMessage, type ToastVariant } from '../../components/feedback/ToastMessage';
import {
    Cartao,
    BotaoPrimario,
    BotaoSecundario,
    Pill,
    Overlay,
    Modal,
    Campo,
    TextArea,
    Rotulo,
    MensagemErro,
    CORES_ESTADO,
    corAvatar,
    iniciais,
} from '../../components/admin/adminUI';
import { IconeCheck, IconeOlho, IconeCadeado, IconeSino, IconeEnviar } from '../../components/ui/icones';
import {
    listarBloqueiosAdmin,
    detalharUsuarioAdmin,
    desbloquearUsuarioAdmin,
    notificarUsuariosAdmin,
} from '../../services/admin';
import type { BloqueioAdmin, DetalheUsuarioAdmin } from '../../types/admin';
import type { ErroApi } from '../../services/vendas';

const CardBloqueio = styled(Cartao)`
  border-left: 4px solid ${CORES_ESTADO.erro};
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 1.25rem;
`;

const IdentificacaoLinha = styled.div`
  display: flex;
  align-items: center;
  gap: 0.9rem;
  min-width: 14rem;
`;

const Avatar = styled.span<{ $cor: string }>`
  width: 2.9rem;
  height: 2.9rem;
  border-radius: 50%;
  background-color: ${({ $cor }) => $cor};
  color: #fff;
  font-size: 0.85rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

const NomeLinha = styled.div`
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
`;

const Nome = styled.p`
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--pl-navy);
`;

const LinhaSecundaria = styled.p`
  margin: 0.2rem 0 0;
  font-size: 0.8rem;
  color: var(--pl-muted);
`;

const BlocoInfo = styled.div<{ $minWidth: string; $flex?: string }>`
  min-width: ${({ $minWidth }) => $minWidth};
  flex: ${({ $flex }) => $flex || '0 0 auto'};
`;

const RotuloBloco = styled.p`
  margin: 0 0 0.3rem;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--pl-muted);
`;

const ValorBloco = styled.p`
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--pl-navy);
`;

const ValorMotivo = styled.p`
  margin: 0;
  font-size: 0.875rem;
  color: var(--pl-navy-soft);
`;

const AcoesBloco = styled.div`
  display: inline-flex;
  gap: 0.5rem;
  align-items: center;
  margin-left: auto;
`;

const BotaoIconeQuadrado = styled(BotaoSecundario)`
  width: 2.4rem;
  height: 2.4rem;
  padding: 0;
  justify-content: center;
`;

const BotaoDesbloquear = styled(BotaoPrimario)`
  background-color: ${CORES_ESTADO.okForte};
  &:hover:not(:disabled) { background-color: ${CORES_ESTADO.ok}; }
`;

const FecharModal = styled.button`
  all: unset;
  cursor: pointer;
  width: 2.1rem;
  height: 2.1rem;
  border-radius: 0.6rem;
  color: var(--pl-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  &:hover { background-color: var(--pl-canvas); color: var(--pl-navy); }
`;

const CabecalhoModal = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.2rem;
`;

const TituloModal = styled.h3`
  margin: 0;
  font-size: 1.2rem;
  font-weight: 800;
  color: var(--pl-navy);
`;

const SubtituloModal = styled.p`
  margin: 0.15rem 0 0;
  font-size: 0.82rem;
  color: var(--pl-muted);
`;

const IdentificacaoModal = styled.div`
  display: flex;
  align-items: center;
  gap: 0.9rem;
`;

const ListaPares = styled.div`
  display: flex;
  flex-direction: column;
  margin-bottom: 1.4rem;
`;

const ParLinha = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--pl-line);
  &:last-child { border-bottom: none; }
`;

const RotuloPar = styled.span`
  font-size: 0.82rem;
  color: var(--pl-muted);
`;

const ValorPar = styled.span`
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--pl-navy);
  text-align: right;
`;

const RodapeModal = styled.div`
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
`;

const CampoGrupo = styled.div`
  margin-bottom: 1.1rem;
`;

const ContadorCaracteres = styled.p`
  margin: 0.35rem 0 0;
  font-size: 0.75rem;
  color: var(--pl-muted);
  text-align: right;
`;

const TextoCarregando = styled.p`
  color: var(--pl-muted);
  font-size: 0.875rem;
`;

const LIMITE_MENSAGEM = 500;

const formatarData = (iso: string | null) =>
    iso
        ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        : '—';

const IconeFechar: React.FC = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);

const AdminBloqueios: React.FC = () =>
{
    const navigate = useNavigate();

    const [bloqueados, setBloqueados] = useState<BloqueioAdmin[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');
    const [modal, setModal] = useState<null | 'detalhe' | 'notificar'>(null);
    const [selecionado, setSelecionado] = useState<BloqueioAdmin | null>(null);
    const [toast, setToast] = useState('');

    const [toastVariante, setToastVariante] = useState<ToastVariant>('success');
    const [detalhe, setDetalhe] = useState<DetalheUsuarioAdmin | null>(null);
    const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
    const [erroModal, setErroModal] = useState('');

    const [assuntoNotificacao, setAssuntoNotificacao] = useState('');
    const [mensagemNotificacao, setMensagemNotificacao] = useState('');
    const [enviandoNotificacao, setEnviandoNotificacao] = useState(false);

    const detalheEmAndamentoRef = useRef<{ cancelado: boolean } | null>(null);

    useEffect(() => () => { if (detalheEmAndamentoRef.current) detalheEmAndamentoRef.current.cancelado = true; }, []);

    useEffect(() =>
    {
        let cancelado = false;

        (async () =>
        {
            try
            {
                const dados = await listarBloqueiosAdmin();
                if (!cancelado) setBloqueados(dados);
            }
            catch (erroApi)
            {
                if (!cancelado) setErro((erroApi as ErroApi)?.erro || 'Falha ao listar bloqueios.');
            }
            finally
            {
                if (!cancelado) setCarregando(false);
            }
        })();

        return () => { cancelado = true; };
    }, []);

    const mostrarToast = (mensagem: string, variante: ToastVariant = 'success') =>
    {
        setToastVariante(variante);
        setToast(mensagem);
    };

    const fecharModal = () =>
    {
        if (detalheEmAndamentoRef.current) detalheEmAndamentoRef.current.cancelado = true;
        setModal(null);
        setSelecionado(null);
        setDetalhe(null);
        setErroModal('');
    };

    const abrirDetalhe = (conta: BloqueioAdmin) =>
    {
        setSelecionado(conta);
        setModal('detalhe');
        setCarregandoDetalhe(true);
        setErroModal('');

        const controle = { cancelado: false };
        detalheEmAndamentoRef.current = controle;

        (async () =>
        {
            try
            {
                const dados = await detalharUsuarioAdmin(conta.id);
                if (!controle.cancelado) setDetalhe(dados);
            }
            catch (erroApi)
            {
                if (!controle.cancelado) setErroModal((erroApi as ErroApi)?.erro || 'Falha ao carregar o usuário.');
            }
            finally
            {
                if (!controle.cancelado) setCarregandoDetalhe(false);
            }
        })();
    };

    const abrirNotificar = (conta: BloqueioAdmin) =>
    {
        setSelecionado(conta);
        setAssuntoNotificacao('');
        setMensagemNotificacao('');
        setErroModal('');
        setModal('notificar');
    };

    const desbloquear = async (conta: BloqueioAdmin) =>
    {
        try
        {
            await desbloquearUsuarioAdmin(conta.id);
            setBloqueados((atual) => atual.filter((item) => item.id !== conta.id));
            mostrarToast(`${conta.nome} foi desbloqueado.`);
            if (modal === 'detalhe' && selecionado?.id === conta.id) fecharModal();
        }
        catch (erroApi)
        {
            mostrarToast((erroApi as ErroApi)?.erro || 'Falha ao desbloquear a conta.', 'error');
        }
    };

    const confirmarNotificacao = async () =>
    {
        if (!selecionado || !mensagemNotificacao.trim()) return;
        setEnviandoNotificacao(true);
        setErroModal('');
        try
        {
            await notificarUsuariosAdmin([selecionado.id], assuntoNotificacao.trim(), mensagemNotificacao.trim());
            mostrarToast(`Notificação enviada para ${selecionado.nome}.`);
            fecharModal();
        }
        catch (erroApi)
        {
            setErroModal((erroApi as ErroApi)?.erro || 'Falha ao enviar a notificação.');
        }
        finally
        {
            setEnviandoNotificacao(false);
        }
    };

    return (
        <>
            <PageHeader
                eyebrow="ADMINISTRAÇÃO"
                title="Bloqueios"
                subtitle="Contas com acesso suspenso ao sistema."
                actions={
                    <>
                        <Pill $tom="erro">{bloqueados.length} contas bloqueadas</Pill>
                        <BotaoSecundario type="button" onClick={() => navigate('/admin/usuarios')}>
                            Ver todos os usuários
                        </BotaoSecundario>
                    </>
                }
            />

            {erro ? (
                <Cartao>
                    <EmptyState
                        icon={<IconeCadeado tamanho={22} />}
                        title="Não foi possível carregar os bloqueios"
                        description={erro}
                    />
                </Cartao>
            ) : carregando ? (
                <Cartao>
                    <TextoCarregando>Carregando bloqueios...</TextoCarregando>
                </Cartao>
            ) : bloqueados.length === 0 ? (
                <Cartao>
                    <EmptyState
                        icon={<IconeCheck tamanho={30} />}
                        title="Nenhuma conta bloqueada"
                        description="Todos os usuários estão com acesso liberado ao sistema."
                    />
                </Cartao>
            ) : (
                bloqueados.map((conta) => (
                    <CardBloqueio key={conta.id}>
                        <IdentificacaoLinha>
                            <Avatar $cor={corAvatar(conta.id)}>{iniciais(conta.nome)}</Avatar>
                            <div>
                                <NomeLinha>
                                    <Nome>{conta.nome}</Nome>
                                    <StatusChip label="Bloqueado" />
                                </NomeLinha>
                                <LinhaSecundaria>
                                    {conta.email} · {conta.funcao ?? '—'} · Código {conta.codigo ?? '—'}
                                </LinhaSecundaria>
                            </div>
                        </IdentificacaoLinha>

                        <BlocoInfo $minWidth="10.5rem">
                            <RotuloBloco>Bloqueado em</RotuloBloco>
                            <ValorBloco>{formatarData(conta.dataBloqueio)}</ValorBloco>
                        </BlocoInfo>

                        <BlocoInfo $minWidth="13rem" $flex="1">
                            <RotuloBloco>Motivo</RotuloBloco>
                            <ValorMotivo>{conta.motivoBloqueio ?? '—'}</ValorMotivo>
                        </BlocoInfo>

                        <AcoesBloco>
                            <BotaoIconeQuadrado type="button" title="Ver detalhes" onClick={() => abrirDetalhe(conta)}>
                                <IconeOlho tamanho={16} />
                            </BotaoIconeQuadrado>
                            <BotaoIconeQuadrado type="button" title="Notificar" onClick={() => abrirNotificar(conta)}>
                                <IconeSino tamanho={16} />
                            </BotaoIconeQuadrado>
                            <BotaoDesbloquear type="button" onClick={() => desbloquear(conta)}>
                                <IconeCadeado tamanho={16} />
                                Desbloquear
                            </BotaoDesbloquear>
                        </AcoesBloco>
                    </CardBloqueio>
                ))
            )}

            {modal === 'detalhe' && selecionado && (
                <Overlay onClick={fecharModal}>
                    <Modal onClick={(e) => e.stopPropagation()}>
                        <CabecalhoModal>
                            <IdentificacaoModal>
                                <Avatar $cor={corAvatar(selecionado.id)} style={{ width: '3.2rem', height: '3.2rem', fontSize: '1rem' }}>
                                    {iniciais(selecionado.nome)}
                                </Avatar>
                                <div>
                                    <TituloModal>{selecionado.nome}</TituloModal>
                                    <SubtituloModal>{selecionado.funcao ?? '—'} · Código {selecionado.codigo ?? '—'}</SubtituloModal>
                                </div>
                            </IdentificacaoModal>
                            <FecharModal type="button" onClick={fecharModal} aria-label="Fechar">
                                <IconeFechar />
                            </FecharModal>
                        </CabecalhoModal>

                        {carregandoDetalhe && <TextoCarregando>Carregando...</TextoCarregando>}
                        {erroModal && <MensagemErro>{erroModal}</MensagemErro>}

                        {!carregandoDetalhe && (
                            <>
                                <ListaPares>
                                    <ParLinha>
                                        <RotuloPar>E-mail</RotuloPar>
                                        <ValorPar>{selecionado.email}</ValorPar>
                                    </ParLinha>
                                    <ParLinha>
                                        <RotuloPar>Telefone</RotuloPar>
                                        <ValorPar>{selecionado.telefone ?? '—'}</ValorPar>
                                    </ParLinha>
                                    <ParLinha>
                                        <RotuloPar>Equipe</RotuloPar>
                                        <ValorPar>{detalhe?.equipe ?? '—'}</ValorPar>
                                    </ParLinha>
                                    <ParLinha>
                                        <RotuloPar>Cadastrado em</RotuloPar>
                                        <ValorPar>{detalhe?.dataCadastro ?? '—'}</ValorPar>
                                    </ParLinha>
                                    <ParLinha>
                                        <RotuloPar>Bloqueado em</RotuloPar>
                                        <ValorPar>{formatarData(selecionado.dataBloqueio)}</ValorPar>
                                    </ParLinha>
                                    <ParLinha>
                                        <RotuloPar>Bloqueado por</RotuloPar>
                                        <ValorPar>{selecionado.bloqueadoPorNome ?? '—'}</ValorPar>
                                    </ParLinha>
                                    <ParLinha>
                                        <RotuloPar>Motivo</RotuloPar>
                                        <ValorPar>{selecionado.motivoBloqueio ?? '—'}</ValorPar>
                                    </ParLinha>
                                    <ParLinha>
                                        <RotuloPar>Status</RotuloPar>
                                        <StatusChip label="Bloqueado" />
                                    </ParLinha>
                                </ListaPares>

                                <RodapeModal>
                                    <BotaoSecundario type="button" onClick={() => { fecharModal(); abrirNotificar(selecionado); }}>
                                        <IconeSino tamanho={16} />
                                        Notificar
                                    </BotaoSecundario>
                                    <BotaoDesbloquear
                                        type="button"
                                        style={{ height: '2.75rem', padding: '0 1.25rem', fontSize: '0.875rem' }}
                                        onClick={() => desbloquear(selecionado)}
                                    >
                                        <IconeCadeado tamanho={16} />
                                        Desbloquear
                                    </BotaoDesbloquear>
                                </RodapeModal>
                            </>
                        )}
                    </Modal>
                </Overlay>
            )}

            {modal === 'notificar' && selecionado && (
                <Overlay onClick={fecharModal}>
                    <Modal onClick={(e) => e.stopPropagation()}>
                        <CabecalhoModal>
                            <div>
                                <TituloModal>Notificar usuário</TituloModal>
                                <SubtituloModal>{selecionado.nome}</SubtituloModal>
                            </div>
                            <FecharModal type="button" onClick={fecharModal} aria-label="Fechar">
                                <IconeFechar />
                            </FecharModal>
                        </CabecalhoModal>

                        <CampoGrupo>
                            <Rotulo htmlFor="assunto-notificacao">Assunto</Rotulo>
                            <Campo
                                id="assunto-notificacao"
                                value={assuntoNotificacao}
                                onChange={(e) => setAssuntoNotificacao(e.target.value)}
                                placeholder="Ex.: Atualização de acesso"
                            />
                        </CampoGrupo>

                        <CampoGrupo>
                            <Rotulo htmlFor="mensagem-notificacao">Mensagem</Rotulo>
                            <TextArea
                                id="mensagem-notificacao"
                                value={mensagemNotificacao}
                                maxLength={LIMITE_MENSAGEM}
                                onChange={(e) => setMensagemNotificacao(e.target.value.slice(0, LIMITE_MENSAGEM))}
                                placeholder="Escreva a mensagem que o usuário receberá..."
                            />
                            <ContadorCaracteres>{mensagemNotificacao.length} / {LIMITE_MENSAGEM} caracteres</ContadorCaracteres>
                        </CampoGrupo>

                        {erroModal && <MensagemErro>{erroModal}</MensagemErro>}

                        <RodapeModal>
                            <BotaoSecundario type="button" onClick={fecharModal}>Cancelar</BotaoSecundario>
                            <BotaoPrimario
                                type="button"
                                onClick={confirmarNotificacao}
                                disabled={enviandoNotificacao || !mensagemNotificacao.trim()}
                            >
                                <IconeEnviar tamanho={16} />
                                {enviandoNotificacao ? 'Enviando...' : 'Enviar notificação'}
                            </BotaoPrimario>
                        </RodapeModal>
                    </Modal>
                </Overlay>
            )}

            <ToastMessage
                variant={toastVariante}
                message={toast}
                visible={!!toast}
                onClose={() => setToast('')}
                duration={2600}
            />
        </>
    );
};

export default AdminBloqueios;
