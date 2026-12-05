import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { ToastMessage, type ToastVariant } from '../../components/feedback/ToastMessage';
import {
    Cartao,
    BotaoPrimario,
    BotaoSecundario,
    Pill,
    Campo,
    TextArea,
    Rotulo,
    MensagemErro,
    CORES_ESTADO,
} from '../../components/admin/adminUI';
import { IconeEnviar, IconeSino } from '../../components/ui/icones';
import { listarUsuariosAdmin, notificarUsuariosAdmin } from '../../services/admin';
import type { UsuarioAdmin, EnvioSessao } from '../../types/admin';
import type { ErroApi } from '../../services/vendas';

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(20rem, 1fr));
  gap: 1.25rem;
  align-items: start;
`;

const CampoGrupo = styled.div`
  margin-bottom: 1.1rem;
`;

const CaixaDestinatarios = styled.div`
  max-height: 15rem;
  overflow-y: auto;
  border: 1px solid var(--pl-line);
  border-radius: 0.7rem;
  background-color: #fff;
`;

const LinhaTodos = styled.label`
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.75rem 0.9rem;
  border-bottom: 1px solid var(--pl-line);
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--pl-navy);
  cursor: pointer;
`;

const LinhaUsuario = styled.label<{ $desabilitada?: boolean }>`
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.65rem 0.9rem;
  font-size: 0.875rem;
  color: var(--pl-navy);
  cursor: ${({ $desabilitada }) => ($desabilitada ? 'not-allowed' : 'pointer')};
  opacity: ${({ $desabilitada }) => ($desabilitada ? 0.55 : 1)};
  &:not(:last-child) { border-bottom: 1px solid var(--pl-line); }
`;

const SufixoBloqueado = styled.span`
  color: ${CORES_ESTADO.erro};
  font-weight: 600;
`;

const ContadorSelecionados = styled.p`
  margin: 0.4rem 0 0;
  font-size: 0.78rem;
  color: var(--pl-muted);
`;

const ContadorCaracteres = styled.p`
  margin: 0.35rem 0 0;
  font-size: 0.75rem;
  color: var(--pl-muted);
  text-align: right;
`;

const LinhaBotoes = styled.div`
  display: flex;
  gap: 0.75rem;
`;

const TextoCarregando = styled.p`
  color: var(--pl-muted);
  font-size: 0.875rem;
`;

const ItemEnviado = styled.div`
  border: 1px solid var(--pl-line);
  border-radius: 0.7rem;
  padding: 1rem 1.1rem;
  &:not(:last-child) { margin-bottom: 0.9rem; }
`;

const CabecalhoItemEnviado = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
`;

const BadgeDestinatario = styled(Pill)`
  padding: 0.25rem 0.7rem;
  font-size: 0.72rem;
`;

const HoraEnvio = styled.span`
  font-size: 0.75rem;
  color: var(--pl-muted);
`;

const AssuntoEnviado = styled.p`
  margin: 0 0 0.3rem;
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--pl-navy);
`;

const CorpoEnviado = styled.p`
  margin: 0;
  font-size: 0.82rem;
  color: var(--pl-navy-soft);
  line-height: 1.5;
`;

const LIMITE_ASSUNTO = 120;
const LIMITE_MENSAGEM = 500;

const formatarHora = (data: Date) =>
    data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

const AdminNotificacoes: React.FC = () =>
{
    const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');

    const [selecionados, setSelecionados] = useState<number[]>([]);
    const [todosAtivos, setTodosAtivos] = useState(false);
    const [assunto, setAssunto] = useState('');
    const [mensagem, setMensagem] = useState('');
    const [erroForm, setErroForm] = useState('');
    const [enviando, setEnviando] = useState(false);
    const [enviados, setEnviados] = useState<EnvioSessao[]>([]);
    const [toast, setToast] = useState('');
    const [toastVariante, setToastVariante] = useState<ToastVariant>('success');

    useEffect(() =>
    {
        let cancelado = false;
        (async () =>
        {
            try
            {
                const dados = await listarUsuariosAdmin('', 'todos');
                if (!cancelado) setUsuarios(dados.usuarios);
            }
            catch (erroApi)
            {
                if (!cancelado) setErro((erroApi as ErroApi)?.erro || 'Falha ao carregar os usuários.');
            }
            finally
            {
                if (!cancelado) setCarregando(false);
            }
        })();
        return () => { cancelado = true; };
    }, []);

    const ativos = usuarios.filter((u) => u.estadoBloqueio === 'desbloqueado');

    const idsSelecionados = todosAtivos
        ? ativos.map((u) => u.id)
        : selecionados;

    const temDestinatario = idsSelecionados.length > 0;
    const temMensagem = mensagem.trim().length > 0;

    const alternarTodos = () =>
    {
        setTodosAtivos((atual) => !atual);
        setSelecionados([]);
    };

    const alternarUsuario = (id: number) =>
    {
        setSelecionados((atual) =>
            atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id]);
    };

    const limparFormulario = () =>
    {
        setSelecionados([]);
        setTodosAtivos(false);
        setAssunto('');
        setMensagem('');
        setErroForm('');
    };

    const mostrarToast = (texto: string, variante: ToastVariant = 'success') =>
    {
        setToastVariante(variante);
        setToast(texto);
    };

    const descreverDestinatario = (): string =>
    {
        if (todosAtivos) return 'Todos os usuários ativos';
        if (idsSelecionados.length === 1)
        {
            const alvo = usuarios.find((u) => u.id === idsSelecionados[0]);
            return alvo?.nome ?? '1 usuário';
        }
        return `${idsSelecionados.length} usuários`;
    };

    const enviar = async () =>
    {
        if (idsSelecionados.length === 0)
        {
            setErroForm('Selecione o destinatário.');
            return;
        }
        if (!mensagem.trim())
        {
            setErroForm('Escreva a mensagem.');
            return;
        }
        setErroForm('');
        setEnviando(true);
        try
        {
            const destinatario = descreverDestinatario();
            const enviadas = await notificarUsuariosAdmin(idsSelecionados, assunto.trim(), mensagem.trim());
            setEnviados((atual) => [
                {
                    para: destinatario,
                    assunto: assunto.trim() || 'Sem assunto',
                    mensagem: mensagem.trim(),
                    hora: formatarHora(new Date()),
                },
                ...atual,
            ]);
            limparFormulario();
            mostrarToast(`Notificação enviada para ${enviadas} usuário(s).`);
        }
        catch (erroApi)
        {
            setErroForm((erroApi as ErroApi)?.erro || 'Falha ao enviar a notificação.');
        }
        finally
        {
            setEnviando(false);
        }
    };

    return (
        <>
            <PageHeader
                eyebrow="ADMINISTRAÇÃO"
                title="Notificações"
                subtitle="Selecione o usuário, escreva a mensagem e envie."
            />

            <Grid>
                <Cartao>
                    <h2 style={{ margin: '0 0 1.1rem', fontSize: '1.1rem', fontWeight: 800, color: 'var(--pl-navy)' }}>
                        Nova notificação
                    </h2>

                    {erro ? (
                        <EmptyState
                            icon={<IconeSino tamanho={22} />}
                            title="Não foi possível carregar os usuários"
                            description={erro}
                        />
                    ) : (
                        <>
                            <CampoGrupo>
                                <Rotulo htmlFor="destinatarios">Destinatário</Rotulo>
                                {carregando ? (
                                    <TextoCarregando>Carregando usuários...</TextoCarregando>
                                ) : (
                                    <CaixaDestinatarios id="destinatarios">
                                        <LinhaTodos>
                                            <input
                                                type="checkbox"
                                                checked={todosAtivos}
                                                onChange={alternarTodos}
                                            />
                                            Todos os usuários ativos ({ativos.length})
                                        </LinhaTodos>
                                        {usuarios.map((u) => (
                                            <LinhaUsuario key={u.id} $desabilitada={todosAtivos}>
                                                <input
                                                    type="checkbox"
                                                    checked={todosAtivos || selecionados.includes(u.id)}
                                                    disabled={todosAtivos}
                                                    onChange={() => alternarUsuario(u.id)}
                                                />
                                                {u.nome} · {u.funcao ?? '—'}
                                                {u.estadoBloqueio === 'bloqueado' && (
                                                    <SufixoBloqueado> (bloqueado)</SufixoBloqueado>
                                                )}
                                            </LinhaUsuario>
                                        ))}
                                    </CaixaDestinatarios>
                                )}
                                <ContadorSelecionados>{idsSelecionados.length} selecionados</ContadorSelecionados>
                            </CampoGrupo>

                            <CampoGrupo>
                                <Rotulo htmlFor="assunto">Assunto</Rotulo>
                                <Campo
                                    id="assunto"
                                    value={assunto}
                                    maxLength={LIMITE_ASSUNTO}
                                    onChange={(e) => setAssunto(e.target.value)}
                                    placeholder="Ex.: Atualização de acesso"
                                />
                            </CampoGrupo>

                            <CampoGrupo>
                                <Rotulo htmlFor="mensagem">Mensagem</Rotulo>
                                <TextArea
                                    id="mensagem"
                                    value={mensagem}
                                    maxLength={LIMITE_MENSAGEM}
                                    onChange={(e) => setMensagem(e.target.value.slice(0, LIMITE_MENSAGEM))}
                                    placeholder="Escreva a mensagem que o usuário receberá..."
                                />
                                <ContadorCaracteres>{mensagem.length} / {LIMITE_MENSAGEM} caracteres</ContadorCaracteres>
                            </CampoGrupo>

                            {erroForm && <MensagemErro>{erroForm}</MensagemErro>}

                            <LinhaBotoes style={{ marginTop: '0.5rem' }}>
                                <BotaoSecundario type="button" onClick={limparFormulario}>
                                    Limpar
                                </BotaoSecundario>
                                <BotaoPrimario
                                    type="button"
                                    style={{ flex: 1 }}
                                    disabled={enviando}
                                    aria-disabled={!temDestinatario || !temMensagem}
                                    onClick={enviar}
                                >
                                    <IconeEnviar tamanho={16} />
                                    {enviando ? 'Enviando...' : 'Enviar notificação'}
                                </BotaoPrimario>
                            </LinhaBotoes>
                        </>
                    )}
                </Cartao>

                <Cartao>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.1rem' }}>
                        <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--pl-navy)' }}>
                            Enviadas
                        </h2>
                        <Pill>{enviados.length} envios</Pill>
                    </div>

                    {enviados.length === 0 ? (
                        <EmptyState
                            icon={<IconeSino tamanho={26} />}
                            title="Nenhuma notificação enviada nesta sessão."
                        />
                    ) : (
                        enviados.map((item, indice) => (
                            <ItemEnviado key={`${item.hora}-${indice}`}>
                                <CabecalhoItemEnviado>
                                    <BadgeDestinatario>{item.para}</BadgeDestinatario>
                                    <HoraEnvio>{item.hora}</HoraEnvio>
                                </CabecalhoItemEnviado>
                                <AssuntoEnviado>{item.assunto}</AssuntoEnviado>
                                <CorpoEnviado>{item.mensagem}</CorpoEnviado>
                            </ItemEnviado>
                        ))
                    )}
                </Cartao>
            </Grid>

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

export default AdminNotificacoes;
