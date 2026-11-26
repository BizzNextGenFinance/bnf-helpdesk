import { NavLink } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import styled from "styled-components";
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
} from "lucide-react";
import Avatar from "../Avatar";
import Button from "../Button";
import { logout } from "../../redux/actions/authActions";

const adminNavItems = [
  { path: "/admin", label: "Dashboard", icon: <LayoutDashboard size={20} />, exact: true },
  { path: "/admin/users", label: "Users", icon: <Users size={20} /> },
  { path: "/admin/queues", label: "Queues", icon: <Layers size={20} /> },
  { path: "/admin/categories", label: "Categories", icon: <FolderTree size={20} /> },
  { path: "/admin/sla", label: "SLA Rules", icon: <Clock size={20} /> },
  { path: "/admin/templates", label: "Templates", icon: <FileText size={20} /> },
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
  width: var(--Sidebar-Width);
  height: 100vh;
  background: var(--Color-Background-Default);
  border-right: 1px solid var(--Color-Border-Default);
  display: flex;
  flex-direction: column;
  position: fixed;
  left: 0;
  top: 0;
`;

const Logo = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  padding: var(--Space-5);
  border-bottom: 1px solid var(--Color-Border-Default);
`;

const LogoText = styled.div`
  font-size: var(--Font-Size-LG);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
`;

const LogoIcon = styled.div`
  width: 36px;
  height: 36px;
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
  padding: var(--Space-4) var(--Space-3);
  overflow-y: auto;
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

const UserSection = styled.div`
  padding: var(--Space-4);
  border-top: 1px solid var(--Color-Border-Default);
`;

const UserInfo = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  margin-bottom: var(--Space-3);
`;

const UserDetails = styled.div`
  flex: 1;
  min-width: 0;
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

export const Sidebar = ({ variant = "admin" }) => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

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

  return (
    <SidebarContainer>
      <Logo>
        <LogoIcon>BH</LogoIcon>
        <LogoText>BNF Helpdesk</LogoText>
      </Logo>

      <Nav>
        <NavSection>
          <NavSectionTitle>{sectionTitle}</NavSectionTitle>
          {navItems.map((item) => (
            <NavLinkStyled
              key={item.path}
              to={item.path}
              end={item.exact}
            >
              {item.icon}
              {item.label}
            </NavLinkStyled>
          ))}
        </NavSection>
      </Nav>

      <UserSection>
        <UserInfo>
          <Avatar name={user?.name} size="sm" status="online" />
          <UserDetails>
            <UserName>{user?.name || "User"}</UserName>
            <UserRole>{user?.role || "admin"}</UserRole>
          </UserDetails>
        </UserInfo>
        <Button
          variant="ghost"
          size="sm"
          fullWidth
          leftIcon={<LogOut size={18} />}
          onClick={handleLogout}
        >
          Sign Out
        </Button>
      </UserSection>
    </SidebarContainer>
  );
};

export default Sidebar;
