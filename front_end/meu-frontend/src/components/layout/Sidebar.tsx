import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useAuth } from '../../contexts/AuthContext';
import {
    IconeDashboard,
    IconeClientes,
    IconeProdutos,
    IconeVendas,
    IconeTarefas,
    IconeEquipes,
    IconeColaboradores,
    IconeRelatorios,
    IconeConfiguracoes,
    IconeSair,
} from '../ui/icones';

const SidebarWrapper = styled.nav<{ $collapsed: boolean }>`
  width: 252px;
  background-color: var(--pl-navy);
  color: #fff;
  position: fixed;
  inset: 0 auto 0 0;
  display: flex;
  flex-direction: column;
  z-index: 1040;
  transition: transform 0.25s ease;
  height: 100vh;
  overflow-y: auto;
  transform: ${({ $collapsed }) => ($collapsed ? 'translateX(-100%)' : 'translateX(0)')};

  @media (max-width: 991.98px) {
    width: 280px;
  }
`;

const Brand = styled.div`
  padding: 1.2rem 1.5rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
`;

const BrandText = styled.div`
  font-size: calc(1.15rem + 2px);
  font-weight: 800;
  color: #fff;
  font-family: 'Inter', sans-serif;
  letter-spacing: -0.01em;

  span {
    color: var(--pl-coral);
  }
`;

const UserSection = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
`;

const Avatar = styled.span<{ $bg?: string }>`
  width: 38px;
  height: 38px;
  border-radius: 999px;
  background-color: ${({ $bg }) => $bg || 'var(--pl-blue)'};
  color: #fff;
  font-size: calc(0.8rem + 2px);
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-family: 'Inter', sans-serif;
`;

const UserInfo = styled.div`
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const UserName = styled.div`
  font-weight: 600;
  color: #fff;
  font-size: calc(0.9rem + 2px);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const UserRole = styled.div`
  font-size: calc(0.75rem + 2px);
  color: rgba(255, 255, 255, 0.6);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const UserCode = styled.div`
  font-size: calc(0.7rem + 2px);
  color: rgba(255, 255, 255, 0.5);
  margin-top: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: 'Inter', sans-serif;

  strong {
    color: #fff;
  }
`;

const NavSection = styled.div`
  font-size: 0.68rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.4);
  padding: 1.1rem 1.5rem 0.4rem;
  font-weight: 700;
  font-family: 'Inter', sans-serif;
`;

const MenuWrapper = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: 0.5rem 0;
`;

const NavBase = styled.div<{ $active?: boolean; $danger?: boolean }>`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.65rem 0.9rem;
  margin: 0.15rem 0.75rem;
  border-radius: 0.75rem;
  color: ${({ $active, $danger }) =>
    $active ? '#fff' : $danger ? 'rgba(255,255,255,0.72)' : 'rgba(255, 255, 255, 0.72)'};
  font-size: 0.9rem;
  font-weight: ${({ $active }) => ($active ? 600 : 500)};
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease;
  font-family: 'Inter', sans-serif;
  cursor: pointer;
  border: none;
  background: ${({ $active }) => ($active ? 'var(--pl-blue)' : 'transparent')};
  width: calc(100% - 1.5rem);
  text-align: left;

  &:hover {
    background-color: ${({ $active }) => ($active ? 'var(--pl-blue)' : 'rgba(255, 255, 255, 0.08)')};
    color: #fff;
  }
`;

const NavLinkStyled = styled(NavBase).attrs(() => ({ as: NavLink }))`
  &.active {
    background-color: var(--pl-blue);
    color: #fff;
    font-weight: 600;
  }
`;

const NavSvg = styled.span`
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.82);
  transition: color 0.15s ease;

  svg {
    width: 100%;
    height: 100%;
    display: block;
  }

  .active &,
  &:hover {
    color: #ffffff;
  }
`;

const NavButton = styled(NavBase).attrs(() => ({ as: 'button', type: 'button' }))`
  &:focus-visible {
    outline: 2px solid var(--pl-blue);
    outline-offset: 2px;
  }
`;

const Footer = styled.div`
  padding: 0.75rem 0;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  margin-top: auto;
`;

function initials(nome: string): string {
  if (!nome) return '?';
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

interface SidebarProps {
  collapsed: boolean;
  onNavigate?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onNavigate }) => {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <SidebarWrapper $collapsed={collapsed} aria-label="Navegação principal">
      <Brand>
        <BrandText>
          Plainness<span>CRM</span>
        </BrandText>
      </Brand>

      {usuario && (
        <UserSection>
          <Avatar $bg="var(--pl-blue)">{initials(usuario.nome)}</Avatar>
          <UserInfo>
            <UserName>{usuario.nome}</UserName>
            <UserRole>{usuario.funcao || 'Usuário'}</UserRole>
            {usuario.codigo && (
              <UserCode>Código: <strong>{usuario.codigo}</strong></UserCode>
            )}
          </UserInfo>
        </UserSection>
      )}

      <NavSection>Menu</NavSection>
      <MenuWrapper>
        <NavLinkStyled to="/dashboard" end onClick={onNavigate}>
          <NavSvg><IconeDashboard /></NavSvg>
          Dashboard
        </NavLinkStyled>
        <NavLinkStyled to="/clientes" onClick={onNavigate}>
          <NavSvg><IconeClientes /></NavSvg>
          Clientes
        </NavLinkStyled>
        <NavLinkStyled to="/produtos" onClick={onNavigate}>
          <NavSvg><IconeProdutos /></NavSvg>
          Produtos
        </NavLinkStyled>
        <NavLinkStyled to="/vendas" onClick={onNavigate}>
          <NavSvg><IconeVendas /></NavSvg>
          Vendas
        </NavLinkStyled>
        <NavLinkStyled to="/tarefas" onClick={onNavigate}>
          <NavSvg><IconeTarefas /></NavSvg>
          Tarefas
        </NavLinkStyled>
        <NavLinkStyled to="/equipes" onClick={onNavigate}>
          <NavSvg><IconeEquipes /></NavSvg>
          Equipes
        </NavLinkStyled>
        <NavLinkStyled to="/colaboradores" onClick={onNavigate}>
          <NavSvg><IconeColaboradores /></NavSvg>
          Colaboradores
        </NavLinkStyled>
        <NavLinkStyled to="/relatorios" onClick={onNavigate}>
          <NavSvg><IconeRelatorios /></NavSvg>
          Relatórios
        </NavLinkStyled>
      </MenuWrapper>

      <Footer>
        <NavLinkStyled to="/configuracoes" onClick={onNavigate}>
          <NavSvg><IconeConfiguracoes /></NavSvg>
          Configurações
        </NavLinkStyled>
        <NavButton type="button" onClick={handleLogout}>
          <NavSvg style={{ color: 'rgba(255,255,255,0.8)' }}><IconeSair /></NavSvg>
          Sair
        </NavButton>
      </Footer>
    </SidebarWrapper>
  );
};

export default Sidebar;
