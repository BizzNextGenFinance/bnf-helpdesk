import { useEffect, useState, useCallback } from "react";
import { useSelector } from "react-redux";
import styled from "styled-components";
import {
  Bot,
  Users,
  Star,
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  MessageSquare,
  CheckCircle,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
} from "lucide-react";
import ExecutiveService from "../../services/executive.service";

// ============ LAYOUT ============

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

const Title = styled.h1`
  font-size: var(--Font-Size-3XL);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
  margin-bottom: var(--Space-2);
`;

const Subtitle = styled.div`
  font-size: var(--Font-Size-MD);
  color: var(--Color-Text-Subtle);
`;

const HeaderActions = styled.div`
  display: flex;
  gap: var(--Space-3);
  align-items: center;
`;

const PeriodSelect = styled.select`
  padding: var(--Space-2) var(--Space-4);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-MD);
  background: var(--Color-Background-Default);
  color: var(--Color-Text-Default);
  font-size: var(--Font-Size-SM);
  cursor: pointer;

  &:focus {
    outline: none;
    border-color: var(--Color-Action-Primary);
  }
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

  &:hover {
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

// ============ METRICS GRID ============

const MetricsGrid = styled.div`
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

const MetricCard = styled.div`
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-XL);
  padding: var(--Space-5);
  box-shadow: var(--Shadow-SM);
  transition: all 0.2s;

  &:hover {
    border-color: var(--Color-Border-Bold);
    box-shadow: var(--Shadow-MD);
  }
`;

const MetricHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: var(--Space-3);
`;

const MetricIcon = styled.div`
  width: 48px;
  height: 48px;
  border-radius: var(--Radius-LG);
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ $variant }) => {
    switch ($variant) {
      case "primary": return "var(--Color-Action-Primary-Light)";
      case "success": return "var(--Color-Status-Success-Light)";
      case "warning": return "var(--Color-Status-Warning-Light)";
      case "info": return "var(--Color-Status-Info-Light)";
      default: return "var(--Color-Background-Subtle)";
    }
  }};
  color: ${({ $variant }) => {
    switch ($variant) {
      case "primary": return "var(--Color-Action-Primary)";
      case "success": return "var(--Color-Status-Success)";
      case "warning": return "var(--Color-Status-Warning)";
      case "info": return "var(--Color-Status-Info)";
      default: return "var(--Color-Text-Subtle)";
    }
  }};
`;

const MetricChange = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Semibold);
  padding: var(--Space-1) var(--Space-2);
  border-radius: var(--Radius-SM);
  background: ${({ $positive }) =>
    $positive ? "var(--Color-Status-Success-Light)" : "var(--Color-Action-Danger-Light)"};
  color: ${({ $positive }) =>
    $positive ? "var(--Color-Status-Success)" : "var(--Color-Action-Danger)"};
`;

const MetricValue = styled.div`
  font-size: var(--Font-Size-4XL);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Text-Bold);
  line-height: 1;
  margin-bottom: var(--Space-1);
`;

const MetricLabel = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  font-weight: var(--Font-Weight-Medium);
`;

// ============ CHARTS SECTION ============

const ChartsGrid = styled.div`
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: var(--Space-5);
  margin-bottom: var(--Space-6);

  @media (max-width: 1000px) {
    grid-template-columns: 1fr;
  }
`;

const ChartCard = styled.div`
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-XL);
  padding: var(--Space-5);
  box-shadow: var(--Shadow-SM);
`;

const ChartHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--Space-4);
  padding-bottom: var(--Space-3);
  border-bottom: 1px solid var(--Color-Border-Default);
`;

const ChartTitle = styled.div`
  font-size: var(--Font-Size-LG);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
`;

// ============ RESOLUTION BREAKDOWN ============

const BreakdownList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-3);
`;

const BreakdownItem = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
`;

const BreakdownBar = styled.div`
  flex: 1;
  height: 32px;
  background: var(--Color-Background-Subtle);
  border-radius: var(--Radius-MD);
  overflow: hidden;
  position: relative;
`;

const BreakdownFill = styled.div`
  height: 100%;
  background: ${({ $color }) => $color || "var(--Color-Action-Primary)"};
  border-radius: var(--Radius-MD);
  transition: width 0.5s ease;
  display: flex;
  align-items: center;
  padding-left: var(--Space-3);
`;

const BreakdownLabel = styled.div`
  width: 120px;
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Default);
`;

const BreakdownValue = styled.div`
  width: 80px;
  text-align: right;
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
`;

// ============ TREND CHART ============

const TrendContainer = styled.div`
  height: 300px;
  display: flex;
  flex-direction: column;
`;

const TrendChart = styled.div`
  flex: 1;
  display: flex;
  align-items: flex-end;
  gap: var(--Space-1);
  padding: var(--Space-4) 0;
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
  max-width: 40px;
  background: ${({ $isAi }) =>
    $isAi ? "var(--Color-Action-Primary)" : "var(--Color-Background-Subtle)"};
  border-radius: var(--Radius-SM) var(--Radius-SM) 0 0;
  transition: height 0.3s ease;
  position: relative;

  &:hover::after {
    content: attr(data-value);
    position: absolute;
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%);
    background: var(--Color-Background-Bold);
    color: var(--Color-Text-Inverse);
    padding: var(--Space-1) var(--Space-2);
    border-radius: var(--Radius-SM);
    font-size: var(--Font-Size-XS);
    white-space: nowrap;
  }
`;

const TrendLabel = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
  writing-mode: vertical-rl;
  text-orientation: mixed;
  transform: rotate(180deg);
  max-height: 60px;
  overflow: hidden;
  text-overflow: ellipsis;
`;

// ============ CSAT SECTION ============

const CsatGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--Space-5);

  @media (max-width: 800px) {
    grid-template-columns: 1fr;
  }
`;

const CsatItem = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-4);
  padding: var(--Space-4);
  background: var(--Color-Background-Subtle);
  border-radius: var(--Radius-LG);
`;

const CsatScore = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  font-size: var(--Font-Size-2XL);
  font-weight: var(--Font-Weight-Bold);
  color: ${({ $score }) => {
    if ($score >= 4) return "var(--Color-Status-Success)";
    if ($score >= 3) return "var(--Color-Status-Warning)";
    return "var(--Color-Action-Danger)";
  }};
`;

const CsatLabel = styled.div`
  flex: 1;
`;

const CsatTitle = styled.div`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
`;

const CsatSubtitle = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
`;

// ============ LOADING & EMPTY ============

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

const EmptyState = styled.div`
  text-align: center;
  padding: var(--Space-8);
  color: var(--Color-Text-Muted);
`;

// ============ HELPERS ============

const getResolutionColor = (type) => {
  switch (type) {
    case "AI Resolved": return "var(--Color-Action-Primary)";
    case "Agent Resolved": return "var(--Color-Status-Success)";
    case "Escalated": return "var(--Color-Status-Warning)";
    case "Abandoned": return "var(--Color-Action-Danger)";
    default: return "var(--Color-Text-Subtle)";
  }
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
};

// ============ MAIN COMPONENT ============

const ExecutiveDashboard = () => {
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [period, setPeriod] = useState(30);
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState(null);

  const loadMetrics = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const response = await ExecutiveService.getMetrics(period, isRefresh);
      setMetrics(response.data?.data || response.data);
    } catch (err) {
      console.error("Failed to load executive metrics:", err);
      setError("Failed to load metrics. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [period]);

  useEffect(() => {
    loadMetrics();
  }, [loadMetrics]);

  const handlePeriodChange = (e) => {
    setPeriod(parseInt(e.target.value, 10));
  };

  if (loading) {
    return (
      <Container>
        <LoadingState>
          <RefreshCw size={32} />
          <div>Loading executive metrics...</div>
        </LoadingState>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <EmptyState>
          <AlertTriangle size={48} style={{ marginBottom: 16, opacity: 0.5 }} />
          <div>{error}</div>
          <RefreshButton onClick={() => loadMetrics()} style={{ marginTop: 16 }}>
            <RefreshCw size={16} />
            Retry
          </RefreshButton>
        </EmptyState>
      </Container>
    );
  }

  const { summary, resolutionBreakdown, csatByChannel, csatByResolvedBy, trendData, periodComparison } = metrics || {};

  const maxTrendValue = Math.max(...(trendData || []).map(d => d.totalConversations), 1);

  return (
    <Container>
      <Header>
        <HeaderContent>
          <Title>Executive Dashboard</Title>
          <Subtitle>
            AI performance, customer satisfaction, and resolution metrics
          </Subtitle>
        </HeaderContent>
        <HeaderActions>
          <Calendar size={16} color="var(--Color-Text-Subtle)" />
          <PeriodSelect value={period} onChange={handlePeriodChange}>
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </PeriodSelect>
          <RefreshButton
            onClick={() => loadMetrics(true)}
            disabled={refreshing}
            className={refreshing ? "loading" : ""}
          >
            <RefreshCw size={16} />
            Refresh
          </RefreshButton>
        </HeaderActions>
      </Header>

      {/* Key Metrics */}
      <MetricsGrid>
        <MetricCard>
          <MetricHeader>
            <MetricIcon $variant="primary">
              <Bot size={24} />
            </MetricIcon>
            {periodComparison?.aiPercentageChange !== 0 && (
              <MetricChange $positive={periodComparison?.aiPercentageChange > 0}>
                {periodComparison?.aiPercentageChange > 0 ? (
                  <ArrowUpRight size={12} />
                ) : (
                  <ArrowDownRight size={12} />
                )}
                {Math.abs(periodComparison?.aiPercentageChange || 0)}%
              </MetricChange>
            )}
          </MetricHeader>
          <MetricValue>{summary?.aiHandledPercentage || 0}%</MetricValue>
          <MetricLabel>AI Handled Rate</MetricLabel>
        </MetricCard>

        <MetricCard>
          <MetricHeader>
            <MetricIcon $variant="success">
              <Star size={24} />
            </MetricIcon>
            {periodComparison?.csatChange !== 0 && (
              <MetricChange $positive={periodComparison?.csatChange > 0}>
                {periodComparison?.csatChange > 0 ? (
                  <ArrowUpRight size={12} />
                ) : (
                  <ArrowDownRight size={12} />
                )}
                {Math.abs(periodComparison?.csatChange || 0)}
              </MetricChange>
            )}
          </MetricHeader>
          <MetricValue>{summary?.avgCsatScore || 0}</MetricValue>
          <MetricLabel>Avg CSAT Score (1-5)</MetricLabel>
        </MetricCard>

        <MetricCard>
          <MetricHeader>
            <MetricIcon $variant="info">
              <MessageSquare size={24} />
            </MetricIcon>
            {periodComparison?.caseVolumeChange !== 0 && (
              <MetricChange $positive={periodComparison?.caseVolumeChange > 0}>
                {periodComparison?.caseVolumeChange > 0 ? (
                  <ArrowUpRight size={12} />
                ) : (
                  <ArrowDownRight size={12} />
                )}
                {Math.abs(periodComparison?.caseVolumeChange || 0)}%
              </MetricChange>
            )}
          </MetricHeader>
          <MetricValue>{summary?.totalConversations || 0}</MetricValue>
          <MetricLabel>Total Conversations</MetricLabel>
        </MetricCard>

        <MetricCard>
          <MetricHeader>
            <MetricIcon $variant="warning">
              <CheckCircle size={24} />
            </MetricIcon>
          </MetricHeader>
          <MetricValue>{summary?.csatResponseRate || 0}%</MetricValue>
          <MetricLabel>CSAT Response Rate</MetricLabel>
        </MetricCard>
      </MetricsGrid>

      {/* Charts Row */}
      <ChartsGrid>
        {/* Trend Chart */}
        <ChartCard>
          <ChartHeader>
            <ChartTitle>Conversation Trend</ChartTitle>
          </ChartHeader>
          <TrendContainer>
            {trendData && trendData.length > 0 ? (
              <TrendChart>
                {trendData.slice(-14).map((day, idx) => (
                  <TrendBar key={idx}>
                    <TrendBarFill
                      $isAi={true}
                      style={{ height: `${(day.totalConversations / maxTrendValue) * 200}px` }}
                      data-value={`${day.totalConversations} (${day.aiPercentage}% AI)`}
                    />
                    <TrendLabel>{formatDate(day.date)}</TrendLabel>
                  </TrendBar>
                ))}
              </TrendChart>
            ) : (
              <EmptyState>No trend data available</EmptyState>
            )}
          </TrendContainer>
        </ChartCard>

        {/* Resolution Breakdown */}
        <ChartCard>
          <ChartHeader>
            <ChartTitle>Resolution Breakdown</ChartTitle>
          </ChartHeader>
          <BreakdownList>
            {resolutionBreakdown && resolutionBreakdown.length > 0 ? (
              resolutionBreakdown.map((item, idx) => (
                <BreakdownItem key={idx}>
                  <BreakdownLabel>{item.type}</BreakdownLabel>
                  <BreakdownBar>
                    <BreakdownFill
                      $color={getResolutionColor(item.type)}
                      style={{ width: `${Math.max(item.percentage, 2)}%` }}
                    />
                  </BreakdownBar>
                  <BreakdownValue>
                    {item.count} ({Math.round(item.percentage)}%)
                  </BreakdownValue>
                </BreakdownItem>
              ))
            ) : (
              <EmptyState>No resolution data</EmptyState>
            )}
          </BreakdownList>
        </ChartCard>
      </ChartsGrid>

      {/* CSAT Section */}
      <ChartCard>
        <ChartHeader>
          <ChartTitle>Customer Satisfaction</ChartTitle>
        </ChartHeader>
        <CsatGrid>
          {/* CSAT by Resolved By */}
          {csatByResolvedBy && csatByResolvedBy.length > 0 ? (
            csatByResolvedBy.map((item, idx) => (
              <CsatItem key={idx}>
                <MetricIcon $variant={item.resolvedBy === "AI" ? "primary" : "success"}>
                  {item.resolvedBy === "AI" ? <Bot size={20} /> : <Users size={20} />}
                </MetricIcon>
                <CsatLabel>
                  <CsatTitle>{item.resolvedBy} Resolved</CsatTitle>
                  <CsatSubtitle>{item.responseCount} responses</CsatSubtitle>
                </CsatLabel>
                <CsatScore $score={item.avgScore}>
                  <Star size={18} fill="currentColor" />
                  {item.avgScore}
                </CsatScore>
              </CsatItem>
            ))
          ) : (
            <EmptyState style={{ gridColumn: "1 / -1" }}>No CSAT data available</EmptyState>
          )}

          {/* CSAT by Channel */}
          {csatByChannel && csatByChannel.length > 0 && (
            csatByChannel.map((item, idx) => (
              <CsatItem key={`channel-${idx}`}>
                <MetricIcon $variant="info">
                  <MessageSquare size={20} />
                </MetricIcon>
                <CsatLabel>
                  <CsatTitle>{item.channel.replace("_", " ")}</CsatTitle>
                  <CsatSubtitle>{item.responseCount} responses</CsatSubtitle>
                </CsatLabel>
                <CsatScore $score={item.avgScore}>
                  <Star size={18} fill="currentColor" />
                  {item.avgScore}
                </CsatScore>
              </CsatItem>
            ))
          )}
        </CsatGrid>
      </ChartCard>
    </Container>
  );
};

export default ExecutiveDashboard;
