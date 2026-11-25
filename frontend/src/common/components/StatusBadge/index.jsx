import styled from "styled-components";
import { badgeVariantStyles, badgeSizeStyles } from "../global-styled-components";

const STATUS_CONFIG = {
  NEW: { label: "New", variant: "info" },
  ASSIGNED: { label: "Assigned", variant: "primary" },
  IN_PROGRESS: { label: "In Progress", variant: "warning" },
  AWAIT_CUSTOMER: { label: "Awaiting Customer", variant: "default" },
  AWAIT_INTERNAL: { label: "Awaiting Internal", variant: "default" },
  ESCALATED: { label: "Escalated", variant: "error" },
  RESOLVED: { label: "Resolved", variant: "success" },
  CLOSED: { label: "Closed", variant: "default" },
};

const StyledStatusBadge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: var(--Space-1);
  font-weight: var(--Font-Weight-Medium);
  border-radius: var(--Radius-Full);
  white-space: nowrap;

  ${({ variant }) => badgeVariantStyles[variant || "default"]}
  ${({ size }) => badgeSizeStyles[size || "sm"]}
`;

const StatusDot = styled.div`
  width: 6px;
  height: 6px;
  border-radius: var(--Radius-Full);
  background: currentColor;
`;

export const StatusBadge = ({ status, size = "sm", showDot = true }) => {
  const config = STATUS_CONFIG[status] || { label: status, variant: "default" };

  return (
    <StyledStatusBadge variant={config.variant} size={size}>
      {showDot && <StatusDot />}
      {config.label}
    </StyledStatusBadge>
  );
};

export { STATUS_CONFIG };
export default StatusBadge;
