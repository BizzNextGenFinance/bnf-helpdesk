import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import styled from "styled-components";
import {
  Users,
  MessageSquare,
  Clock,
  Database,
  Server,
  Cpu,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  FolderTree,
  Layers,
  FileText,
  Settings,
  BookOpen,
} from "lucide-react";
import AdminService from "../../services/admin.service";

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

// ============ SYSTEM HEALTH CARD ============

const HealthCard = styled.div`
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-XL);
  padding: var(--Space-5);
  margin-bottom: var(--Space-6);
  box-shadow: var(--Shadow-SM);
`;

const HealthHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--Space-4);
  padding-bottom: var(--Space-3);
  border-bottom: 1px solid var(--Color-Border-Default);
`;

const HealthTitle = styled.div`
  font-size: var(--Font-Size-LG);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  display: flex;
  align-items: center;
  gap: var(--Space-3);
`;

const OverallStatus = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  padding: var(--Space-2) var(--Space-4);
  border-radius: var(--Radius-Full);
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Semibold);
  background: ${({ $status }) => {
    if ($status === "healthy") return "var(--Color-Status-Success-Light)";
    if ($status === "degraded") return "var(--Color-Status-Warning-Light)";
    return "var(--Color-Action-Danger-Light)";
  }};
  color: ${({ $status }) => {
    if ($status === "healthy") return "var(--Color-Status-Success)";
    if ($status === "degraded") return "var(--Color-Status-Warning)";
    return "var(--Color-Action-Danger)";
  }};
`;

const ServicesGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--Space-4);

  @media (max-width: 800px) {
    grid-template-columns: 1fr;
  }
`;

const ServiceItem = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  padding: var(--Space-4);
  background: var(--Color-Background-Subtle);
  border-radius: var(--Radius-LG);
`;

const ServiceIcon = styled.div`
  width: 44px;
  height: 44px;
  border-radius: var(--Radius-LG);
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ $status }) => {
    if ($status === "up") return "var(--Color-Status-Success-Light)";
    if ($status === "degraded") return "var(--Color-Status-Warning-Light)";
    return "var(--Color-Action-Danger-Light)";
  }};
  color: ${({ $status }) => {
    if ($status === "up") return "var(--Color-Status-Success)";
    if ($status === "degraded") return "var(--Color-Status-Warning)";
    return "var(--Color-Action-Danger)";
  }};
`;

const ServiceInfo = styled.div`
  flex: 1;
`;

const ServiceName = styled.div`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
`;

const ServiceStatus = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Subtle);
  margin-top: var(--Space-1);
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

// ============ CONFIG OVERVIEW ============

const ConfigList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-3);
`;

const ConfigItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Space-4);
  background: var(--Color-Background-Subtle);
  border-radius: var(--Radius-LG);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: var(--Color-Background-Default);
    box-shadow: var(--Shadow-SM);
  }
`;

const ConfigItemLeft = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
`;

const ConfigIcon = styled.div`
  width: 40px;
  height: 40px;
  border-radius: var(--Radius-MD);
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--Color-Action-Primary-Light);
  color: var(--Color-Action-Primary);
`;

const ConfigLabel = styled.div`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
`;

const ConfigValue = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
  background: var(--Color-Background-Default);
  padding: var(--Space-2) var(--Space-3);
  border-radius: var(--Radius-MD);
`;

// ============ QUICK ACTIONS ============

const QuickActionsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-2);
`;

const QuickAction = styled.button`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Space-4);
  background: var(--Color-Background-Subtle);
  border: 1px solid transparent;
  border-radius: var(--Radius-LG);
  cursor: pointer;
  transition: all 0.2s;
  width: 100%;
  text-align: left;

  &:hover {
    border-color: var(--Color-Action-Primary);
    background: var(--Color-Background-Default);
  }
`;

const QuickActionLabel = styled.div`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
`;

// ============ ACTIVITY LIST ============

const ActivityList = styled.div`
  display: flex;
  flex-direction: column;
`;

const ActivityItem = styled.div`
  display: flex;
  align-items: flex-start;
  gap: var(--Space-3);
  padding: var(--Space-4) 0;
  border-bottom: 1px solid var(--Color-Border-Default);

  &:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  &:first-child {
    padding-top: 0;
  }
`;

const ActivityIcon = styled.div`
  width: 36px;
  height: 36px;
  border-radius: var(--Radius-Full);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: var(--Color-Background-Subtle);
  color: var(--Color-Text-Subtle);
`;

const ActivityContent = styled.div`
  flex: 1;
  min-width: 0;
`;

const ActivityTitle = styled.div`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
  margin-bottom: var(--Space-1);
`;

const ActivityMeta = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Subtle);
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

const formatTimeAgo = (timestamp) => {
  if (!timestamp) return "";
  const now = new Date();
  const date = new Date(timestamp);
  const seconds = Math.floor((now - date) / 1000);

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
};

const getServiceIcon = (name) => {
  switch (name.toLowerCase()) {
    case "database":
      return <Database size={20} />;
    case "redis":
      return <Server size={20} />;
    case "ai service":
      return <Cpu size={20} />;
    default:
      return <Server size={20} />;
  }
};

const getStatusIcon = (status) => {
  switch (status) {
    case "up":
      return <CheckCircle size={16} />;
    case "degraded":
      return <AlertTriangle size={16} />;
    default:
      return <XCircle size={16} />;
  }
};

// ============ MAIN COMPONENT ============

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const response = await AdminService.getDashboard();
      setDashboardData(response.data?.data || response.data);
    } catch (error) {
      console.error("Failed to load admin dashboard:", error);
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

  const { systemHealth, userStats, caseStats, configStats, recentActivity } =
    dashboardData || {};

  const quickActions = [
    { label: "Manage Users", path: "/admin/users", icon: <Users size={16} /> },
    { label: "Configure Categories", path: "/admin/categories", icon: <FolderTree size={16} /> },
    { label: "SLA Rules", path: "/admin/sla", icon: <Clock size={16} /> },
    { label: "Knowledge Base", path: "/admin/knowledge", icon: <BookOpen size={16} /> },
    { label: "System Settings", path: "/admin/settings", icon: <Settings size={16} /> },
  ];

  return (
    <Container>
      <Header>
        <HeaderContent>
          <Greeting>
            {getGreeting()}, {user?.firstName || user?.name?.split(" ")[0] || "Admin"}!
          </Greeting>
          <Subtitle>System administration and configuration</Subtitle>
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

      <HealthCard>
        <HealthHeader>
          <HealthTitle>
            <Server size={20} />
            System Health
          </HealthTitle>
          <OverallStatus $status={systemHealth?.overall || "healthy"}>
            {getStatusIcon(systemHealth?.overall === "healthy" ? "up" : systemHealth?.overall === "degraded" ? "degraded" : "down")}
            {systemHealth?.overall === "healthy" ? "All Systems Operational" :
             systemHealth?.overall === "degraded" ? "Degraded Performance" : "System Issues"}
          </OverallStatus>
        </HealthHeader>

        <ServicesGrid>
          {systemHealth?.services?.map((service, idx) => (
            <ServiceItem key={idx}>
              <ServiceIcon $status={service.status}>
                {getServiceIcon(service.name)}
              </ServiceIcon>
              <ServiceInfo>
                <ServiceName>{service.name}</ServiceName>
                <ServiceStatus>
                  {service.status === "up" ? "Connected" : service.status === "degraded" ? "Degraded" : "Disconnected"}
                  {service.latency && ` • ${service.latency}ms`}
                </ServiceStatus>
              </ServiceInfo>
              {getStatusIcon(service.status)}
            </ServiceItem>
          ))}
        </ServicesGrid>
      </HealthCard>

      <StatsGrid>
        <StatCard>
          <StatIcon $variant="primary">
            <Users size={26} />
          </StatIcon>
          <StatContent>
            <StatValue>{userStats?.total || 0}</StatValue>
            <StatLabel>Total Users ({userStats?.active || 0} active)</StatLabel>
          </StatContent>
        </StatCard>

        <StatCard>
          <StatIcon $variant="success">
            <MessageSquare size={26} />
          </StatIcon>
          <StatContent>
            <StatValue>{caseStats?.totalActive || 0}</StatValue>
            <StatLabel>Active Cases</StatLabel>
          </StatContent>
        </StatCard>

        <StatCard>
          <StatIcon $variant="warning">
            <FileText size={26} />
          </StatIcon>
          <StatContent>
            <StatValue>{configStats?.knowledgeDocs || 0}</StatValue>
            <StatLabel>Knowledge Docs</StatLabel>
          </StatContent>
        </StatCard>

        <StatCard>
          <StatIcon $variant="danger">
            <Clock size={26} />
          </StatIcon>
          <StatContent>
            <StatValue>{configStats?.slaConfigs || 0}</StatValue>
            <StatLabel>SLA Configs</StatLabel>
          </StatContent>
        </StatCard>
      </StatsGrid>

      <TwoColumnGrid>
        <CardWrapper>
          <SectionHeader>
            <SectionTitle>
              <Settings size={18} />
              Configuration Overview
            </SectionTitle>
          </SectionHeader>

          <ConfigList>
            <ConfigItem onClick={() => navigate("/admin/users")}>
              <ConfigItemLeft>
                <ConfigIcon>
                  <Users size={18} />
                </ConfigIcon>
                <ConfigLabel>Users</ConfigLabel>
              </ConfigItemLeft>
              <ConfigValue>
                {userStats?.byRole?.AGENT || 0} Agents • {userStats?.byRole?.GRO || 0} GROs • {userStats?.byRole?.ADMIN || 0} Admins
                <ArrowRight size={14} />
              </ConfigValue>
            </ConfigItem>

            <ConfigItem onClick={() => navigate("/admin/categories")}>
              <ConfigItemLeft>
                <ConfigIcon>
                  <FolderTree size={18} />
                </ConfigIcon>
                <ConfigLabel>Categories</ConfigLabel>
              </ConfigItemLeft>
              <ConfigValue>
                {configStats?.categories || 0} configured
                <ArrowRight size={14} />
              </ConfigValue>
            </ConfigItem>

            <ConfigItem onClick={() => navigate("/admin/queues")}>
              <ConfigItemLeft>
                <ConfigIcon>
                  <Layers size={18} />
                </ConfigIcon>
                <ConfigLabel>Queues</ConfigLabel>
              </ConfigItemLeft>
              <ConfigValue>
                {configStats?.queues || 0} active
                <ArrowRight size={14} />
              </ConfigValue>
            </ConfigItem>

            <ConfigItem onClick={() => navigate("/admin/sla")}>
              <ConfigItemLeft>
                <ConfigIcon>
                  <Clock size={18} />
                </ConfigIcon>
                <ConfigLabel>SLA Rules</ConfigLabel>
              </ConfigItemLeft>
              <ConfigValue>
                {configStats?.slaConfigs || 0} rules
                <ArrowRight size={14} />
              </ConfigValue>
            </ConfigItem>
          </ConfigList>
        </CardWrapper>

        <CardWrapper>
          <SectionHeader>
            <SectionTitle>Quick Actions</SectionTitle>
          </SectionHeader>

          <QuickActionsList>
            {quickActions.map((action, idx) => (
              <QuickAction key={idx} onClick={() => navigate(action.path)}>
                <QuickActionLabel>{action.label}</QuickActionLabel>
                <ArrowRight size={16} color="var(--Color-Text-Subtle)" />
              </QuickAction>
            ))}
          </QuickActionsList>
        </CardWrapper>
      </TwoColumnGrid>

      <CardWrapper style={{ marginTop: "var(--Space-5)" }}>
        <SectionHeader>
          <SectionTitle>Recent System Activity</SectionTitle>
        </SectionHeader>

        {recentActivity?.length > 0 ? (
          <ActivityList>
            {recentActivity.slice(0, 8).map((activity) => (
              <ActivityItem key={activity.id}>
                <ActivityIcon>
                  <Settings size={16} />
                </ActivityIcon>
                <ActivityContent>
                  <ActivityTitle>{activity.description}</ActivityTitle>
                  <ActivityMeta>
                    {activity.performedByName || "System"} • {formatTimeAgo(activity.timestamp)}
                  </ActivityMeta>
                </ActivityContent>
              </ActivityItem>
            ))}
          </ActivityList>
        ) : (
          <EmptyState>
            <Settings size={32} />
            <div>No recent activity</div>
          </EmptyState>
        )}
      </CardWrapper>
    </Container>
  );
};

export default AdminDashboard;
