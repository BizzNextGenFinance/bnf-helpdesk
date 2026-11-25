import styled from "styled-components";
import { useNavigate } from "react-router-dom";
import {
  Users,
  MessageSquare,
  Clock,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  ArrowRight,
} from "lucide-react";
import { Card, CardHeader, CardBody } from "../../common/components/Card";
import {
  PageHeader,
  PageHeaderContent,
  PageTitle,
  PageSubtitle,
  getVariantBgColor,
  getVariantColor,
  QuickActionButton,
  QuickActionLabel,
} from "../../common/components/global-styled-components";

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--Space-5);
  margin-bottom: var(--Space-6);
`;

const StatCard = styled(Card)`
  padding: var(--Space-5);
`;

const StatHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--Space-3);
`;

const StatIcon = styled.div`
  width: 48px;
  height: 48px;
  background: ${({ color }) => `${color}15`};
  border-radius: var(--Radius-XL);
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ color }) => color};
`;

const StatTrend = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: ${({ positive }) => (positive ? "var(--Color-Status-Success)" : "var(--Color-Action-Danger)")};
`;

const StatValue = styled.div`
  font-size: 28px;
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
  margin-bottom: var(--Space-1);
`;

const StatLabel = styled.div`
  font-size: var(--Font-Size-Base);
  color: var(--Color-Text-Subtle);
`;

const ContentGrid = styled.div`
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: var(--Space-6);

  @media (max-width: 1200px) {
    grid-template-columns: 1fr;
  }
`;

const RecentActivityList = styled.div`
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
  background: ${({ variant }) => getVariantBgColor(variant)};
  color: ${({ variant }) => getVariantColor(variant)};
`;

const ActivityContent = styled.div`
  flex: 1;
`;

const ActivityTitle = styled.div`
  font-size: var(--Font-Size-Base);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
  margin-bottom: 2px;
`;

const ActivityDescription = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
`;

const ActivityTime = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
`;

const QuickActionsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-3);
`;


const stats = [
  {
    label: "Total Users",
    value: "24",
    trend: "+12%",
    positive: true,
    icon: <Users size={24} />,
    color: "var(--Color-Action-Primary)",
  },
  {
    label: "Active Cases",
    value: "156",
    trend: "-8%",
    positive: false,
    icon: <MessageSquare size={24} />,
    color: "var(--Color-Status-Success)",
  },
  {
    label: "Avg Response Time",
    value: "4.2m",
    trend: "+5%",
    positive: true,
    icon: <Clock size={24} />,
    color: "var(--Color-Status-Warning)",
  },
  {
    label: "SLA Breaches",
    value: "3",
    trend: "-25%",
    positive: true,
    icon: <AlertTriangle size={24} />,
    color: "var(--Color-Action-Danger)",
  },
];

const recentActivities = [
  {
    id: 1,
    title: "New user registered",
    description: "John Doe was added as an Agent",
    time: "5 minutes ago",
    variant: "success",
    icon: <Users size={16} />,
  },
  {
    id: 2,
    title: "SLA breach warning",
    description: "Case #BNF-1234 approaching breach",
    time: "12 minutes ago",
    variant: "warning",
    icon: <Clock size={16} />,
  },
  {
    id: 3,
    title: "Case escalated",
    description: "Case #BNF-1198 escalated to GRO",
    time: "28 minutes ago",
    variant: "error",
    icon: <AlertTriangle size={16} />,
  },
  {
    id: 4,
    title: "Queue updated",
    description: "Loan Queries queue configuration changed",
    time: "1 hour ago",
    variant: "info",
    icon: <MessageSquare size={16} />,
  },
];

const quickActions = [
  { label: "Create New User", path: "/admin/users" },
  { label: "Configure SLA Rules", path: "/admin/sla" },
  { label: "Manage Queues", path: "/admin/queues" },
  { label: "View System Settings", path: "/admin/settings" },
];

const AdminDashboard = () => {
  const navigate = useNavigate();

  return (
    <>
      <PageHeader>
        <PageHeaderContent>
          <PageTitle>Admin Dashboard</PageTitle>
          <PageSubtitle>Monitor and manage your helpdesk system</PageSubtitle>
        </PageHeaderContent>
      </PageHeader>

      <StatsGrid>
        {stats.map((stat, index) => (
          <StatCard key={index}>
            <StatHeader>
              <StatIcon color={stat.color}>{stat.icon}</StatIcon>
              <StatTrend positive={stat.positive}>
                {stat.positive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {stat.trend}
              </StatTrend>
            </StatHeader>
            <StatValue>{stat.value}</StatValue>
            <StatLabel>{stat.label}</StatLabel>
          </StatCard>
        ))}
      </StatsGrid>

      <ContentGrid>
        <Card>
          <CardHeader>Recent Activity</CardHeader>
          <CardBody>
            <RecentActivityList>
              {recentActivities.map((activity) => (
                <ActivityItem key={activity.id}>
                  <ActivityIcon variant={activity.variant}>{activity.icon}</ActivityIcon>
                  <ActivityContent>
                    <ActivityTitle>{activity.title}</ActivityTitle>
                    <ActivityDescription>{activity.description}</ActivityDescription>
                  </ActivityContent>
                  <ActivityTime>{activity.time}</ActivityTime>
                </ActivityItem>
              ))}
            </RecentActivityList>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>Quick Actions</CardHeader>
          <CardBody>
            <QuickActionsList>
              {quickActions.map((action, index) => (
                <QuickActionButton key={index} onClick={() => navigate(action.path)}>
                  <QuickActionLabel>{action.label}</QuickActionLabel>
                  <ArrowRight size={16} color="var(--Color-Text-Subtle)" />
                </QuickActionButton>
              ))}
            </QuickActionsList>
          </CardBody>
        </Card>
      </ContentGrid>
    </>
  );
};

export default AdminDashboard;
