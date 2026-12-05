import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useAuth } from '../../contexts/AuthContext';
import { IconeBusca, IconeSino } from '../ui/icones';
import AdminSidebar from './AdminSidebar';
import { AreaAdmin, Conteudo, iniciais } from '../admin/adminUI';

const Coluna = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
`;

const Header = styled.header`
  background: #fff;
  padding: 1rem 2rem;
  border-bottom: 1px solid var(--pl-line);
  display: flex;
  align-items: center;
  gap: 1.25rem;
`;

const CaixaBusca = styled.div`
  flex: 1;
  max-width: 520px;
  position: relative;
  svg { position: absolute; left: 15px; top: 50%; transform: translateY(-50%); color: var(--pl-muted); }
`;

const InputBusca = styled.input`
  width: 100%;
  height: 44px;
  padding: 0 14px 0 44px;
  border-radius: 0.75rem;
  border: 1px solid var(--pl-line);
  background: var(--pl-canvas);
  font-size: 0.875rem;
  font-family: inherit;
  color: var(--pl-navy);
  &:focus { outline: none; border-color: var(--pl-blue); background: #fff; }
  &::placeholder { color: var(--pl-muted); }
  &:disabled { cursor: default; }
`;

const BotaoIcone = styled.button`
  width: 42px;
  height: 42px;
  border: 1px solid var(--pl-line);
  border-radius: 0.7rem;
  background: #fff;
  color: var(--pl-navy);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  &:hover { background: var(--pl-canvas); }
`;

const Badge = styled.span`
  position: absolute;
  top: 9px;
  right: 10px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--pl-coral-dark);
  border: 2px solid #fff;
`;

const Perfil = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
`;

const AvatarAdmin = styled.span`
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--pl-navy);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
`;

interface PropsAdminLayout {
  busca?: string;
  aoBuscar?: (valor: string) => void;
}

const AdminLayout: React.FC<PropsAdminLayout> = ({ busca, aoBuscar }) =>
{
    const { usuario } = useAuth();
    const navigate = useNavigate();

    return (
        <AreaAdmin>
            <AdminSidebar />
            <Coluna>
                <Header>
                    <CaixaBusca>
                        <IconeBusca tamanho={17} />
                        <InputBusca
                            value={busca ?? ''}
                            onChange={(e) => aoBuscar?.(e.target.value)}
                            disabled={!aoBuscar}
                            placeholder="Buscar usuário por nome, e-mail ou código..."
                        />
                    </CaixaBusca>

                    <BotaoIcone type="button" onClick={() => navigate('/admin/notificacoes')} aria-label="Notificações">
                        <IconeSino tamanho={18} />
                        <Badge />
                    </BotaoIcone>

                    <Perfil>
                        <AvatarAdmin>{iniciais(usuario?.nome || 'Admin')}</AvatarAdmin>
                        <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{usuario?.nome}</span>
                    </Perfil>
                </Header>

                <Conteudo>
                    <Outlet />
                </Conteudo>
            </Coluna>
        </AreaAdmin>
    );
};

export default AdminLayout;
