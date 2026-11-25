import styled, { css } from "styled-components";
import { User } from "lucide-react";
import { getInitials, stringToColor } from "../../utils/helpers";

const sizeMap = {
  xs: { size: "24px", fontSize: "10px", iconSize: 12 },
  sm: { size: "32px", fontSize: "12px", iconSize: 14 },
  md: { size: "40px", fontSize: "14px", iconSize: 18 },
  lg: { size: "48px", fontSize: "16px", iconSize: 22 },
  xl: { size: "64px", fontSize: "20px", iconSize: 28 },
};

const AvatarContainer = styled.div`
  position: relative;
  display: inline-flex;
  ${({ size }) => {
    const s = sizeMap[size] || sizeMap.md;
    return css`
      width: ${s.size};
      height: ${s.size};
    `;
  }}
`;

const AvatarImage = styled.img`
  width: 100%;
  height: 100%;
  border-radius: var(--Radius-Full);
  object-fit: cover;
`;

const AvatarFallback = styled.div`
  width: 100%;
  height: 100%;
  border-radius: var(--Radius-Full);
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ bgColor }) => bgColor};
  color: var(--Color-Text-Inverse);
  font-weight: var(--Font-Weight-Medium);
  ${({ size }) => {
    const s = sizeMap[size] || sizeMap.md;
    return css`font-size: ${s.fontSize};`;
  }}
`;

const StatusIndicator = styled.div`
  position: absolute;
  bottom: 0;
  right: 0;
  border-radius: var(--Radius-Full);
  border: 2px solid var(--Color-Background-Default);
  background: ${({ status }) => {
    switch (status) {
      case "online": return "var(--Color-Status-Success)";
      case "busy": return "var(--Color-Action-Danger)";
      case "away": return "var(--Color-Status-Warning)";
      default: return "var(--Color-Text-Muted)";
    }
  }};

  ${({ size }) => {
    const indicatorSize = size === "xs" ? "6px" : size === "sm" ? "8px" : "10px";
    return css`
      width: ${indicatorSize};
      height: ${indicatorSize};
    `;
  }}
`;

export const Avatar = ({ src, name, size = "md", status }) => {
  const initials = name ? getInitials(name) : "";
  const bgColor = name ? stringToColor(name) : "var(--Color-Text-Subtle)";
  const iconSize = sizeMap[size]?.iconSize || 18;

  return (
    <AvatarContainer size={size}>
      {src ? (
        <AvatarImage src={src} alt={name || "Avatar"} />
      ) : (
        <AvatarFallback size={size} bgColor={bgColor}>
          {initials || <User size={iconSize} />}
        </AvatarFallback>
      )}
      {status && <StatusIndicator status={status} size={size} />}
    </AvatarContainer>
  );
};

export default Avatar;
