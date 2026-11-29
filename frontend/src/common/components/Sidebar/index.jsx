import { NavLink } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import styled, { css } from "styled-components";
import {
  LayoutDashboard,
  Users,
  Layers,
  FolderTree,
  Clock,
  FileText,
  Settings,
  LogOut,
  HelpCircle,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  BookOpen,
} from "lucide-react";
import Avatar from "../Avatar";
import Button from "../Button";
import { logout } from "../../redux/actions/authActions";
import { setSidebarCollapsed } from "../../redux/actions/uiActions";

const adminNavItems = [
  { path: "/admin", label: "Dashboard", icon: <LayoutDashboard size={20} />, exact: true },
  { path: "/admin/users", label: "Users", icon: <Users size={20} /> },
  { path: "/admin/queues", label: "Queues", icon: <Layers size={20} /> },
  { path: "/admin/categories", label: "Categories", icon: <FolderTree size={20} /> },
  { path: "/admin/sla", label: "SLA Rules", icon: <Clock size={20} /> },
  { path: "/admin/templates", label: "Templates", icon: <FileText size={20} /> },
  { path: "/admin/knowledge", label: "Knowledge Base", icon: <BookOpen size={20} /> },
  { path: "/admin/settings", label: "Settings", icon: <Settings size={20} /> },
];

const agentNavItems = [
  { path: "/agent", label: "Dashboard", icon: <LayoutDashboard size={20} />, exact: true },
  { path: "/agent/cases", label: "Cases", icon: <MessageSquare size={20} /> },
  { path: "/agent/knowledge", label: "Knowledge Base", icon: <HelpCircle size={20} /> },
];

const groNavItems = [
  { path: "/gro", label: "Dashboard", icon: <LayoutDashboard size={20} />, exact: true },
  { path: "/gro/cases", label: "Cases", icon: <MessageSquare size={20} /> },
  { path: "/gro/knowledge", label: "Knowledge Base", icon: <HelpCircle size={20} /> },
];

const SidebarContainer = styled.aside`
  width: ${({ $collapsed }) => $collapsed ? "var(--Sidebar-Width-Collapsed)" : "var(--Sidebar-Width)"};
  height: 100vh;
  background: var(--Color-Background-Default);
  border-right: 1px solid var(--Color-Border-Default);
  display: flex;
  flex-direction: column;
  position: fixed;
  left: 0;
  top: 0;
  transition: width 0.2s ease;
  z-index: 100;
`;

const ToggleButton = styled.button`
  position: absolute;
  right: -12px;
  top: 75%;
  transform: translateY(-50%);
  width: 24px;
  height: 24px;
  border-radius: var(--Radius-Full);
  background: var(--Color-Action-Primary);
  border: 2px solid var(--Color-Background-Default);
  color: var(--Color-Text-Inverse);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
  z-index: 10;
  box-shadow: var(--Shadow-MD);

  &:hover {
    background: var(--Color-Action-Primary-Hover);
    transform: translateY(-50%) scale(1.05);
  }

  svg {
    width: 14px;
    height: 14px;
  }
`;

const Logo = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  padding: var(--Space-5);
  border-bottom: 1px solid var(--Color-Border-Default);
  overflow: hidden;

  ${({ $collapsed }) => $collapsed && css`
    padding: var(--Space-4);
    justify-content: center;
  `}
`;

const LogoText = styled.div`
  font-size: var(--Font-Size-LG);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
  white-space: nowrap;
  opacity: ${({ $collapsed }) => $collapsed ? 0 : 1};
  width: ${({ $collapsed }) => $collapsed ? 0 : "auto"};
  transition: opacity 0.2s ease, width 0.2s ease;
  overflow: hidden;
`;

const LogoIcon = styled.div`
  width: 36px;
  height: 36px;
  min-width: 36px;
  background: var(--Color-Action-Primary);
  border-radius: var(--Radius-LG);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--Color-Text-Inverse);
  font-weight: var(--Font-Weight-Bold);
  font-size: var(--Font-Size-MD);
`;

const Nav = styled.nav`
  flex: 1;
  padding: var(--Space-4) ${({ $collapsed }) => $collapsed ? "var(--Space-2)" : "var(--Space-3)"};
  overflow-y: auto;
  transition: padding 0.2s ease;
`;

const NavSection = styled.div`
  margin-bottom: var(--Space-6);
`;

const NavSectionTitle = styled.div`
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Semibold);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--Color-Text-Subtle);
  padding: 0 var(--Space-2);
  margin-bottom: var(--Space-2);
  white-space: nowrap;
  opacity: ${({ $collapsed }) => $collapsed ? 0 : 1};
  height: ${({ $collapsed }) => $collapsed ? 0 : "auto"};
  margin-bottom: ${({ $collapsed }) => $collapsed ? 0 : "var(--Space-2)"};
  transition: opacity 0.2s ease, height 0.2s ease, margin 0.2s ease;
  overflow: hidden;
`;

const NavLinkStyled = styled(NavLink)`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  padding: var(--Space-3);
  border-radius: var(--Radius-MD);
  color: var(--Color-Text-Subtle);
  text-decoration: none;
  font-size: var(--Font-Size-Base);
  font-weight: var(--Font-Weight-Medium);
  transition: all 0.15s ease;
  white-space: nowrap;
  overflow: hidden;

  ${({ $collapsed }) => $collapsed && css`
    justify-content: center;
    padding: var(--Space-3) var(--Space-2);
  `}

  &:hover {
    background: var(--Color-Background-Hover);
    color: var(--Color-Text-Bold);
    text-decoration: none;
  }

  &.active {
    background: var(--Color-Action-Primary-Light);
    color: var(--Color-Action-Primary);
  }
`;

const NavLabel = styled.span`
  opacity: ${({ $collapsed }) => $collapsed ? 0 : 1};
  width: ${({ $collapsed }) => $collapsed ? 0 : "auto"};
  transition: opacity 0.2s ease, width 0.2s ease;
  overflow: hidden;
`;

const IconWrapper = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
`;

const UserSection = styled.div`
  padding: ${({ $collapsed }) => $collapsed ? "var(--Space-3)" : "var(--Space-4)"};
  border-top: 1px solid var(--Color-Border-Default);
  transition: padding 0.2s ease;
`;

const UserInfo = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  margin-bottom: ${({ $collapsed }) => $collapsed ? 0 : "var(--Space-3)"};
  justify-content: ${({ $collapsed }) => $collapsed ? "center" : "flex-start"};
  transition: margin 0.2s ease;
`;

const UserDetails = styled.div`
  flex: 1;
  min-width: 0;
  opacity: ${({ $collapsed }) => $collapsed ? 0 : 1};
  width: ${({ $collapsed }) => $collapsed ? 0 : "auto"};
  transition: opacity 0.2s ease, width 0.2s ease;
  overflow: hidden;
`;

const UserName = styled.div`
  font-size: var(--Font-Size-Base);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const UserRole = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  text-transform: capitalize;
`;

const LogoutButtonWrapper = styled.div`
  opacity: ${({ $collapsed }) => $collapsed ? 0 : 1};
  height: ${({ $collapsed }) => $collapsed ? 0 : "auto"};
  transition: opacity 0.2s ease, height 0.2s ease;
  overflow: hidden;
`;

const LogoutIconButton = styled.button`
  display: ${({ $show }) => $show ? "flex" : "none"};
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: var(--Space-2);
  margin-top: var(--Space-2);
  background: transparent;
  border: none;
  color: var(--Color-Text-Subtle);
  border-radius: var(--Radius-MD);
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    background: var(--Color-Background-Hover);
    color: var(--Color-Action-Danger);
  }
`;

export const Sidebar = ({ variant = "admin" }) => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const collapsed = useSelector((state) => state.ui.sidebarCollapsed);

  const getNavItems = () => {
    switch (variant) {
      case "admin":
        return adminNavItems;
      case "gro":
        return groNavItems;
      case "agent":
      default:
        return agentNavItems;
    }
  };

  const getSectionTitle = () => {
    switch (variant) {
      case "admin":
        return "Administration";
      case "gro":
        return "GRO Workspace";
      default:
        return "Workspace";
    }
  };

  const navItems = getNavItems();
  const sectionTitle = getSectionTitle();

  const handleLogout = () => {
    dispatch(logout());
  };

  const handleToggle = () => {
    dispatch(setSidebarCollapsed(!collapsed));
  };

  return (
    <SidebarContainer $collapsed={collapsed}>
      <ToggleButton onClick={handleToggle} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
        {collapsed ? <ChevronRight /> : <ChevronLeft />}
      </ToggleButton>

      <Logo $collapsed={collapsed}>
        <LogoIcon>BH</LogoIcon>
        <LogoText $collapsed={collapsed}>BNF Helpdesk</LogoText>
      </Logo>

      <Nav $collapsed={collapsed}>
        <NavSection>
          <NavSectionTitle $collapsed={collapsed}>{sectionTitle}</NavSectionTitle>
          {navItems.map((item) => (
            <NavLinkStyled
              key={item.path}
              to={item.path}
              end={item.exact}
              $collapsed={collapsed}
              title={collapsed ? item.label : undefined}
            >
              <IconWrapper>{item.icon}</IconWrapper>
              <NavLabel $collapsed={collapsed}>{item.label}</NavLabel>
            </NavLinkStyled>
          ))}
        </NavSection>
      </Nav>

      <UserSection $collapsed={collapsed}>
        <UserInfo $collapsed={collapsed}>
          <Avatar name={user?.name} size="sm" status="online" />
          <UserDetails $collapsed={collapsed}>
            <UserName>{user?.name || "User"}</UserName>
            <UserRole>{user?.role || "admin"}</UserRole>
          </UserDetails>
        </UserInfo>
        <LogoutButtonWrapper $collapsed={collapsed}>
          <Button
            variant="ghost"
            size="sm"
            fullWidth
            leftIcon={<LogOut size={18} />}
            onClick={handleLogout}
          >
            Sign Out
          </Button>
        </LogoutButtonWrapper>
        <LogoutIconButton $show={collapsed} onClick={handleLogout} title="Sign Out">
          <LogOut size={18} />
        </LogoutIconButton>
      </UserSection>
    </SidebarContainer>
  );
};

export default Sidebar;
