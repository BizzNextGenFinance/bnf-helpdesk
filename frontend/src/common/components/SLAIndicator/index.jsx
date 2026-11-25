import { useState, useEffect } from "react";
import styled, { css } from "styled-components";
import { Clock, AlertTriangle, CheckCircle } from "lucide-react";

const getStatusColor = (percentRemaining, isBreached) => {
  if (isBreached) return "var(--Color-Action-Danger)";
  if (percentRemaining > 50) return "var(--Color-Status-Success)";
  if (percentRemaining > 25) return "var(--Color-Status-Warning)";
  return "var(--Color-Action-Danger)";
};

const getStatusBg = (percentRemaining, isBreached) => {
  if (isBreached) return "var(--Color-Action-Danger-Light)";
  if (percentRemaining > 50) return "var(--Color-Status-Success-Light)";
  if (percentRemaining > 25) return "var(--Color-Status-Warning-Light)";
  return "var(--Color-Action-Danger-Light)";
};

const Container = styled.div`
  display: inline-flex;
  align-items: center;
  gap: var(--Space-1);
  padding: 2px var(--Space-2);
  border-radius: var(--Radius-Full);
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Medium);
  white-space: nowrap;
  background: ${({ $bgColor }) => $bgColor};
  color: ${({ $color }) => $color};

  ${({ $isBreached }) =>
    $isBreached &&
    css`
      animation: pulse 1.5s ease-in-out infinite;
    `}

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.7; }
  }
`;

const IconWrapper = styled.span`
  display: flex;
  align-items: center;
`;

const ProgressBar = styled.div`
  width: 40px;
  height: 4px;
  background: rgba(255, 255, 255, 0.3);
  border-radius: var(--Radius-Full);
  overflow: hidden;
`;

const ProgressFill = styled.div`
  height: 100%;
  background: currentColor;
  border-radius: var(--Radius-Full);
  transition: width 0.3s ease;
  width: ${({ $percent }) => Math.max(0, Math.min(100, $percent))}%;
`;

const formatTimeRemaining = (minutes) => {
  if (minutes <= 0) return "Breached";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours < 24) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
};

const calculateTimeRemaining = (dueDate) => {
  if (!dueDate) return { minutes: 0, isBreached: false, percentRemaining: 0 };

  const now = new Date();
  const due = new Date(dueDate);
  const diffMs = due - now;
  const minutes = Math.floor(diffMs / 60000);

  return {
    minutes,
    isBreached: minutes <= 0,
  };
};

export const SLAIndicator = ({
  dueDate,
  totalMinutes = 240,
  showProgress = false,
  compact = false,
}) => {
  const [timeData, setTimeData] = useState(() => calculateTimeRemaining(dueDate));

  useEffect(() => {
    if (!dueDate) return;

    const interval = setInterval(() => {
      setTimeData(calculateTimeRemaining(dueDate));
    }, 60000);

    setTimeData(calculateTimeRemaining(dueDate));

    return () => clearInterval(interval);
  }, [dueDate]);

  if (!dueDate) {
    return (
      <Container $color="var(--Color-Text-Muted)" $bgColor="var(--Color-Background-Hover)">
        <IconWrapper>
          <Clock size={12} />
        </IconWrapper>
        No SLA
      </Container>
    );
  }

  const { minutes, isBreached } = timeData;
  const percentRemaining = totalMinutes > 0 ? (minutes / totalMinutes) * 100 : 0;
  const color = getStatusColor(percentRemaining, isBreached);
  const bgColor = getStatusBg(percentRemaining, isBreached);

  const Icon = isBreached ? AlertTriangle : percentRemaining > 50 ? CheckCircle : Clock;

  return (
    <Container $color={color} $bgColor={bgColor} $isBreached={isBreached}>
      <IconWrapper>
        <Icon size={12} />
      </IconWrapper>
      {!compact && formatTimeRemaining(minutes)}
      {showProgress && !isBreached && (
        <ProgressBar>
          <ProgressFill $percent={percentRemaining} />
        </ProgressBar>
      )}
    </Container>
  );
};

export default SLAIndicator;
