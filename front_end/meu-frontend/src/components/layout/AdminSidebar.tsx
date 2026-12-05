import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useAuth } from '../../contexts/AuthContext';
import { IconeUsuarios, IconeCadeado, IconeSino, IconeConfiguracoes, IconeSair } from '../ui/icones';
import { iniciais } from '../admin/adminUI';

const Nav = styled.nav`
  flex: 0 0 252px;
  background: var(--pl-navy);
  display: flex;
  flex-direction: column;
  min-height: 100vh;
`;

const Marca = styled.div`
  padding: 1.2rem 1.5rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
  font-size: 1.25rem;
  font-weight: 800;
  color: #fff;
  span { color: var(--pl-coral); }
`;

const BlocoUsuario = styled.div`
  padding: 1.2rem 1.5rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
  display: flex;
  align-items: center;
  gap: 0.75rem;
`;

const Avatar = styled.span`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--pl-blue);
  color: #fff;
  font-size: 0.8rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

const RotuloSecao = styled.p`
  margin: 0;
  padding: 1.4rem 0.75rem 0.6rem;
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  color: rgba(255, 255, 255, 0.4);
`;

const Item = styled(NavLink)`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  border-radius: 0.7rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.72);
  text-decoration: none;
  &.active { background: var(--pl-blue); color: #fff; font-weight: 700; }
  &:hover:not(.active) { background: rgba(255, 255, 255, 0.06); color: #fff; }
`;

const ItemBotao = styled.button`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  border: none;
  border-radius: 0.7rem;
  background: none;
  font-size: 0.875rem;
  font-weight: 500;
  font-family: inherit;
  color: rgba(255, 255, 255, 0.72);
  text-align: left;
  cursor: pointer;
  &:hover { background: rgba(255, 255, 255, 0.06); color: #fff; }
`;

const Lista = styled.div`
  padding: 0 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const Rodape = styled.div`
  margin-top: auto;
  padding: 0.75rem;
  border-top: 1px solid rgba(255, 255, 255, 0.07);
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const AdminSidebar: React.FC = () =>
{
    const { usuario, logout } = useAuth();
    const navigate = useNavigate();

    const sair = () =>
    {
        logout();
        navigate('/login', { replace: true });
    };

    return (
        <Nav>
            <Marca>Plainness<span>CRM</span></Marca>

            <BlocoUsuario>
                <Avatar>{iniciais(usuario?.nome || 'Admin')}</Avatar>
                <div>
                    <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: '#fff' }}>{usuario?.nome}</p>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.6)' }}>administrador</p>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.6)' }}>
                        Código: <strong style={{ color: '#fff' }}>{usuario?.codigo ?? '—'}</strong>
                    </p>
                </div>
            </BlocoUsuario>

            <RotuloSecao>ADMINISTRAÇÃO</RotuloSecao>
            <Lista>
                <Item to="/admin/usuarios"><IconeUsuarios tamanho={18} />Usuários</Item>
                <Item to="/admin/bloqueios"><IconeCadeado tamanho={18} />Bloqueios</Item>
                <Item to="/admin/notificacoes"><IconeSino tamanho={18} />Notificações</Item>
            </Lista>

            <Rodape>
                <Item to="/configuracoes"><IconeConfiguracoes tamanho={18} />Configurações</Item>
                <ItemBotao type="button" onClick={sair}>
                    <IconeSair tamanho={18} />Sair
                </ItemBotao>
            </Rodape>
        </Nav>
    );
};

export default AdminSidebar;
