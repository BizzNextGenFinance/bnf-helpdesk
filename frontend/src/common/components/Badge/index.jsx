import styled from "styled-components";
import { badgeVariantStyles, badgeSizeStyles, getStatusDotColor } from "../global-styled-components";

const StyledBadge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: var(--Space-1);
  font-weight: var(--Font-Weight-Medium);
  border-radius: var(--Radius-Full);
  white-space: nowrap;

  ${({ variant }) => badgeVariantStyles[variant || "default"]}
  ${({ size }) => badgeSizeStyles[size || "md"]}
`;

const Dot = styled.div`
  width: 6px;
  height: 6px;
  border-radius: var(--Radius-Full);
  background: ${({ variant }) => getStatusDotColor(variant)};
`;

export const Badge = ({
  children,
  variant = "default",
  size = "md",
  dot = false,
}) => {
  return (
    <StyledBadge variant={variant} size={size}>
      {dot && <Dot variant={variant} />}
      {children}
    </StyledBadge>
  );
};

export default Badge;
