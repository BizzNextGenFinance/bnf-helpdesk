import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import styled from "styled-components";
import {
  AlertTriangle,
  Users,
  Clock,
  CheckCircle,
  Shield,
  TrendingUp,
  MessageSquare,
} from "lucide-react";
import { useCases } from "../../common/hooks/useCases";
import UserService from "../../services/user.service";
import Button from "../../common/components/Button";
import TeamStats from "./TeamStats";
import RegulatoryStats from "./RegulatoryStats";
import SLAMonitor from "./SLAMonitor";

const Container = styled.div`
  padding: var(--Space-6);
  max-width: 1400px;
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

const StatsRow = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: var(--Space-4);
  margin-bottom: var(--Space-6);
`;

export const GROOverview = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { cases, loadCases } = useCases();
  const [agents, setAgents] = useState([]);
  const [teamStats, setTeamStats] = useState({ totalAgents: 0, onlineAgents: 0 });

  useEffect(() => {
    loadCases();
    loadAgents();
  }, []);

  const loadAgents = async () => {
    try {
      const res = await UserService.getAll({ role: "AGENT", status: "ACTIVE" });
      const agentList = res.data?.data || res.data || [];
      setAgents(agentList);
      setTeamStats({
        totalAgents: agentList.length,
        onlineAgents: agentList.filter(a => a.isOnline).length,
      });
    } catch (err) {
      console.error("Failed to load agents:", err);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const escalatedCases = cases.filter(c => c.isEscalated);
  const openCases = cases.filter(c => !["CLOSED", "RESOLVED", "WITHDRAWN"].includes(c.status));
  const pendingCases = cases.filter(c => ["NEW", "ACKNOWLEDGED", "ASSIGNED"].includes(c.status));

  const rbiDaysRemaining = (deadline) => {
    if (!deadline) return null;
    const days = Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24));
    return days;
  };

  const nearingRbiDeadline = cases.filter(c => {
    const days = rbiDaysRemaining(c.slaDeadline);
    return days !== null && days <= 7 && days > 0;
  });

  const breachedRbiDeadline = cases.filter(c => {
    const days = rbiDaysRemaining(c.slaDeadline);
    return days !== null && days <= 0;
  });

  const atRiskSLA = cases.filter(c => {
    if (!c.slaDeadline) return false;
    const h = (new Date(c.slaDeadline) - new Date()) / (1000 * 60 * 60);
    return h > 0 && h <= 4;
  });

  const breachedSLA = cases.filter(c => c.slaDeadline && new Date() > new Date(c.slaDeadline));

  return (
    <Container>
      <Header>
        <Greeting>{getGreeting()}, {user?.firstName || user?.name?.split(" ")[0] || "GRO"}!</Greeting>
        <Subtitle>Grievance Redressal Officer Dashboard - Compliance & Escalation Overview</Subtitle>
      </Header>

      <StatsGrid>
        <StatCard>
          <StatIcon $variant="danger">
            <AlertTriangle size={20} />
          </StatIcon>
          <StatContent>
            <StatValue>{escalatedCases.length}</StatValue>
            <StatLabel>Escalated Cases</StatLabel>
          </StatContent>
        </StatCard>

        <StatCard>
          <StatIcon $variant="primary">
            <MessageSquare size={20} />
          </StatIcon>
          <StatContent>
            <StatValue>{openCases.length}</StatValue>
            <StatLabel>Open Cases</StatLabel>
          </StatContent>
        </StatCard>

        <StatCard>
          <StatIcon $variant="warning">
            <Clock size={20} />
          </StatIcon>
          <StatContent>
            <StatValue>{nearingRbiDeadline.length}</StatValue>
            <StatLabel>Nearing RBI Deadline</StatLabel>
          </StatContent>
        </StatCard>

        <StatCard>
          <StatIcon $variant="success">
            <Users size={20} />
          </StatIcon>
          <StatContent>
            <StatValue>{teamStats.onlineAgents}/{teamStats.totalAgents}</StatValue>
            <StatLabel>Agents Online</StatLabel>
          </StatContent>
        </StatCard>
      </StatsGrid>

      <Section>
        <SectionTitle>Quick Actions</SectionTitle>
        <QuickActions>
          <Button
            variant="primary"
            leftIcon={<MessageSquare size={18} />}
            onClick={() => navigate("/gro/cases")}
          >
            View Cases
          </Button>
          <Button
            variant="secondary"
            leftIcon={<AlertTriangle size={18} />}
            onClick={() => navigate("/gro/cases")}
          >
            View Escalations
          </Button>
        </QuickActions>
      </Section>

      <StatsRow>
        <TeamStats
          totalAgents={teamStats.totalAgents}
          onlineAgents={teamStats.onlineAgents}
          totalCases={cases.length}
          pendingCases={pendingCases.length}
        />
      </StatsRow>

      <StatsRow>
        <RegulatoryStats
          escalatedCount={escalatedCases.length}
          nearingDeadlineCount={nearingRbiDeadline.length}
          breachedCount={breachedRbiDeadline.length}
          totalCases={cases.length}
          escalatedCases={escalatedCases.slice(0, 5)}
          nearingDeadlineCases={nearingRbiDeadline.slice(0, 5)}
          onCaseClick={(caseId) => navigate(`/gro/cases`)}
        />
      </StatsRow>

      <StatsRow>
        <SLAMonitor
          atRiskCount={atRiskSLA.length}
          breachedCount={breachedSLA.length}
          atRiskCases={atRiskSLA.slice(0, 5)}
          breachedCases={breachedSLA.slice(0, 5)}
          onCaseClick={(caseId) => navigate(`/gro/cases`)}
        />
      </StatsRow>
    </Container>
  );
};

export default GROOverview;
