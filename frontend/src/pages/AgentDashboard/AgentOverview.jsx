import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import styled from "styled-components";
import {
  MessageSquare,
  Clock,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  Inbox,
  Users,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { CaseService } from "../../services/case.service";
import Button from "../../common/components/Button";

// ============ LAYOUT COMPONENTS ============

const Container = styled.div`
  padding: var(--Space-6);
  max-width: 1400px;
  margin: 0 auto;
  min-height: calc(100vh - var(--Header-Height));
  background: var(--Color-Background-Subtle);
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: var(--Space-6);
`;

const HeaderContent = styled.div``;

const Greeting = styled.div`
  font-size: var(--Font-Size-3XL);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
  margin-bottom: var(--Space-2);
`;

const Subtitle = styled.div`
  font-size: var(--Font-Size-MD);
  color: var(--Color-Text-Subtle);
`;

const RefreshButton = styled.button`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  padding: var(--Space-2) var(--Space-4);
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-MD);
  color: var(--Color-Text-Subtle);
  font-size: var(--Font-Size-SM);
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: var(--Shadow-SM);

  &:hover {
    background: var(--Color-Background-Default);
    border-color: var(--Color-Border-Bold);
    color: var(--Color-Text-Default);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &.loading svg {
    animation: spin 1s linear infinite;
  }
`;

// ============ ALERT BANNER ============

const AlertBanner = styled.div`
  background: ${({ $variant }) =>
    $variant === "warning"
      ? "var(--Color-Status-Warning-Light)"
      : "var(--Color-Action-Danger-Light)"};
  border: 2px solid ${({ $variant }) =>
    $variant === "warning"
      ? "var(--Color-Status-Warning-Border)"
      : "var(--Color-Action-Danger-Border)"};
  border-radius: var(--Radius-XL);
  padding: var(--Space-5);
  margin-bottom: var(--Space-6);
  display: flex;
  align-items: center;
  gap: var(--Space-5);
  box-shadow: var(--Shadow-MD);
`;

const AlertIcon = styled.div`
  width: 56px;
  height: 56px;
  border-radius: var(--Radius-XL);
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ $variant }) =>
    $variant === "warning"
      ? "var(--Color-Status-Warning)"
      : "var(--Color-Action-Danger)"};
  color: var(--Color-Text-Inverse);
  flex-shrink: 0;
`;

const AlertContent = styled.div`
  flex: 1;
`;

const AlertTitle = styled.div`
  font-size: var(--Font-Size-XL);
  font-weight: var(--Font-Weight-Bold);
  color: ${({ $variant }) =>
    $variant === "warning"
      ? "var(--Color-Status-Warning)"
      : "var(--Color-Action-Danger)"};
  margin-bottom: var(--Space-1);
`;

const AlertSubtitle = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
`;

const AlertAction = styled.button`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  padding: var(--Space-3) var(--Space-5);
  background: ${({ $variant }) =>
    $variant === "warning"
      ? "var(--Color-Status-Warning)"
      : "var(--Color-Action-Danger)"};
  color: var(--Color-Text-Inverse);
  border: none;
  border-radius: var(--Radius-MD);
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Semibold);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    opacity: 0.9;
    transform: translateY(-1px);
  }
`;

// ============ STATS CARDS ============

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--Space-4);
  margin-bottom: var(--Space-6);

  @media (max-width: 1200px) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const StatCard = styled.div`
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-XL);
  padding: var(--Space-5);
  display: flex;
  align-items: center;
  gap: var(--Space-4);
  transition: all 0.2s;
  box-shadow: var(--Shadow-SM);

  &:hover {
    border-color: var(--Color-Border-Bold);
    box-shadow: var(--Shadow-MD);
    transform: translateY(-2px);
  }
`;

const StatIcon = styled.div`
  width: 52px;
  height: 52px;
  border-radius: var(--Radius-LG);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: ${({ $variant }) => {
    switch ($variant) {
      case "primary": return "var(--Color-Action-Primary-Light)";
      case "warning": return "var(--Color-Status-Warning-Light)";
      case "success": return "var(--Color-Status-Success-Light)";
      case "danger": return "var(--Color-Action-Danger-Light)";
      default: return "var(--Color-Background-Subtle)";
    }
  }};
  color: ${({ $variant }) => {
    switch ($variant) {
      case "primary": return "var(--Color-Action-Primary)";
      case "warning": return "var(--Color-Status-Warning)";
      case "success": return "var(--Color-Status-Success)";
      case "danger": return "var(--Color-Action-Danger)";
      default: return "var(--Color-Text-Subtle)";
    }
  }};
`;

const StatContent = styled.div`
  flex: 1;
  min-width: 0;
`;

const StatValue = styled.div`
  font-size: var(--Font-Size-3XL);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
  line-height: var(--Line-Height-Tight);
  margin-bottom: var(--Space-1);
`;

const StatLabel = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  font-weight: var(--Font-Weight-Medium);
`;

// ============ TWO COLUMN LAYOUT ============

const TwoColumnGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: var(--Space-5);
  margin-bottom: var(--Space-5);

  @media (max-width: 1100px) {
    grid-template-columns: 1fr;
  }
`;

const CardWrapper = styled.div`
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-XL);
  padding: var(--Space-5);
  box-shadow: var(--Shadow-SM);
`;

const SectionHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--Space-4);
  padding-bottom: var(--Space-3);
  border-bottom: 1px solid var(--Color-Border-Default);
`;

const SectionTitle = styled.div`
  font-size: var(--Font-Size-LG);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  display: flex;
  align-items: center;
  gap: var(--Space-3);
`;

const Badge = styled.div`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--Space-6);
  height: var(--Space-6);
  padding: 0 var(--Space-2);
  border-radius: var(--Radius-Full);
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Bold);
  background: ${({ $variant }) => {
    if ($variant === "danger") return "var(--Color-Action-Danger)";
    if ($variant === "warning") return "var(--Color-Status-Warning)";
    return "var(--Color-Action-Primary)";
  }};
  color: var(--Color-Text-Inverse);
`;

const ViewAllLink = styled.button`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
  background: none;
  border: none;
  color: var(--Color-Action-Primary);
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  cursor: pointer;
  padding: var(--Space-1) var(--Space-2);
  border-radius: var(--Radius-SM);
  transition: all 0.2s;

  &:hover {
    background: var(--Color-Action-Primary-Light);
  }
`;

// ============ CASE LIST ============

const CaseList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-2);
`;

const CaseItem = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  padding: var(--Space-3) var(--Space-4);
  background: var(--Color-Background-Subtle);
  border: 1px solid transparent;
  border-radius: var(--Radius-LG);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--Color-Action-Primary);
    background: var(--Color-Background-Default);
    box-shadow: var(--Shadow-SM);
  }
`;

const CaseIndicator = styled.div`
  width: 10px;
  height: 10px;
  border-radius: var(--Radius-Full);
  flex-shrink: 0;
  background: ${({ $variant }) => {
    if ($variant === "danger") return "var(--Color-Action-Danger)";
    if ($variant === "warning") return "var(--Color-Status-Warning)";
    return "var(--Color-Action-Primary)";
  }};
`;

const CaseInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const CaseNumber = styled.div`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const CaseCustomer = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Subtle);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: var(--Space-1);
`;

const CaseTime = styled.div`
  font-size: var(--Font-Size-XS);
  padding: var(--Space-1) var(--Space-2);
  border-radius: var(--Radius-SM);
  font-weight: var(--Font-Weight-Medium);
  white-space: nowrap;
  background: ${({ $urgent }) => $urgent ? "var(--Color-Action-Danger-Light)" : "transparent"};
  color: ${({ $urgent }) => $urgent ? "var(--Color-Action-Danger)" : "var(--Color-Text-Subtle)"};
`;

const PriorityBadge = styled.div`
  display: inline-flex;
  padding: var(--Space-1) var(--Space-2);
  border-radius: var(--Radius-Full);
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Semibold);
  text-transform: uppercase;
  background: ${({ $priority }) => {
    if ($priority === "HIGH") return "var(--Color-Action-Danger-Light)";
    if ($priority === "MEDIUM") return "var(--Color-Status-Warning-Light)";
    return "var(--Color-Background-Subtle)";
  }};
  color: ${({ $priority }) => {
    if ($priority === "HIGH") return "var(--Color-Action-Danger)";
    if ($priority === "MEDIUM") return "var(--Color-Status-Warning)";
    return "var(--Color-Text-Subtle)";
  }};
`;

const EmptyState = styled.div`
  text-align: center;
  padding: var(--Space-8);
  color: var(--Color-Text-Muted);
  font-size: var(--Font-Size-SM);

  svg {
    opacity: 0.3;
    margin-bottom: var(--Space-3);
  }
`;

// ============ SIDEBAR ============

const SidebarCard = styled(CardWrapper)`
  margin-bottom: var(--Space-4);

  &:last-child {
    margin-bottom: 0;
  }
`;

const SidebarTitle = styled.div`
  font-size: var(--Font-Size-MD);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  margin-bottom: var(--Space-4);
  padding-bottom: var(--Space-3);
  border-bottom: 1px solid var(--Color-Border-Default);
`;

const WorkloadBreakdown = styled.div`
  display: flex;
  flex-direction: column;
`;

const WorkloadItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--Space-3) 0;
  border-bottom: 1px solid var(--Color-Border-Default);

  &:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  &:first-child {
    padding-top: 0;
  }
`;

const WorkloadLabel = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Default);
`;

const WorkloadValue = styled.div`
  font-size: var(--Font-Size-MD);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
  background: var(--Color-Background-Subtle);
  padding: var(--Space-1) var(--Space-3);
  border-radius: var(--Radius-MD);
`;

// ============ MISC ============

const LoadingState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--Space-12);
  color: var(--Color-Text-Subtle);
  gap: var(--Space-3);

  svg {
    animation: spin 1s linear infinite;
  }
`;

const PickUpSection = styled(CardWrapper)`
  margin-bottom: var(--Space-5);
`;

const ActionButton = styled(Button)`
  width: 100%;
  padding: var(--Space-4);
  font-size: var(--Font-Size-MD);
  border-radius: var(--Radius-XL);
`;

// ============ HELPERS ============

const formatWaitTime = (minutes) => {
  if (minutes == null) return "";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours < 24) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
};

const formatSlaTime = (minutes) => {
  if (minutes == null) return "";
  if (minutes <= 0) return "Breached";
  if (minutes < 60) return `${minutes}m left`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m left` : `${hours}h left`;
};

const STATUS_LABELS = {
  NEW: "New",
  ACKNOWLEDGED: "Acknowledged",
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In Progress",
  AWAIT_CUSTOMER: "Awaiting Customer",
  AWAIT_INTERNAL: "Awaiting Internal",
  AWAIT_EXTERNAL: "Awaiting External",
  PENDING_APPROVAL: "Pending Approval",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
  WITHDRAWN: "Withdrawn",
  ESCALATED: "Escalated",
};

// ============ MAIN COMPONENT ============

export const AgentOverview = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const response = await CaseService.getAgentDashboard();
      setDashboardData(response.data?.data || response.data);
    } catch (error) {
      console.error("Failed to load dashboard:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const interval = setInterval(() => loadDashboard(true), 60000);
    return () => clearInterval(interval);
  }, [loadDashboard]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const handleCaseClick = (caseId) => {
    navigate(`/agent/cases?selected=${caseId}`);
  };

  if (loading) {
    return (
      <Container>
        <LoadingState>
          <RefreshCw size={32} />
          <div>Loading dashboard...</div>
        </LoadingState>
      </Container>
    );
  }

  const { alerts, workload, todayStats, unassignedInMyQueues } = dashboardData || {};
  const hasUrgentAlerts = (alerts?.customersWaiting?.count > 0) || (alerts?.slaBreached?.count > 0);
  const hasWarningAlerts = alerts?.slaAtRisk?.count > 0;

  const primaryAlert = alerts?.slaBreached?.count > 0
    ? { type: "breached", count: alerts.slaBreached.count }
    : alerts?.customersWaiting?.count > 0
    ? { type: "waiting", count: alerts.customersWaiting.count, oldestWait: alerts.customersWaiting.oldestWaitMinutes }
    : alerts?.slaAtRisk?.count > 0
    ? { type: "atrisk", count: alerts.slaAtRisk.count, nearestBreach: alerts.slaAtRisk.nearestBreachMinutes }
    : null;

  return (
    <Container>
      <Header>
        <HeaderContent>
          <Greeting>
            {getGreeting()}, {user?.firstName || user?.name?.split(" ")[0] || "Agent"}!
          </Greeting>
          <Subtitle>Here&apos;s your workload overview</Subtitle>
        </HeaderContent>
        <RefreshButton
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
          className={refreshing ? "loading" : ""}
        >
          <RefreshCw size={16} />
          Refresh
        </RefreshButton>
      </Header>

      {primaryAlert && (
        <AlertBanner $variant={primaryAlert.type === "atrisk" ? "warning" : "danger"}>
          <AlertIcon $variant={primaryAlert.type === "atrisk" ? "warning" : "danger"}>
            {primaryAlert.type === "breached" ? (
              <AlertCircle size={28} />
            ) : primaryAlert.type === "waiting" ? (
              <MessageSquare size={28} />
            ) : (
              <Clock size={28} />
            )}
          </AlertIcon>
          <AlertContent>
            <AlertTitle $variant={primaryAlert.type === "atrisk" ? "warning" : "danger"}>
              {primaryAlert.type === "breached" && `${primaryAlert.count} Case${primaryAlert.count > 1 ? "s" : ""} SLA Breached`}
              {primaryAlert.type === "waiting" && `${primaryAlert.count} Customer${primaryAlert.count > 1 ? "s" : ""} Waiting for Response`}
              {primaryAlert.type === "atrisk" && `${primaryAlert.count} Case${primaryAlert.count > 1 ? "s" : ""} SLA At Risk`}
            </AlertTitle>
            <AlertSubtitle>
              {primaryAlert.type === "breached" && "These cases have exceeded their SLA deadline"}
              {primaryAlert.type === "waiting" && `Oldest waiting: ${formatWaitTime(primaryAlert.oldestWait)}`}
              {primaryAlert.type === "atrisk" && `Nearest breach: ${formatSlaTime(primaryAlert.nearestBreach)}`}
            </AlertSubtitle>
          </AlertContent>
          <AlertAction
            $variant={primaryAlert.type === "atrisk" ? "warning" : "danger"}
            onClick={() => navigate("/agent/cases")}
          >
            View Cases
            <ArrowRight size={18} />
          </AlertAction>
        </AlertBanner>
      )}

      <StatsGrid>
        <StatCard>
          <StatIcon $variant="primary">
            <Inbox size={26} />
          </StatIcon>
          <StatContent>
            <StatValue>{workload?.total || 0}</StatValue>
            <StatLabel>My Open Cases</StatLabel>
          </StatContent>
        </StatCard>

        <StatCard>
          <StatIcon $variant="danger">
            <MessageSquare size={26} />
          </StatIcon>
          <StatContent>
            <StatValue>{alerts?.customersWaiting?.count || 0}</StatValue>
            <StatLabel>Awaiting My Response</StatLabel>
          </StatContent>
        </StatCard>

        <StatCard>
          <StatIcon $variant="success">
            <CheckCircle size={26} />
          </StatIcon>
          <StatContent>
            <StatValue>{todayStats?.resolved || 0}</StatValue>
            <StatLabel>Resolved Today</StatLabel>
          </StatContent>
        </StatCard>

        <StatCard>
          <StatIcon $variant="warning">
            <AlertTriangle size={26} />
          </StatIcon>
          <StatContent>
            <StatValue>{(alerts?.slaAtRisk?.count || 0) + (alerts?.slaBreached?.count || 0)}</StatValue>
            <StatLabel>SLA Issues</StatLabel>
          </StatContent>
        </StatCard>
      </StatsGrid>

      <TwoColumnGrid>
        <CardWrapper>
          <SectionHeader>
            <SectionTitle>
              Needs Attention
              {(hasUrgentAlerts || hasWarningAlerts) && (
                <Badge $variant={hasUrgentAlerts ? "danger" : "warning"}>
                  {(alerts?.customersWaiting?.count || 0) + (alerts?.slaBreached?.count || 0) + (alerts?.slaAtRisk?.count || 0)}
                </Badge>
              )}
            </SectionTitle>
            <ViewAllLink onClick={() => navigate("/agent/cases")}>
              View all <ArrowRight size={14} />
            </ViewAllLink>
          </SectionHeader>

          <CaseList>
            {alerts?.slaBreached?.cases?.map((c) => (
              <CaseItem key={c.id} onClick={() => handleCaseClick(c.id)}>
                <CaseIndicator $variant="danger" />
                <CaseInfo>
                  <CaseNumber>{c.caseNumber}</CaseNumber>
                  <CaseCustomer>{c.customerName}</CaseCustomer>
                </CaseInfo>
                <PriorityBadge $priority={c.priority}>{c.priority}</PriorityBadge>
                <CaseTime $urgent>SLA Breached</CaseTime>
              </CaseItem>
            ))}

            {alerts?.customersWaiting?.cases?.map((c) => (
              <CaseItem key={c.id} onClick={() => handleCaseClick(c.id)}>
                <CaseIndicator $variant="danger" />
                <CaseInfo>
                  <CaseNumber>{c.caseNumber}</CaseNumber>
                  <CaseCustomer>{c.customerName}</CaseCustomer>
                </CaseInfo>
                <PriorityBadge $priority={c.priority}>{c.priority}</PriorityBadge>
                <CaseTime $urgent>Waiting {formatWaitTime(c.waitingMinutes)}</CaseTime>
              </CaseItem>
            ))}

            {alerts?.slaAtRisk?.cases?.map((c) => (
              <CaseItem key={c.id} onClick={() => handleCaseClick(c.id)}>
                <CaseIndicator $variant="warning" />
                <CaseInfo>
                  <CaseNumber>{c.caseNumber}</CaseNumber>
                  <CaseCustomer>{c.customerName}</CaseCustomer>
                </CaseInfo>
                <PriorityBadge $priority={c.priority}>{c.priority}</PriorityBadge>
                <CaseTime>{formatSlaTime(c.slaMinutesRemaining)}</CaseTime>
              </CaseItem>
            ))}

            {!hasUrgentAlerts && !hasWarningAlerts && (
              <EmptyState>
                <CheckCircle size={40} />
                <div>All caught up! No urgent cases.</div>
              </EmptyState>
            )}
          </CaseList>
        </CardWrapper>

        <div>
          <SidebarCard>
            <SidebarTitle>Workload Breakdown</SidebarTitle>
            <WorkloadBreakdown>
              {Object.entries(workload?.byStatus || {}).map(([status, count]) => (
                <WorkloadItem key={status}>
                  <WorkloadLabel>{STATUS_LABELS[status] || status}</WorkloadLabel>
                  <WorkloadValue>{count}</WorkloadValue>
                </WorkloadItem>
              ))}
              {Object.keys(workload?.byStatus || {}).length === 0 && (
                <EmptyState style={{ padding: "var(--Space-4)" }}>No cases assigned</EmptyState>
              )}
            </WorkloadBreakdown>
          </SidebarCard>

          <SidebarCard>
            <SidebarTitle>Today&apos;s Progress</SidebarTitle>
            <WorkloadBreakdown>
              <WorkloadItem>
                <WorkloadLabel>Cases Received</WorkloadLabel>
                <WorkloadValue>{todayStats?.received || 0}</WorkloadValue>
              </WorkloadItem>
              <WorkloadItem>
                <WorkloadLabel>Cases Resolved</WorkloadLabel>
                <WorkloadValue>{todayStats?.resolved || 0}</WorkloadValue>
              </WorkloadItem>
              {todayStats?.avgResponseMinutes && (
                <WorkloadItem>
                  <WorkloadLabel>Avg Response Time</WorkloadLabel>
                  <WorkloadValue>{formatWaitTime(todayStats.avgResponseMinutes)}</WorkloadValue>
                </WorkloadItem>
              )}
            </WorkloadBreakdown>
          </SidebarCard>
        </div>
      </TwoColumnGrid>

      {unassignedInMyQueues?.count > 0 && (
        <PickUpSection>
          <SectionHeader>
            <SectionTitle>
              <Users size={20} />
              Available to Pick Up
              <Badge>{unassignedInMyQueues.count}</Badge>
            </SectionTitle>
            <ViewAllLink onClick={() => navigate("/agent/cases?filter=unassigned")}>
              View all <ArrowRight size={14} />
            </ViewAllLink>
          </SectionHeader>
          <CaseList>
            {unassignedInMyQueues.cases?.slice(0, 3).map((c) => (
              <CaseItem key={c.id} onClick={() => handleCaseClick(c.id)}>
                <CaseIndicator $variant="primary" />
                <CaseInfo>
                  <CaseNumber>{c.caseNumber}</CaseNumber>
                  <CaseCustomer>{c.customerName} - {c.categoryName || "General"}</CaseCustomer>
                </CaseInfo>
                <PriorityBadge $priority={c.priority}>{c.priority}</PriorityBadge>
              </CaseItem>
            ))}
          </CaseList>
        </PickUpSection>
      )}

      <ActionButton
        variant="primary"
        size="lg"
        leftIcon={<MessageSquare size={20} />}
        onClick={() => navigate("/agent/cases")}
      >
        Go to My Cases
      </ActionButton>
    </Container>
  );
};

export default AgentOverview;
