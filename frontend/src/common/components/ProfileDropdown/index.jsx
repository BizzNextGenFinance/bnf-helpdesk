import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import styled, { css } from "styled-components";
import {
  User,
  Settings,
  LogOut,
  Key,
  Shield,
  ChevronRight,
} from "lucide-react";
import Avatar from "../Avatar";
import { logout } from "../../redux/actions/authActions";

const DropdownContainer = styled.div`
  position: relative;
`;

const TriggerButton = styled.button`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  padding: var(--Space-2);
  background: transparent;
  border: none;
  border-radius: var(--Radius-MD);
  cursor: pointer;
  width: 100%;
  transition: background 0.15s ease;

  &:hover {
    background: var(--Color-Background-Hover);
  }

  ${({ $collapsed }) =>
    $collapsed &&
    css`
      justify-content: center;
      padding: var(--Space-2);
    `}
`;

const UserDetails = styled.div`
  flex: 1;
  min-width: 0;
  text-align: left;
  opacity: ${({ $collapsed }) => ($collapsed ? 0 : 1)};
  width: ${({ $collapsed }) => ($collapsed ? 0 : "auto")};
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

const DropdownMenu = styled.div`
  position: absolute;
  bottom: 100%;
  left: 0;
  right: 0;
  margin-bottom: var(--Space-2);
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-LG);
  box-shadow: var(--Shadow-LG);
  overflow: hidden;
  z-index: 200;
  min-width: 220px;

  opacity: ${({ $isOpen }) => ($isOpen ? 1 : 0)};
  visibility: ${({ $isOpen }) => ($isOpen ? "visible" : "hidden")};
  transform: ${({ $isOpen }) =>
    $isOpen ? "translateY(0)" : "translateY(8px)"};
  transition: opacity 0.15s ease, visibility 0.15s ease, transform 0.15s ease;
`;

const DropdownHeader = styled.div`
  padding: var(--Space-4);
  border-bottom: 1px solid var(--Color-Border-Default);
  background: var(--Color-Background-Subtle);
`;

const HeaderName = styled.div`
  font-size: var(--Font-Size-Base);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  margin-bottom: var(--Space-1);
`;

const HeaderEmail = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  word-break: break-all;
`;

const HeaderRole = styled.div`
  display: inline-flex;
  align-items: center;
  gap: var(--Space-1);
  margin-top: var(--Space-2);
  padding: var(--Space-1) var(--Space-2);
  background: var(--Color-Action-Primary-Light);
  color: var(--Color-Action-Primary);
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Medium);
  border-radius: var(--Radius-Full);
  text-transform: capitalize;
`;

const MenuSection = styled.div`
  padding: var(--Space-2);
`;

const MenuItem = styled.button`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  width: 100%;
  padding: var(--Space-3);
  background: transparent;
  border: none;
  border-radius: var(--Radius-MD);
  font-size: var(--Font-Size-Base);
  color: var(--Color-Text-Default);
  cursor: pointer;
  transition: all 0.15s ease;
  text-align: left;

  &:hover {
    background: var(--Color-Background-Hover);
  }

  ${({ $danger }) =>
    $danger &&
    css`
      color: var(--Color-Action-Danger);

      &:hover {
        background: var(--Color-Action-Danger-Light);
      }
    `}
`;

const MenuItemIcon = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--Color-Text-Subtle);

  ${({ $danger }) =>
    $danger &&
    css`
      color: var(--Color-Action-Danger);
    `}
`;

const MenuItemLabel = styled.span`
  flex: 1;
`;

const MenuDivider = styled.div`
  height: 1px;
  background: var(--Color-Border-Default);
  margin: var(--Space-1) 0;
`;

const getRoleIcon = (role) => {
  switch (role?.toLowerCase()) {
    case "admin":
      return <Shield size={12} />;
    case "gro":
      return <Shield size={12} />;
    default:
      return <User size={12} />;
  }
};

const getProfilePath = (role) => {
  switch (role?.toLowerCase()) {
    case "admin":
      return "/admin/profile";
    case "gro":
      return "/gro/profile";
    case "supervisor":
      return "/agent/profile";
    case "agent":
      return "/agent/profile";
    default:
      return "/profile";
  }
};

export const ProfileDropdown = ({
  collapsed = false,
  onLogoutClick,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const fullName = user?.firstName && user?.lastName
    ? `${user.firstName} ${user.lastName}`
    : user?.name || "User";

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const handleToggle = () => {
    setIsOpen(!isOpen);
  };

  const handleMenuClick = (action) => {
    setIsOpen(false);
    action();
  };

  const handleProfileClick = () => {
    handleMenuClick(() => navigate(getProfilePath(user?.role)));
  };

  const handleChangePasswordClick = () => {
    handleMenuClick(() => navigate(`${getProfilePath(user?.role)}?tab=security`));
  };

  const handleLogout = () => {
    setIsOpen(false);
    if (onLogoutClick) {
      onLogoutClick();
    } else {
      dispatch(logout());
    }
  };

  return (
    <DropdownContainer ref={dropdownRef}>
      <TriggerButton
        onClick={handleToggle}
        $collapsed={collapsed}
        title={collapsed ? fullName : undefined}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <Avatar
          name={fullName}
          src={user?.avatarUrl}
          size="sm"
          status="online"
        />
        <UserDetails $collapsed={collapsed}>
          <UserName>{fullName}</UserName>
          <UserRole>{user?.role || "User"}</UserRole>
        </UserDetails>
      </TriggerButton>

      <DropdownMenu $isOpen={isOpen && !collapsed}>
        <DropdownHeader>
          <HeaderName>{fullName}</HeaderName>
          <HeaderEmail>{user?.email || ""}</HeaderEmail>
          <HeaderRole>
            {getRoleIcon(user?.role)}
            {user?.role || "User"}
          </HeaderRole>
        </DropdownHeader>

        <MenuSection>
          <MenuItem onClick={handleProfileClick}>
            <MenuItemIcon>
              <User size={18} />
            </MenuItemIcon>
            <MenuItemLabel>My Profile</MenuItemLabel>
            <ChevronRight size={16} color="var(--Color-Text-Muted)" />
          </MenuItem>

          <MenuItem onClick={handleChangePasswordClick}>
            <MenuItemIcon>
              <Key size={18} />
            </MenuItemIcon>
            <MenuItemLabel>Change Password</MenuItemLabel>
            <ChevronRight size={16} color="var(--Color-Text-Muted)" />
          </MenuItem>

          <MenuDivider />

          <MenuItem onClick={handleLogout} $danger>
            <MenuItemIcon $danger>
              <LogOut size={18} />
            </MenuItemIcon>
            <MenuItemLabel>Sign Out</MenuItemLabel>
          </MenuItem>
        </MenuSection>
      </DropdownMenu>
    </DropdownContainer>
  );
};

export default ProfileDropdown;
