import styled from "styled-components";
import { AlertTriangle, AlertCircle, ChevronRight } from "lucide-react";
import { formatDate } from "../../common/utils/helpers";

const Container = styled.div`
  flex: 1;
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Subtle);
  border-radius: var(--Radius-LG);
  padding: var(--Space-4);
  display: flex;
  gap: var(--Space-4);
`;

const Section = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
`;

const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  margin-bottom: var(--Space-3);
  padding-bottom: var(--Space-2);
  border-bottom: 1px solid var(--Color-Border-Subtle);
`;

const SectionIcon = styled.div`
  width: 32px;
  height: 32px;
  border-radius: var(--Radius-SM);
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ $color }) => $color};
  color: ${({ $textColor }) => $textColor};
`;

const SectionTitle = styled.div`
  flex: 1;
`;

const TitleText = styled.span`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
`;

const CountBadge = styled.span`
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Bold);
  padding: 2px 8px;
  border-radius: var(--Radius-Full);
  background: ${({ $color }) => $color};
  color: white;
  margin-left: var(--Space-2);
`;

const CaseList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-2);
  flex: 1;
  overflow-y: auto;
`;

const CaseItem = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  padding: var(--Space-2);
  background: var(--Color-Background-Subtle);
  border-radius: var(--Radius-MD);
  cursor: pointer;
  transition: background 0.15s ease;

  &:hover {
    background: var(--Color-Background-Hover);
  }
`;

const CaseInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const CaseNumber = styled.div`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Default);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const CaseDeadline = styled.div`
  font-size: var(--Font-Size-XS);
  color: ${({ $breached }) => $breached ? "var(--Color-Status-Error)" : "var(--Color-Status-Warning)"};
`;

const EmptyState = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--Color-Text-Muted);
  font-size: var(--Font-Size-SM);
`;

const formatTimeRemaining = (deadline) => {
  const now = new Date();
  const deadlineDate = new Date(deadline);
  const diff = deadlineDate - now;

  if (diff < 0) {
    const hours = Math.abs(Math.floor(diff / (1000 * 60 * 60)));
    if (hours < 24) return `${hours}h overdue`;
    const days = Math.floor(hours / 24);
    return `${days}d overdue`;
  }

  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 24) return `${hours}h remaining`;
  const days = Math.floor(hours / 24);
  return `${days}d remaining`;
};

export const SLAMonitor = ({
  atRiskCount = 0,
  breachedCount = 0,
  atRiskCases = [],
  breachedCases = [],
  onCaseClick,
}) => {
  return (
    <Container>
      <Section>
        <SectionHeader>
          <SectionIcon $color="var(--Color-Status-Warning-Light)" $textColor="var(--Color-Status-Warning)">
            <AlertTriangle size={18} />
          </SectionIcon>
          <SectionTitle>
            <TitleText>At Risk</TitleText>
            <CountBadge $color="var(--Color-Status-Warning)">{atRiskCount}</CountBadge>
          </SectionTitle>
        </SectionHeader>
        <CaseList>
          {atRiskCases.length === 0 ? (
            <EmptyState>No at-risk cases</EmptyState>
          ) : (
            atRiskCases.map((c) => (
              <CaseItem
                key={c.id}
                role="button"
                tabIndex={0}
                onClick={() => onCaseClick?.(c.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onCaseClick?.(c.id);
                  }
                }}
              >
                <CaseInfo>
                  <CaseNumber>{c.caseNumber}</CaseNumber>
                  <CaseDeadline>{formatTimeRemaining(c.slaDeadline)}</CaseDeadline>
                </CaseInfo>
                <ChevronRight size={16} color="var(--Color-Text-Muted)" />
              </CaseItem>
            ))
          )}
        </CaseList>
      </Section>

      <Section>
        <SectionHeader>
          <SectionIcon $color="var(--Color-Status-Error-Light)" $textColor="var(--Color-Status-Error)">
            <AlertCircle size={18} />
          </SectionIcon>
          <SectionTitle>
            <TitleText>Breached</TitleText>
            <CountBadge $color="var(--Color-Status-Error)">{breachedCount}</CountBadge>
          </SectionTitle>
        </SectionHeader>
        <CaseList>
          {breachedCases.length === 0 ? (
            <EmptyState>No breached cases</EmptyState>
          ) : (
            breachedCases.map((c) => (
              <CaseItem
                key={c.id}
                role="button"
                tabIndex={0}
                onClick={() => onCaseClick?.(c.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onCaseClick?.(c.id);
                  }
                }}
              >
                <CaseInfo>
                  <CaseNumber>{c.caseNumber}</CaseNumber>
                  <CaseDeadline $breached>{formatTimeRemaining(c.slaDeadline)}</CaseDeadline>
                </CaseInfo>
                <ChevronRight size={16} color="var(--Color-Text-Muted)" />
              </CaseItem>
            ))
          )}
        </CaseList>
      </Section>
    </Container>
  );
};

export default SLAMonitor;
