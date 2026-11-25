import styled from "styled-components";
import { AlertTriangle, AlertCircle, ChevronRight, Shield, Calendar, Inbox } from "lucide-react";

const Container = styled.div`
  display: flex;
  gap: var(--Space-4);
  width: 100%;
`;

const StatCard = styled.div`
  flex: 1;
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Subtle);
  border-radius: var(--Radius-LG);
  padding: var(--Space-4);
  display: flex;
  flex-direction: column;
`;

const CardHeader = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  margin-bottom: var(--Space-3);
  padding-bottom: var(--Space-3);
  border-bottom: 1px solid var(--Color-Border-Subtle);
`;

const IconWrapper = styled.div`
  width: 40px;
  height: 40px;
  border-radius: var(--Radius-MD);
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ $color }) => $color};
  color: ${({ $textColor }) => $textColor};
`;

const CardTitle = styled.div`
  flex: 1;
`;

const TitleText = styled.span`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
  display: block;
`;

const TitleSubtext = styled.span`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
`;

const CountBadge = styled.span`
  font-size: var(--Font-Size-2XL);
  font-weight: var(--Font-Weight-Bold);
  color: ${({ $color }) => $color || "var(--Color-Text-Bold)"};
`;

const CaseList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-2);
  flex: 1;
  overflow-y: auto;
  max-height: 200px;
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

const CaseMeta = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
`;

const EmptyState = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--Color-Text-Muted);
  font-size: var(--Font-Size-SM);
  min-height: 100px;
`;

const formatDaysRemaining = (deadline) => {
  if (!deadline) return "";
  const days = Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return "Overdue";
  if (days === 1) return "1 day left";
  return `${days} days left`;
};

export const RegulatoryStats = ({
  escalatedCount = 0,
  nearingDeadlineCount = 0,
  breachedCount = 0,
  totalCases = 0,
  escalatedCases = [],
  nearingDeadlineCases = [],
  onCaseClick,
}) => {
  return (
    <Container>
      <StatCard>
        <CardHeader>
          <IconWrapper $color="var(--Color-Status-Error-Light)" $textColor="var(--Color-Status-Error)">
            <AlertCircle size={20} />
          </IconWrapper>
          <CardTitle>
            <TitleText>Escalated Cases</TitleText>
            <TitleSubtext>Requiring GRO attention</TitleSubtext>
          </CardTitle>
          <CountBadge $color="var(--Color-Status-Error)">{escalatedCount}</CountBadge>
        </CardHeader>
        <CaseList>
          {escalatedCases.length === 0 ? (
            <EmptyState>No escalated cases</EmptyState>
          ) : (
            escalatedCases.map((c) => (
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
                  <CaseMeta>Escalated {c.escalationCount}x</CaseMeta>
                </CaseInfo>
                <ChevronRight size={16} color="var(--Color-Text-Muted)" />
              </CaseItem>
            ))
          )}
        </CaseList>
      </StatCard>

      <StatCard>
        <CardHeader>
          <IconWrapper $color="var(--Color-Status-Warning-Light)" $textColor="var(--Color-Status-Warning)">
            <Calendar size={20} />
          </IconWrapper>
          <CardTitle>
            <TitleText>RBI TAT Nearing</TitleText>
            <TitleSubtext>30-day deadline approaching</TitleSubtext>
          </CardTitle>
          <CountBadge $color="var(--Color-Status-Warning)">{nearingDeadlineCount}</CountBadge>
        </CardHeader>
        <CaseList>
          {nearingDeadlineCases.length === 0 ? (
            <EmptyState>No cases nearing deadline</EmptyState>
          ) : (
            nearingDeadlineCases.map((c) => (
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
                  <CaseMeta>{formatDaysRemaining(c.slaDeadline)}</CaseMeta>
                </CaseInfo>
                <ChevronRight size={16} color="var(--Color-Text-Muted)" />
              </CaseItem>
            ))
          )}
        </CaseList>
      </StatCard>

      <StatCard>
        <CardHeader>
          <IconWrapper $color="var(--Color-Action-Primary-Light)" $textColor="var(--Color-Action-Primary)">
            <Shield size={20} />
          </IconWrapper>
          <CardTitle>
            <TitleText>Compliance Summary</TitleText>
            <TitleSubtext>RBI regulatory status</TitleSubtext>
          </CardTitle>
        </CardHeader>
        <div style={{ padding: "var(--Space-2)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "var(--Space-2)" }}>
            <span style={{ color: "var(--Color-Text-Subtle)", fontSize: "var(--Font-Size-SM)" }}>Total Cases</span>
            <span style={{ fontWeight: "var(--Font-Weight-Medium)", fontSize: "var(--Font-Size-SM)" }}>{totalCases}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "var(--Space-2)" }}>
            <span style={{ color: "var(--Color-Text-Subtle)", fontSize: "var(--Font-Size-SM)" }}>TAT Breached</span>
            <span style={{ fontWeight: "var(--Font-Weight-Medium)", color: "var(--Color-Status-Error)", fontSize: "var(--Font-Size-SM)" }}>{breachedCount}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "var(--Color-Text-Subtle)", fontSize: "var(--Font-Size-SM)" }}>Compliance Rate</span>
            <span style={{ fontWeight: "var(--Font-Weight-Medium)", color: "var(--Color-Status-Success)", fontSize: "var(--Font-Size-SM)" }}>
              {totalCases > 0 ? Math.round(((totalCases - breachedCount) / totalCases) * 100) : 100}%
            </span>
          </div>
        </div>
      </StatCard>
    </Container>
  );
};

export default RegulatoryStats;
