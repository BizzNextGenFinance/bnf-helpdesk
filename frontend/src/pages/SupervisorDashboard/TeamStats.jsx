import styled from "styled-components";
import { Users, UserCheck, Inbox, Clock } from "lucide-react";

const Container = styled.div`
  flex: 1;
  display: flex;
  gap: var(--Space-4);
`;

const StatCard = styled.div`
  flex: 1;
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Subtle);
  border-radius: var(--Radius-LG);
  padding: var(--Space-4);
  display: flex;
  align-items: center;
  gap: var(--Space-3);
`;

const IconWrapper = styled.div`
  width: 48px;
  height: 48px;
  border-radius: var(--Radius-MD);
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ $color }) => $color || "var(--Color-Action-Primary-Light)"};
  color: ${({ $textColor }) => $textColor || "var(--Color-Action-Primary)"};
`;

const StatContent = styled.div`
  display: flex;
  flex-direction: column;
`;

const StatValue = styled.span`
  font-size: var(--Font-Size-2XL);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
`;

const StatLabel = styled.span`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
`;

export const TeamStats = ({
  totalAgents = 0,
  onlineAgents = 0,
  totalCases = 0,
  pendingCases = 0,
}) => {
  return (
    <Container>
      <StatCard>
        <IconWrapper $color="var(--Color-Action-Primary-Light)" $textColor="var(--Color-Action-Primary)">
          <Users size={24} />
        </IconWrapper>
        <StatContent>
          <StatValue>{totalAgents}</StatValue>
          <StatLabel>Total Agents</StatLabel>
        </StatContent>
      </StatCard>

      <StatCard>
        <IconWrapper $color="var(--Color-Status-Success-Light)" $textColor="var(--Color-Status-Success)">
          <UserCheck size={24} />
        </IconWrapper>
        <StatContent>
          <StatValue>{onlineAgents}</StatValue>
          <StatLabel>Online Now</StatLabel>
        </StatContent>
      </StatCard>

      <StatCard>
        <IconWrapper $color="var(--Color-Status-Info-Light)" $textColor="var(--Color-Status-Info)">
          <Inbox size={24} />
        </IconWrapper>
        <StatContent>
          <StatValue>{totalCases}</StatValue>
          <StatLabel>Total Cases</StatLabel>
        </StatContent>
      </StatCard>

      <StatCard>
        <IconWrapper $color="var(--Color-Status-Warning-Light)" $textColor="var(--Color-Status-Warning)">
          <Clock size={24} />
        </IconWrapper>
        <StatContent>
          <StatValue>{pendingCases}</StatValue>
          <StatLabel>Pending</StatLabel>
        </StatContent>
      </StatCard>
    </Container>
  );
};

export default TeamStats;
