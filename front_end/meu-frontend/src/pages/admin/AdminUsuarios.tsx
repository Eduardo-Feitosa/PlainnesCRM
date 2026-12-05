import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { IconeBusca, IconeOlho, IconeCadeado, IconeSino, IconeEnviar, IconeUsuarios } from '../../components/ui/icones';
import {
    listarUsuariosAdmin,
    detalharUsuarioAdmin,
    bloquearUsuarioAdmin,
    desbloquearUsuarioAdmin,
    notificarUsuariosAdmin,
} from '../../services/admin';
import type { UsuarioAdmin, DetalheUsuarioAdmin, ResumoAdmin, FiltroStatus, AcaoSessao } from '../../types/admin';
import type { ErroApi } from '../../services/vendas';
import { useAuth } from '../../contexts/AuthContext';

const SearchBar = styled.div`
  position: relative;
  width: 100%;
  max-width: 320px;
  min-width: 220px;

  & > svg {
    position: absolute;
    top: 50%;
    left: 15px;
    transform: translateY(-50%);
    color: var(--pl-muted);
    pointer-events: none;
  }

  & > input {
    width: 100%;
    height: 2.75rem;
    padding-left: 2.6rem;
    padding-right: 1rem;
    background-color: var(--pl-canvas);
    border: 1px solid var(--pl-line);
    border-radius: 0.7rem;
    font-size: 0.875rem;
    font-family: 'Inter', sans-serif;
    color: var(--pl-navy);
    outline: none;
    transition: all 0.15s ease;

    &::placeholder { color: var(--pl-muted); }

    &:focus {
      background-color: #fff;
      border-color: var(--pl-blue);
    }
  }
`;

const SelectStatus = styled.select`
  height: 2.75rem;
  padding: 0 1rem;
  border-radius: 0.7rem;
  border: 1px solid var(--pl-line);
  background-color: #fff;
  font-size: 0.875rem;
  font-family: 'Inter', sans-serif;
  color: var(--pl-navy);
  cursor: pointer;
  &:focus { outline: none; border-color: var(--pl-blue); }
`;

const GradeResumo = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 1rem;
`;

const CardResumo = styled(Cartao)`
  padding: 1.25rem 1.4rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
`;

const RotuloResumo = styled.span`
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--pl-muted);
`;

const ValorResumo = styled.strong<{ $cor?: string }>`
  font-size: 1.9rem;
  font-weight: 800;
  color: ${({ $cor }) => $cor || 'var(--pl-navy)'};
`;

const DicaResumo = styled.span`
  font-size: 0.78rem;
  color: var(--pl-muted);
`;

const CabecalhoCartao = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 1.1rem;
`;

const TituloCartao = styled.h2`
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--pl-navy);
  font-family: 'Inter', sans-serif;
`;

const RolagemTabela = styled.div`
  overflow-x: auto;
`;

const Tabela = styled.table`
  width: 100%;
  min-width: 56rem;
  border-collapse: collapse;
`;

const Th = styled.th`
  text-align: left;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--pl-muted);
  padding: 0 0.75rem 0.75rem;
  border-bottom: 1px solid var(--pl-line);
  &:last-child { text-align: right; }
`;

const Td = styled.td`
  padding: 1rem 0.75rem;
  border-bottom: 1px solid var(--pl-line);
  font-size: 0.875rem;
  color: var(--pl-navy);
  vertical-align: middle;
  &:last-child { text-align: right; }
`;

const LinhaUsuario = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
`;

const Avatar = styled.span<{ $cor: string }>`
  width: 2.4rem;
  height: 2.4rem;
  border-radius: 50%;
  background-color: ${({ $cor }) => $cor};
  color: #fff;
  font-size: 0.78rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

const Nome = styled.p`
  margin: 0;
  font-weight: 700;
  font-size: 0.875rem;
  color: var(--pl-navy);
`;

const Codigo = styled.p`
  margin: 0;
  font-size: 0.78rem;
  color: var(--pl-muted);
`;

const Email = styled.p`
  margin: 0;
  font-size: 0.82rem;
  color: var(--pl-navy-soft);
`;

const Telefone = styled.p`
  margin: 0;
  font-size: 0.78rem;
  color: var(--pl-muted);
`;

const BadgePerfil = styled.span`
  display: inline-block;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--pl-blue);
  background-color: var(--pl-blue-soft);
  padding: 0.3rem 0.7rem;
  border-radius: 0.5rem;
`;

const Acoes = styled.div`
  display: inline-flex;
  gap: 0.5rem;
  align-items: center;
`;

const BotaoAcaoIcone = styled.button`
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.6rem;
  border: 1px solid var(--pl-line);
  background-color: #fff;
  color: var(--pl-blue);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.15s ease;
  &:hover { background-color: var(--pl-blue-soft); }
`;

const BotaoBloqueio = styled.button<{ $bloqueado: boolean }>`
  height: 2.25rem;
  padding: 0 0.8rem;
  border-radius: 0.6rem;
  font-size: 0.78rem;
  font-weight: 700;
  font-family: 'Inter', sans-serif;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  cursor: pointer;
  border: 1px solid ${({ $bloqueado }) => ($bloqueado ? CORES_ESTADO.okForte : CORES_ESTADO.erroForte)};
  background-color: ${({ $bloqueado }) => ($bloqueado ? CORES_ESTADO.okFundo : CORES_ESTADO.erroFundo)};
  color: ${({ $bloqueado }) => ($bloqueado ? CORES_ESTADO.ok : CORES_ESTADO.erro)};
`;

const ListaHistorico = styled.div`
  display: flex;
  flex-direction: column;
`;

const ItemHistorico = styled.div`
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--pl-line);
  font-size: 0.875rem;
  color: var(--pl-navy);
  &:last-child { border-bottom: none; }
`;

const Bolinha = styled.span<{ $cor: string }>`
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 50%;
  background-color: ${({ $cor }) => $cor};
  flex-shrink: 0;
`;

const TextoHistorico = styled.span`
  flex: 1;
`;

const HoraHistorico = styled.span`
  font-size: 0.78rem;
  color: var(--pl-muted);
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

const corAcao = (cor: AcaoSessao['cor']) =>
    cor === 'bloqueio' ? CORES_ESTADO.erroForte : cor === 'desbloqueio' ? CORES_ESTADO.okForte : CORES_ESTADO.avisoForte;

const LIMITE_MENSAGEM = 500;

const AdminUsuarios: React.FC = () =>
{
    const { usuario: usuarioLogado } = useAuth();

    const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([]);
    const [resumo, setResumo] = useState<ResumoAdmin>({ total: 0, ativas: 0, bloqueadas: 0 });
    const [busca, setBusca] = useState('');
    const [status, setStatus] = useState<FiltroStatus>('todos');
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');

    const [modal, setModal] = useState<null | 'detalhe' | 'bloquear' | 'notificar'>(null);
    const [selecionado, setSelecionado] = useState<DetalheUsuarioAdmin | null>(null);
    const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);

    const [alvoBloqueioId, setAlvoBloqueioId] = useState<number | null>(null);
    const [motivoBloqueio, setMotivoBloqueio] = useState('');
    const [enviandoBloqueio, setEnviandoBloqueio] = useState(false);

    const [alvosNotificacao, setAlvosNotificacao] = useState<number[]>([]);
    const [assuntoNotificacao, setAssuntoNotificacao] = useState('');
    const [mensagemNotificacao, setMensagemNotificacao] = useState('');
    const [enviandoNotificacao, setEnviandoNotificacao] = useState(false);

    const [erroModal, setErroModal] = useState('');

    const [acoes, setAcoes] = useState<AcaoSessao[]>([]);
    const [notificacoesEnviadas, setNotificacoesEnviadas] = useState(0);
    const [toast, setToast] = useState('');
    const [toastVariante, setToastVariante] = useState<ToastVariant>('success');

    const detalheEmAndamentoRef = useRef<{ cancelado: boolean } | null>(null);

    useEffect(() => () => { if (detalheEmAndamentoRef.current) detalheEmAndamentoRef.current.cancelado = true; }, []);

    const carregarUsuarios = useCallback(async () =>
    {
        setCarregando(true);
        setErro('');
        try
        {
            const resposta = await listarUsuariosAdmin(busca, status);
            setUsuarios(resposta.usuarios);
            setResumo(resposta.resumo);
        }
        catch (erroApi)
        {
            setErro((erroApi as ErroApi)?.erro || 'Falha ao listar usuários.');
        }
        finally
        {
            setCarregando(false);
        }
    }, [busca, status]);

    useEffect(() =>
    {
        const temporizador = setTimeout(() => { carregarUsuarios(); }, 300);
        return () => clearTimeout(temporizador);
    }, [carregarUsuarios]);

    const mostrarToast = (mensagem: string, variante: ToastVariant = 'success') =>
    {
        setToastVariante(variante);
        setToast(mensagem);
    };

    const registrarAcao = (texto: string, cor: AcaoSessao['cor']) =>
        setAcoes((atual) => [
            { texto, cor, hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) },
            ...atual,
        ].slice(0, 6));

    const fecharModal = () =>
    {
        if (detalheEmAndamentoRef.current) detalheEmAndamentoRef.current.cancelado = true;
        setModal(null);
        setSelecionado(null);
        setAlvoBloqueioId(null);
        setErroModal('');
    };

    const abrirDetalhe = (id: number) =>
    {
        setModal('detalhe');
        setCarregandoDetalhe(true);
        setErroModal('');

        const controle = { cancelado: false };
        detalheEmAndamentoRef.current = controle;

        (async () =>
        {
            try
            {
                const detalhe = await detalharUsuarioAdmin(id);
                if (!controle.cancelado) setSelecionado(detalhe);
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

    const abrirBloqueio = (id: number) =>
    {
        setAlvoBloqueioId(id);
        setMotivoBloqueio('Bloqueio manual pelo administrador');
        setErroModal('');
        setModal('bloquear');
    };

    const abrirNotificar = (ids: number[]) =>
    {
        setAlvosNotificacao(ids);
        setAssuntoNotificacao('');
        setMensagemNotificacao('');
        setErroModal('');
        setModal('notificar');
    };

    const nomeDoUsuario = (id: number | null): string =>
    {
        if (id === null) return '';
        if (selecionado?.id === id) return selecionado.nome;
        return usuarios.find((u) => u.id === id)?.nome ?? '';
    };

    const confirmarBloqueio = async () =>
    {
        if (alvoBloqueioId === null || !motivoBloqueio.trim()) return;
        setEnviandoBloqueio(true);
        setErroModal('');
        try
        {
            const nome = nomeDoUsuario(alvoBloqueioId);
            await bloquearUsuarioAdmin(alvoBloqueioId, motivoBloqueio.trim());
            await carregarUsuarios();
            registrarAcao(`${nome} foi bloqueado.`, 'bloqueio');
            mostrarToast(`${nome} foi bloqueado.`);
            fecharModal();
        }
        catch (erroApi)
        {
            setErroModal((erroApi as ErroApi)?.erro || 'Falha ao bloquear a conta.');
        }
        finally
        {
            setEnviandoBloqueio(false);
        }
    };

    const desbloquear = async (id: number) =>
    {
        const nome = nomeDoUsuario(id);
        try
        {
            await desbloquearUsuarioAdmin(id);
            await carregarUsuarios();
            registrarAcao(`${nome} foi desbloqueado.`, 'desbloqueio');
            mostrarToast(`${nome} foi desbloqueado.`);
            if (modal === 'detalhe') fecharModal();
        }
        catch (erroApi)
        {
            mostrarToast((erroApi as ErroApi)?.erro || 'Falha ao desbloquear a conta.', 'error');
        }
    };

    const confirmarNotificacao = async () =>
    {
        if (!mensagemNotificacao.trim() || alvosNotificacao.length === 0) return;
        setEnviandoNotificacao(true);
        setErroModal('');
        try
        {
            const enviadas = await notificarUsuariosAdmin(alvosNotificacao, assuntoNotificacao.trim(), mensagemNotificacao.trim());
            const alvo = alvosNotificacao.length > 1 ? 'usuários ativos' : nomeDoUsuario(alvosNotificacao[0]);
            setNotificacoesEnviadas((atual) => atual + enviadas);
            registrarAcao(`Notificação enviada para ${alvo}.`, 'notificacao');
            mostrarToast(`Notificação enviada para ${alvo}.`);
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

    const usuariosAtivosVisiveis = usuarios.filter((u) => u.estadoBloqueio === 'desbloqueado');

    const descreverFiltroAtivo = () =>
    {
        const partes: string[] = [];
        if (busca.trim()) partes.push(`busca "${busca.trim()}"`);
        if (status !== 'todos') partes.push(`status "${status === 'ativo' ? 'Ativos' : 'Bloqueados'}"`);
        return partes.length > 0 ? ` Considerando o filtro atual (${partes.join(', ')}).` : '';
    };

    const notificarAtivos = () =>
    {
        abrirNotificar(usuariosAtivosVisiveis.map((u) => u.id));
    };

    const alternarBloqueioNoDetalhe = () =>
    {
        if (!selecionado) return;
        if (selecionado.estadoBloqueio === 'bloqueado')
        {
            desbloquear(selecionado.id);
            return;
        }
        const id = selecionado.id;
        fecharModal();
        abrirBloqueio(id);
    };

    const notificarNoDetalhe = () =>
    {
        if (!selecionado) return;
        const id = selecionado.id;
        fecharModal();
        abrirNotificar([id]);
    };

    return (
        <>
            <PageHeader
                eyebrow="ADMINISTRAÇÃO"
                title="Usuários"
                subtitle="Visualize, bloqueie e notifique as contas do sistema."
                actions={
                    <>
                        <SearchBar>
                            <IconeBusca tamanho={16} />
                            <input
                                type="search"
                                placeholder="Buscar por nome, e-mail ou código..."
                                value={busca}
                                onChange={(e) => setBusca(e.target.value)}
                            />
                        </SearchBar>
                        <SelectStatus value={status} onChange={(e) => setStatus(e.target.value as FiltroStatus)}>
                            <option value="todos">Status: Todos</option>
                            <option value="ativo">Ativos</option>
                            <option value="bloqueado">Bloqueados</option>
                        </SelectStatus>
                        <BotaoPrimario type="button" onClick={notificarAtivos} disabled={usuariosAtivosVisiveis.length === 0}>
                            <IconeSino tamanho={16} />
                            Notificar ativos
                        </BotaoPrimario>
                    </>
                }
            />

            {erro ? (
                <Cartao>
                    <EmptyState
                        icon={<IconeUsuarios tamanho={22} />}
                        title="Não foi possível carregar os usuários"
                        description={erro}
                    />
                </Cartao>
            ) : (
                <>
                    <GradeResumo>
                        <CardResumo>
                            <RotuloResumo>Contas totais</RotuloResumo>
                            <ValorResumo>{resumo.total}</ValorResumo>
                            <DicaResumo>cadastradas no sistema</DicaResumo>
                        </CardResumo>
                        <CardResumo>
                            <RotuloResumo>Ativas</RotuloResumo>
                            <ValorResumo $cor={CORES_ESTADO.ok}>{resumo.ativas}</ValorResumo>
                            <DicaResumo>com acesso liberado</DicaResumo>
                        </CardResumo>
                        <CardResumo>
                            <RotuloResumo>Bloqueadas</RotuloResumo>
                            <ValorResumo $cor={CORES_ESTADO.erro}>{resumo.bloqueadas}</ValorResumo>
                            <DicaResumo>acesso suspenso</DicaResumo>
                        </CardResumo>
                        <CardResumo>
                            <RotuloResumo>Notificações</RotuloResumo>
                            <ValorResumo $cor="var(--pl-blue)">{notificacoesEnviadas}</ValorResumo>
                            <DicaResumo>enviadas nesta sessão</DicaResumo>
                        </CardResumo>
                    </GradeResumo>

                    <Cartao>
                        <CabecalhoCartao>
                            <TituloCartao>Contas do sistema</TituloCartao>
                            <Pill>Total de usuários: {resumo.total}</Pill>
                        </CabecalhoCartao>

                        <RolagemTabela>
                            <Tabela>
                                <thead>
                                    <tr>
                                        <Th>Usuário</Th>
                                        <Th>Contato</Th>
                                        <Th>Perfil</Th>
                                        <Th>Status</Th>
                                        <Th>Ações</Th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {carregando ? (
                                        <tr>
                                            <Td colSpan={5} style={{ textAlign: 'center', color: 'var(--pl-muted)' }}>
                                                Carregando usuários...
                                            </Td>
                                        </tr>
                                    ) : usuarios.length === 0 ? (
                                        <tr>
                                            <Td colSpan={5}>
                                                <EmptyState
                                                    icon={<IconeUsuarios tamanho={22} />}
                                                    title="Nenhum usuário encontrado"
                                                    description="Nenhum usuário encontrado para esse filtro."
                                                />
                                            </Td>
                                        </tr>
                                    ) : (
                                        usuarios.map((usuario) =>
                                        {
                                            const bloqueado = usuario.estadoBloqueio === 'bloqueado';
                                            const ehProprioUsuario = String(usuarioLogado?.id ?? '') === String(usuario.id);
                                            const ehOutroAdmin = usuario.role === 'admin' && !ehProprioUsuario;
                                            const motivoDesabilitado = ehProprioUsuario
                                                ? 'Você não pode bloquear a própria conta'
                                                : ehOutroAdmin
                                                    ? 'Não é possível bloquear outro administrador'
                                                    : undefined;
                                            return (
                                                <tr key={usuario.id}>
                                                    <Td>
                                                        <LinhaUsuario>
                                                            <Avatar $cor={corAvatar(usuario.id)}>{iniciais(usuario.nome)}</Avatar>
                                                            <div>
                                                                <Nome>{usuario.nome}</Nome>
                                                                <Codigo>Código: {usuario.codigo ?? '—'}</Codigo>
                                                            </div>
                                                        </LinhaUsuario>
                                                    </Td>
                                                    <Td>
                                                        <Email>{usuario.email}</Email>
                                                        <Telefone>{usuario.telefone ?? '—'}</Telefone>
                                                    </Td>
                                                    <Td><BadgePerfil>{usuario.funcao ?? '—'}</BadgePerfil></Td>
                                                    <Td>
                                                        <StatusChip label={bloqueado ? 'Bloqueado' : 'Ativo'} />
                                                    </Td>
                                                    <Td>
                                                        <Acoes>
                                                            <BotaoAcaoIcone type="button" title="Ver detalhes" onClick={() => abrirDetalhe(usuario.id)}>
                                                                <IconeOlho tamanho={16} />
                                                            </BotaoAcaoIcone>
                                                            <BotaoAcaoIcone type="button" title="Notificar" onClick={() => abrirNotificar([usuario.id])}>
                                                                <IconeSino tamanho={16} />
                                                            </BotaoAcaoIcone>
                                                            <BotaoBloqueio
                                                                type="button"
                                                                $bloqueado={bloqueado}
                                                                disabled={!bloqueado && !!motivoDesabilitado}
                                                                title={!bloqueado ? motivoDesabilitado : undefined}
                                                                onClick={() => (bloqueado ? desbloquear(usuario.id) : abrirBloqueio(usuario.id))}
                                                            >
                                                                <IconeCadeado tamanho={14} />
                                                                {bloqueado ? 'Desbloquear' : 'Bloquear'}
                                                            </BotaoBloqueio>
                                                        </Acoes>
                                                    </Td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </Tabela>
                        </RolagemTabela>
                    </Cartao>

                    <Cartao>
                        <CabecalhoCartao>
                            <TituloCartao>Histórico de ações</TituloCartao>
                        </CabecalhoCartao>
                        {acoes.length === 0 ? (
                            <EmptyState title="Nenhuma ação registrada nesta sessão." />
                        ) : (
                            <ListaHistorico>
                                {acoes.map((acao, indice) => (
                                    <ItemHistorico key={`${acao.hora}-${indice}`}>
                                        <Bolinha $cor={corAcao(acao.cor)} />
                                        <TextoHistorico>{acao.texto}</TextoHistorico>
                                        <HoraHistorico>{acao.hora}</HoraHistorico>
                                    </ItemHistorico>
                                ))}
                            </ListaHistorico>
                        )}
                    </Cartao>
                </>
            )}

            {modal === 'detalhe' && (
                <Overlay onClick={fecharModal}>
                    <Modal onClick={(e) => e.stopPropagation()}>
                        <CabecalhoModal>
                            {selecionado ? (
                                <IdentificacaoModal>
                                    <Avatar $cor={corAvatar(selecionado.id)} style={{ width: '3.2rem', height: '3.2rem', fontSize: '1rem' }}>
                                        {iniciais(selecionado.nome)}
                                    </Avatar>
                                    <div>
                                        <TituloModal>{selecionado.nome}</TituloModal>
                                        <SubtituloModal>{selecionado.funcao ?? '—'} · Código {selecionado.codigo ?? '—'}</SubtituloModal>
                                    </div>
                                </IdentificacaoModal>
                            ) : (
                                <TituloModal>Detalhes do usuário</TituloModal>
                            )}
                            <FecharModal type="button" onClick={fecharModal} aria-label="Fechar">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </FecharModal>
                        </CabecalhoModal>

                        {carregandoDetalhe && <p style={{ color: 'var(--pl-muted)', fontSize: '0.875rem' }}>Carregando...</p>}
                        {erroModal && <MensagemErro>{erroModal}</MensagemErro>}

                        {selecionado && !carregandoDetalhe && (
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
                                        <ValorPar>{selecionado.equipe ?? '—'}</ValorPar>
                                    </ParLinha>
                                    <ParLinha>
                                        <RotuloPar>Cadastrado em</RotuloPar>
                                        <ValorPar>{selecionado.dataCadastro ?? '—'}</ValorPar>
                                    </ParLinha>
                                    <ParLinha>
                                        <RotuloPar>Status</RotuloPar>
                                        <StatusChip label={selecionado.estadoBloqueio === 'bloqueado' ? 'Bloqueado' : 'Ativo'} />
                                    </ParLinha>
                                    {selecionado.estadoBloqueio === 'bloqueado' && selecionado.motivoBloqueio && (
                                        <ParLinha>
                                            <RotuloPar>Motivo do bloqueio</RotuloPar>
                                            <ValorPar>{selecionado.motivoBloqueio}</ValorPar>
                                        </ParLinha>
                                    )}
                                </ListaPares>

                                <RodapeModal>
                                    <BotaoSecundario type="button" onClick={notificarNoDetalhe}>
                                        <IconeSino tamanho={16} />
                                        Notificar
                                    </BotaoSecundario>
                                    <BotaoBloqueio
                                        type="button"
                                        $bloqueado={selecionado.estadoBloqueio === 'bloqueado'}
                                        style={{ height: '2.75rem', padding: '0 1.25rem', fontSize: '0.875rem' }}
                                        onClick={alternarBloqueioNoDetalhe}
                                    >
                                        <IconeCadeado tamanho={16} />
                                        {selecionado.estadoBloqueio === 'bloqueado' ? 'Desbloquear' : 'Bloquear'}
                                    </BotaoBloqueio>
                                </RodapeModal>
                            </>
                        )}
                    </Modal>
                </Overlay>
            )}

            {modal === 'bloquear' && (
                <Overlay onClick={fecharModal}>
                    <Modal onClick={(e) => e.stopPropagation()}>
                        <CabecalhoModal>
                            <div>
                                <TituloModal>Bloquear usuário</TituloModal>
                                <SubtituloModal>{nomeDoUsuario(alvoBloqueioId)} perderá o acesso ao sistema.</SubtituloModal>
                            </div>
                            <FecharModal type="button" onClick={fecharModal} aria-label="Fechar">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </FecharModal>
                        </CabecalhoModal>

                        <CampoGrupo>
                            <Rotulo htmlFor="motivo-bloqueio">Motivo</Rotulo>
                            <TextArea
                                id="motivo-bloqueio"
                                value={motivoBloqueio}
                                onChange={(e) => setMotivoBloqueio(e.target.value)}
                                placeholder="Descreva o motivo do bloqueio"
                            />
                        </CampoGrupo>

                        {erroModal && <MensagemErro>{erroModal}</MensagemErro>}

                        <RodapeModal>
                            <BotaoSecundario type="button" onClick={fecharModal}>Cancelar</BotaoSecundario>
                            <BotaoPrimario
                                type="button"
                                onClick={confirmarBloqueio}
                                disabled={enviandoBloqueio || !motivoBloqueio.trim()}
                            >
                                {enviandoBloqueio ? 'Bloqueando...' : 'Confirmar bloqueio'}
                            </BotaoPrimario>
                        </RodapeModal>
                    </Modal>
                </Overlay>
            )}

            {modal === 'notificar' && (
                <Overlay onClick={fecharModal}>
                    <Modal onClick={(e) => e.stopPropagation()}>
                        <CabecalhoModal>
                            <div>
                                <TituloModal>{alvosNotificacao.length > 1 ? 'Notificar usuários ativos' : 'Notificar usuário'}</TituloModal>
                                <SubtituloModal>
                                    {alvosNotificacao.length > 1
                                        ? `${alvosNotificacao.length} usuário(s) ativo(s) receberão esta mensagem.${descreverFiltroAtivo()}`
                                        : nomeDoUsuario(alvosNotificacao[0])}
                                </SubtituloModal>
                            </div>
                            <FecharModal type="button" onClick={fecharModal} aria-label="Fechar">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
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

export default AdminUsuarios;
