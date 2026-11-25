import styled from "styled-components";
import { AlertTriangle, AlertCircle, Minus, ChevronDown } from "lucide-react";

const PRIORITY_CONFIG = {
  CRITICAL: {
    label: "Critical",
    color: "var(--Color-Action-Danger)",
    bgColor: "var(--Color-Action-Danger-Light)",
    borderColor: "var(--Color-Action-Danger-Border)",
    icon: AlertTriangle,
  },
  HIGH: {
    label: "High",
    color: "var(--Color-Action-Danger)",
    bgColor: "var(--Color-Action-Danger-Light)",
    borderColor: "var(--Color-Action-Danger-Border)",
    icon: AlertCircle,
  },
  MEDIUM: {
    label: "Medium",
    color: "var(--Color-Status-Warning)",
    bgColor: "var(--Color-Status-Warning-Light)",
    borderColor: "var(--Color-Status-Warning-Border)",
    icon: Minus,
  },
  LOW: {
    label: "Low",
    color: "var(--Color-Status-Info)",
    bgColor: "var(--Color-Status-Info-Light)",
    borderColor: "var(--Color-Status-Info-Border)",
    icon: ChevronDown,
  },
};

const StyledPriorityBadge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: var(--Space-1);
  padding: 2px var(--Space-2);
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Medium);
  border-radius: var(--Radius-Full);
  white-space: nowrap;
  background: ${({ $bgColor }) => $bgColor};
  color: ${({ $color }) => $color};
  border: 1px solid ${({ $borderColor }) => $borderColor};
`;

const IconWrapper = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
`;

export const PriorityBadge = ({ priority, showLabel = true, size = 12 }) => {
  const config = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.MEDIUM;
  const Icon = config.icon;

  return (
    <StyledPriorityBadge
      $color={config.color}
      $bgColor={config.bgColor}
      $borderColor={config.borderColor}
    >
      <IconWrapper>
        <Icon size={size} />
      </IconWrapper>
      {showLabel && config.label}
    </StyledPriorityBadge>
  );
};

export { PRIORITY_CONFIG };
export default PriorityBadge;
