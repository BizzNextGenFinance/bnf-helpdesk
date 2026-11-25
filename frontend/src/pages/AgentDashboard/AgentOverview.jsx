import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import styled from "styled-components";
import {
  MessageSquare,
  Clock,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Inbox,
} from "lucide-react";
import { useCases } from "../../common/hooks/useCases";
import Button from "../../common/components/Button";

const Container = styled.div`
  padding: var(--Space-6);
  max-width: 1200px;
  margin: 0 auto;
`;

const Header = styled.div`
  margin-bottom: var(--Space-6);
`;

const Greeting = styled.h1`
  font-size: var(--Font-Size-2XL);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
  margin: 0 0 var(--Space-2) 0;
`;

const Subtitle = styled.p`
  font-size: var(--Font-Size-MD);
  color: var(--Color-Text-Subtle);
  margin: 0;
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--Space-4);
  margin-bottom: var(--Space-6);
`;

const StatCard = styled.div`
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-LG);
  padding: var(--Space-4);
  display: flex;
  align-items: flex-start;
  gap: var(--Space-3);
`;

const StatIcon = styled.div`
  width: 40px;
  height: 40px;
  border-radius: var(--Radius-MD);
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ $variant }) => {
    switch ($variant) {
      case "primary": return "var(--Color-Action-Primary-Light)";
      case "warning": return "var(--Color-Status-Warning-Light)";
      case "success": return "var(--Color-Status-Success-Light)";
      case "danger": return "var(--Color-Status-Error-Light)";
      default: return "var(--Color-Background-Subtle)";
    }
  }};
  color: ${({ $variant }) => {
    switch ($variant) {
      case "primary": return "var(--Color-Action-Primary)";
      case "warning": return "var(--Color-Status-Warning)";
      case "success": return "var(--Color-Status-Success)";
      case "danger": return "var(--Color-Status-Error)";
      default: return "var(--Color-Text-Subtle)";
    }
  }};
`;

const StatContent = styled.div`
  flex: 1;
`;

const StatValue = styled.div`
  font-size: var(--Font-Size-2XL);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
  line-height: 1;
`;

const StatLabel = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  margin-top: var(--Space-1);
`;

const Section = styled.div`
  margin-bottom: var(--Space-6);
`;

const SectionTitle = styled.h2`
  font-size: var(--Font-Size-LG);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  margin: 0 0 var(--Space-4) 0;
`;

const QuickActions = styled.div`
  display: flex;
  gap: var(--Space-3);
  flex-wrap: wrap;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: var(--Space-8);
  background: var(--Color-Background-Subtle);
  border-radius: var(--Radius-LG);
  color: var(--Color-Text-Muted);
`;

export const AgentOverview = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { cases, loadCases } = useCases();
  const [stats, setStats] = useState({
    openCases: 0,
    pendingResponse: 0,
    resolvedToday: 0,
    slaAtRisk: 0,
  });

  useEffect(() => {
    loadCases();
  }, []);

  useEffect(() => {
    if (cases.length > 0) {
      const today = new Date().toDateString();
      setStats({
        openCases: cases.filter((c) =>
          !["CLOSED", "RESOLVED", "WITHDRAWN"].includes(c.status)
        ).length,
        pendingResponse: cases.filter((c) =>
          c.status === "AWAIT_CUSTOMER"
        ).length,
        resolvedToday: cases.filter((c) =>
          c.status === "RESOLVED" &&
          new Date(c.resolvedAt).toDateString() === today
        ).length,
        slaAtRisk: cases.filter((c) =>
          c.slaDeadline && new Date(c.slaDeadline) < new Date(Date.now() + 30 * 60 * 1000)
        ).length,
      });
    }
  }, [cases]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  return (
    <Container>
      <Header>
        <Greeting>{getGreeting()}, {user?.firstName || user?.name?.split(" ")[0] || "Agent"}!</Greeting>
        <Subtitle>Here's an overview of your cases today</Subtitle>
      </Header>

      <StatsGrid>
        <StatCard>
          <StatIcon $variant="primary">
            <Inbox size={20} />
          </StatIcon>
          <StatContent>
            <StatValue>{stats.openCases}</StatValue>
            <StatLabel>Open Cases</StatLabel>
          </StatContent>
        </StatCard>

        <StatCard>
          <StatIcon $variant="warning">
            <Clock size={20} />
          </StatIcon>
          <StatContent>
            <StatValue>{stats.pendingResponse}</StatValue>
            <StatLabel>Awaiting Customer</StatLabel>
          </StatContent>
        </StatCard>

        <StatCard>
          <StatIcon $variant="success">
            <CheckCircle size={20} />
          </StatIcon>
          <StatContent>
            <StatValue>{stats.resolvedToday}</StatValue>
            <StatLabel>Resolved Today</StatLabel>
          </StatContent>
        </StatCard>

        <StatCard>
          <StatIcon $variant="danger">
            <AlertTriangle size={20} />
          </StatIcon>
          <StatContent>
            <StatValue>{stats.slaAtRisk}</StatValue>
            <StatLabel>SLA At Risk</StatLabel>
          </StatContent>
        </StatCard>
      </StatsGrid>

      <Section>
        <SectionTitle>Quick Actions</SectionTitle>
        <QuickActions>
          <Button
            variant="primary"
            leftIcon={<MessageSquare size={18} />}
            onClick={() => navigate("/agent/cases")}
          >
            View My Cases
          </Button>
          <Button
            variant="secondary"
            leftIcon={<TrendingUp size={18} />}
            onClick={() => navigate("/agent/cases")}
          >
            Pick Up Case
          </Button>
        </QuickActions>
      </Section>

      {stats.openCases === 0 && (
        <EmptyState>
          <Inbox size={48} style={{ marginBottom: 16, opacity: 0.5 }} />
          <div style={{ fontSize: "var(--Font-Size-MD)", fontWeight: 500, marginBottom: 8 }}>
            No open cases
          </div>
          <div>You're all caught up! Check back later for new cases.</div>
        </EmptyState>
      )}
    </Container>
  );
};

export default AgentOverview;
