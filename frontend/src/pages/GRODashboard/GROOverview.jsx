import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import styled from "styled-components";
import {
  AlertTriangle,
  AlertCircle,
  Users,
  ArrowRight,
  RefreshCw,
  TrendingUp,
  CheckCircle,
  Clock,
  BarChart3,
} from "lucide-react";
import { CaseService } from "../../services/case.service";
import ComplaintPatterns from "./ComplaintPatterns";
import PendingApprovals from "./PendingApprovals";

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

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
`;

// ============ ALERT STRIP ============

const AlertStrip = styled.div`
  background: var(--Color-Action-Danger-Light);
  border: 2px solid var(--Color-Action-Danger-Border);
  border-radius: var(--Radius-XL);
  padding: var(--Space-4) var(--Space-5);
  margin-bottom: var(--Space-6);
  display: flex;
  align-items: center;
  gap: var(--Space-5);
  box-shadow: var(--Shadow-MD);
`;

const AlertStripIcon = styled.div`
  width: 48px;
  height: 48px;
  border-radius: var(--Radius-LG);
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--Color-Action-Danger);
  color: var(--Color-Text-Inverse);
  flex-shrink: 0;
`;

const AlertStripContent = styled.div`
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  gap: var(--Space-4);
`;

const AlertStripItem = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Action-Danger);
  font-weight: var(--Font-Weight-Semibold);

  &::after {
    content: "•";
    margin-left: var(--Space-2);
    color: var(--Color-Action-Danger-Border);
  }

  &:last-child::after {
    display: none;
  }
`;

const AlertStripAction = styled.button`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  padding: var(--Space-3) var(--Space-5);
  background: var(--Color-Action-Danger);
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

// ============ GAUGE ============

const GaugeCard = styled(StatCard)`
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: var(--Space-4);
`;

const GaugeContainer = styled.div`
  position: relative;
  width: 90px;
  height: 90px;
`;

const GaugeSvg = styled.svg`
  transform: rotate(-90deg);
  width: 100%;
  height: 100%;
`;

const GaugeBackground = styled.circle`
  fill: none;
  stroke: var(--Color-Border-Default);
  stroke-width: 8;
`;

const GaugeProgress = styled.circle`
  fill: none;
  stroke: ${({ $value }) => {
    if ($value >= 90) return "var(--Color-Status-Success)";
    if ($value >= 70) return "var(--Color-Status-Warning)";
    return "var(--Color-Action-Danger)";
  }};
  stroke-width: 8;
  stroke-linecap: round;
  stroke-dasharray: ${({ $value }) => `${($value / 100) * 251.2} 251.2`};
  transition: stroke-dasharray 0.5s ease;
`;

const GaugeValue = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: var(--Font-Size-XL);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
`;

const GaugeLabel = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  font-weight: var(--Font-Weight-Medium);
  margin-top: var(--Space-2);
`;

// ============ TWO COLUMN LAYOUT ============

const TwoColumnGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 400px;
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

// ============ TEAM OVERVIEW ============

const TeamList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-3);
`;

const TeamMember = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  padding: var(--Space-3);
  background: var(--Color-Background-Subtle);
  border-radius: var(--Radius-LG);
`;

const Avatar = styled.div`
  width: 40px;
  height: 40px;
  border-radius: var(--Radius-Full);
  background: var(--Color-Action-Primary-Light);
  color: var(--Color-Action-Primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: var(--Font-Weight-Bold);
  font-size: var(--Font-Size-SM);
  flex-shrink: 0;
  position: relative;
`;

const OnlineIndicator = styled.div`
  position: absolute;
  bottom: 0;
  right: 0;
  width: 12px;
  height: 12px;
  border-radius: var(--Radius-Full);
  background: ${({ $online }) => $online ? "var(--Color-Status-Success)" : "var(--Color-Text-Muted)"};
  border: 2px solid var(--Color-Background-Subtle);
`;

const MemberInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const MemberName = styled.div`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const MemberStats = styled.div`
  display: flex;
  gap: var(--Space-3);
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Subtle);
  margin-top: var(--Space-1);
`;

const SlaBar = styled.div`
  width: 60px;
  height: 6px;
  border-radius: var(--Radius-Full);
  background: var(--Color-Border-Default);
  overflow: hidden;
`;

const SlaBarFill = styled.div`
  height: 100%;
  border-radius: var(--Radius-Full);
  width: ${({ $value }) => `${$value}%`};
  background: ${({ $value }) => {
    if ($value >= 90) return "var(--Color-Status-Success)";
    if ($value >= 70) return "var(--Color-Status-Warning)";
    return "var(--Color-Action-Danger)";
  }};
  transition: width 0.3s ease;
`;

// ============ TODAY'S ACTIVITY ============

const ActivityList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-4);
`;

const ActivityItem = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
`;

const ActivityLabel = styled.div`
  flex: 1;
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Default);
`;

const ActivityBar = styled.div`
  flex: 2;
  display: flex;
  align-items: center;
  gap: var(--Space-2);
`;

const ActivityBarTrack = styled.div`
  flex: 1;
  height: 8px;
  border-radius: var(--Radius-Full);
  background: var(--Color-Border-Default);
  overflow: hidden;
`;

const ActivityBarFill = styled.div`
  height: 100%;
  border-radius: var(--Radius-Full);
  width: ${({ $percent }) => `${Math.min($percent, 100)}%`};
  background: ${({ $variant }) => {
    if ($variant === "primary") return "var(--Color-Action-Primary)";
    if ($variant === "success") return "var(--Color-Status-Success)";
    return "var(--Color-Status-Info)";
  }};
  transition: width 0.3s ease;
`;

const ActivityValue = styled.div`
  min-width: 32px;
  text-align: right;
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
`;

// ============ TREND CHART ============

const TrendCard = styled(CardWrapper)``;

const TrendChart = styled.div`
  display: flex;
  align-items: flex-end;
  gap: var(--Space-2);
  height: 80px;
  padding-top: var(--Space-4);
`;

const TrendBar = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--Space-1);
`;

const TrendBarFill = styled.div`
  width: 100%;
  min-height: 4px;
  height: ${({ $height }) => `${$height}%`};
  background: var(--Color-Action-Primary);
  border-radius: var(--Radius-SM) var(--Radius-SM) 0 0;
  transition: height 0.3s ease;
`;

const TrendLabel = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
  white-space: nowrap;
`;

const TrendValue = styled.div`
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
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

// ============ HELPERS ============

const formatSlaTime = (minutes) => {
  if (minutes == null) return "";
  if (minutes <= 0) return "Breached";
  if (minutes < 60) return `${minutes}m left`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m left` : `${hours}h left`;
};

const getInitials = (name) => {
  if (!name) return "?";
  const parts = name.split(" ");
  return parts.length > 1
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

const getDayName = (dateStr) => {
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yest";

  return date.toLocaleDateString("en-US", { weekday: "short" });
};

// ============ MAIN COMPONENT ============

export const GROOverview = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const response = await CaseService.getGRODashboard();
      setDashboardData(response.data?.data || response.data);
    } catch (error) {
      console.error("Failed to load GRO dashboard:", error);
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
    navigate(`/gro/cases?selected=${caseId}`);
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

  const { alerts, myEscalations, teamSlaAtRisk, teamOverview, todayStats, escalationTrend } =
    dashboardData || {};

  const hasAlerts =
    (alerts?.escalationsWaiting > 0) ||
    (alerts?.slaBreachedTeam > 0) ||
    (alerts?.unassignedEscalated > 0);

  const maxTrendCount = Math.max(...(escalationTrend?.map((d) => d.count) || [1]), 1);
  const maxTodayValue = Math.max(
    todayStats?.escalationsHandled || 0,
    todayStats?.casesResolved || 0,
    todayStats?.casesClosed || 0,
    1
  );

  return (
    <Container>
      <Header>
        <HeaderContent>
          <Greeting>
            {getGreeting()}, {user?.firstName || user?.name?.split(" ")[0] || "GRO"}!
          </Greeting>
          <Subtitle>Team oversight and escalation management</Subtitle>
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

      {hasAlerts && (
        <AlertStrip>
          <AlertStripIcon>
            <AlertCircle size={24} />
          </AlertStripIcon>
          <AlertStripContent>
            {alerts?.escalationsWaiting > 0 && (
              <AlertStripItem>
                {alerts.escalationsWaiting} escalation{alerts.escalationsWaiting > 1 ? "s" : ""} waiting
              </AlertStripItem>
            )}
            {alerts?.slaBreachedTeam > 0 && (
              <AlertStripItem>
                {alerts.slaBreachedTeam} SLA breached team-wide
              </AlertStripItem>
            )}
            {alerts?.unassignedEscalated > 0 && (
              <AlertStripItem>
                {alerts.unassignedEscalated} unassigned escalated
              </AlertStripItem>
            )}
          </AlertStripContent>
          <AlertStripAction onClick={() => navigate("/gro/cases")}>
            View All
            <ArrowRight size={18} />
          </AlertStripAction>
        </AlertStrip>
      )}

      <StatsGrid>
        <StatCard>
          <StatIcon $variant="primary">
            <TrendingUp size={26} />
          </StatIcon>
          <StatContent>
            <StatValue>{myEscalations?.total || 0}</StatValue>
            <StatLabel>My Escalations</StatLabel>
          </StatContent>
        </StatCard>

        <StatCard>
          <StatIcon $variant="danger">
            <AlertTriangle size={26} />
          </StatIcon>
          <StatContent>
            <StatValue>{alerts?.slaBreachedTeam || 0}</StatValue>
            <StatLabel>Team SLA Breached</StatLabel>
          </StatContent>
        </StatCard>

        <StatCard>
          <StatIcon $variant="warning">
            <Clock size={26} />
          </StatIcon>
          <StatContent>
            <StatValue>{teamSlaAtRisk?.count || 0}</StatValue>
            <StatLabel>Team SLA At Risk</StatLabel>
          </StatContent>
        </StatCard>

        <GaugeCard>
          <GaugeContainer>
            <GaugeSvg viewBox="0 0 100 100">
              <GaugeBackground cx="50" cy="50" r="40" />
              <GaugeProgress
                cx="50"
                cy="50"
                r="40"
                $value={teamOverview?.slaCompliance || 0}
              />
            </GaugeSvg>
            <GaugeValue>{teamOverview?.slaCompliance || 0}%</GaugeValue>
          </GaugeContainer>
          <GaugeLabel>Team SLA Compliance</GaugeLabel>
        </GaugeCard>
      </StatsGrid>

      <TwoColumnGrid>
        <CardWrapper>
          <SectionHeader>
            <SectionTitle>
              My Escalated Cases
              {myEscalations?.total > 0 && (
                <Badge $variant="danger">{myEscalations.total}</Badge>
              )}
            </SectionTitle>
            <ViewAllLink onClick={() => navigate("/gro/cases?filter=escalated")}>
              View All <ArrowRight size={14} />
            </ViewAllLink>
          </SectionHeader>

          {myEscalations?.cases?.length > 0 ? (
            <CaseList>
              {myEscalations.cases.map((c) => (
                <CaseItem key={c.id} onClick={() => handleCaseClick(c.id)}>
                  <CaseIndicator $variant="danger" />
                  <CaseInfo>
                    <CaseNumber>{c.caseNumber}</CaseNumber>
                    <CaseCustomer>{c.customerName}</CaseCustomer>
                  </CaseInfo>
                  <PriorityBadge $priority={c.priority}>{c.priority}</PriorityBadge>
                </CaseItem>
              ))}
            </CaseList>
          ) : (
            <EmptyState>
              <CheckCircle size={32} />
              <div>No escalated cases</div>
            </EmptyState>
          )}
        </CardWrapper>

        <CardWrapper>
          <SectionHeader>
            <SectionTitle>
              Team Overview
              <Badge>
                {teamOverview?.onlineAgents || 0}/{teamOverview?.totalAgents || 0}
              </Badge>
            </SectionTitle>
          </SectionHeader>

          {teamOverview?.members?.length > 0 ? (
            <TeamList>
              {teamOverview.members.map((member) => (
                <TeamMember key={member.id}>
                  <Avatar>
                    {getInitials(member.name)}
                    <OnlineIndicator $online={member.isOnline} />
                  </Avatar>
                  <MemberInfo>
                    <MemberName>{member.name}</MemberName>
                    <MemberStats>
                      <div>{member.openCases} cases</div>
                      {member.slaBreached > 0 && (
                        <div style={{ color: "var(--Color-Action-Danger)" }}>
                          {member.slaBreached} breached
                        </div>
                      )}
                    </MemberStats>
                  </MemberInfo>
                  <div style={{ display: "flex", alignItems: "center", gap: "var(--Space-2)" }}>
                    <SlaBar>
                      <SlaBarFill $value={member.slaCompliance} />
                    </SlaBar>
                    <div
                      style={{
                        fontSize: "var(--Font-Size-XS)",
                        fontWeight: "var(--Font-Weight-Semibold)",
                        color:
                          member.slaCompliance >= 90
                            ? "var(--Color-Status-Success)"
                            : member.slaCompliance >= 70
                            ? "var(--Color-Status-Warning)"
                            : "var(--Color-Action-Danger)",
                      }}
                    >
                      {member.slaCompliance}%
                    </div>
                  </div>
                </TeamMember>
              ))}
            </TeamList>
          ) : (
            <EmptyState>
              <Users size={32} />
              <div>No team members</div>
            </EmptyState>
          )}
        </CardWrapper>
      </TwoColumnGrid>

      <TwoColumnGrid>
        <CardWrapper>
          <SectionHeader>
            <SectionTitle>
              Team SLA At Risk
              {teamSlaAtRisk?.count > 0 && (
                <Badge $variant="warning">{teamSlaAtRisk.count}</Badge>
              )}
            </SectionTitle>
          </SectionHeader>

          {teamSlaAtRisk?.cases?.length > 0 ? (
            <CaseList>
              {teamSlaAtRisk.cases.slice(0, 5).map((c) => (
                <CaseItem key={c.id} onClick={() => handleCaseClick(c.id)}>
                  <CaseIndicator $variant="warning" />
                  <CaseInfo>
                    <CaseNumber>{c.caseNumber}</CaseNumber>
                    <CaseCustomer>{c.customerName}</CaseCustomer>
                  </CaseInfo>
                  <CaseTime $urgent={c.slaMinutesRemaining <= 30}>
                    {formatSlaTime(c.slaMinutesRemaining)}
                  </CaseTime>
                </CaseItem>
              ))}
            </CaseList>
          ) : (
            <EmptyState>
              <CheckCircle size={32} />
              <div>No cases at risk</div>
            </EmptyState>
          )}
        </CardWrapper>

        <CardWrapper>
          <SectionHeader>
            <SectionTitle>
              <BarChart3 size={18} />
              Today&apos;s Activity
            </SectionTitle>
          </SectionHeader>

          <ActivityList>
            <ActivityItem>
              <ActivityLabel>Escalations Handled</ActivityLabel>
              <ActivityBar>
                <ActivityBarTrack>
                  <ActivityBarFill
                    $variant="primary"
                    $percent={(todayStats?.escalationsHandled / maxTodayValue) * 100 || 0}
                  />
                </ActivityBarTrack>
                <ActivityValue>{todayStats?.escalationsHandled || 0}</ActivityValue>
              </ActivityBar>
            </ActivityItem>

            <ActivityItem>
              <ActivityLabel>Cases Resolved</ActivityLabel>
              <ActivityBar>
                <ActivityBarTrack>
                  <ActivityBarFill
                    $variant="success"
                    $percent={(todayStats?.casesResolved / maxTodayValue) * 100 || 0}
                  />
                </ActivityBarTrack>
                <ActivityValue>{todayStats?.casesResolved || 0}</ActivityValue>
              </ActivityBar>
            </ActivityItem>

            <ActivityItem>
              <ActivityLabel>Cases Closed</ActivityLabel>
              <ActivityBar>
                <ActivityBarTrack>
                  <ActivityBarFill
                    $variant="primary"
                    $percent={(todayStats?.casesClosed / maxTodayValue) * 100 || 0}
                  />
                </ActivityBarTrack>
                <ActivityValue>{todayStats?.casesClosed || 0}</ActivityValue>
              </ActivityBar>
            </ActivityItem>
          </ActivityList>
        </CardWrapper>
      </TwoColumnGrid>

      <TrendCard>
        <SectionHeader>
          <SectionTitle>
            <TrendingUp size={18} />
            Escalation Trend (Last 7 Days)
          </SectionTitle>
        </SectionHeader>

        <TrendChart>
          {escalationTrend?.map((day, idx) => (
            <TrendBar key={idx}>
              <TrendValue>{day.count}</TrendValue>
              <TrendBarFill $height={(day.count / maxTrendCount) * 100 || 5} />
              <TrendLabel>{getDayName(day.date)}</TrendLabel>
            </TrendBar>
          ))}
        </TrendChart>
      </TrendCard>

      <PendingApprovals onCaseClick={handleCaseClick} />

      <ComplaintPatterns onCaseClick={handleCaseClick} />
    </Container>
  );
};

export default GROOverview;
