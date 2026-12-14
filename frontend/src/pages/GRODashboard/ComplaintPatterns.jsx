import { useState, useEffect, useCallback } from "react";
import styled from "styled-components";
import {
  TrendingUp,
  AlertTriangle,
  AlertOctagon,
  RefreshCw,
  Clock,
  Users,
  Tag,
  ArrowRight,
  Loader2,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import AnalyticsService from "../../services/analytics.service";
import { formatDate } from "../../common/utils/helpers";

const Container = styled.div`
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-XL);
  box-shadow: var(--Shadow-SM);
  overflow: hidden;
  margin-top: var(--Space-5);
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Space-3) var(--Space-4);
  background: linear-gradient(
    135deg,
    var(--Color-Brand-Primary-Light) 0%,
    var(--Color-Background-Secondary) 100%
  );
  border-bottom: 1px solid var(--Color-Border-Light);
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
`;

const HeaderTitle = styled.h3`
  margin: 0;
  font-size: var(--Font-Size-MD);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Primary);
  display: flex;
  align-items: center;
  gap: var(--Space-2);

  svg {
    color: var(--Color-Brand-Primary);
  }
`;

const HeaderMeta = styled.span`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
  display: flex;
  align-items: center;
  gap: var(--Space-1);
`;

const RefreshButton = styled.button`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
  padding: var(--Space-1) var(--Space-2);
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Brand-Primary);
  background: var(--Color-Background-Primary);
  border: 1px solid var(--Color-Brand-Primary);
  border-radius: var(--Radius-SM);
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover:not(:disabled) {
    background: var(--Color-Brand-Primary);
    color: white;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  svg {
    ${(props) => props.$loading && "animation: spin 1s linear infinite;"}
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
`;

const Content = styled.div`
  padding: var(--Space-3);
`;

const LoadingState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--Space-2);
  padding: var(--Space-6);
  color: var(--Color-Text-Muted);

  svg {
    animation: spin 1s linear infinite;
  }
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--Space-2);
  padding: var(--Space-6);
  color: var(--Color-Text-Muted);
  text-align: center;

  svg {
    opacity: 0.5;
  }
`;

const PatternsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-3);
`;

const PatternCard = styled.div`
  background: var(--Color-Background-Secondary);
  border: 1px solid var(--Color-Border-Light);
  border-radius: var(--Radius-MD);
  overflow: hidden;
  transition: all 0.2s ease;

  &:hover {
    border-color: var(--Color-Brand-Primary);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  }
`;

const PatternHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: var(--Space-3);
  cursor: pointer;
`;

const PatternInfo = styled.div`
  flex: 1;
`;

const PatternTitle = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  font-weight: var(--Font-Weight-Semibold);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Primary);
  margin-bottom: var(--Space-1);
`;

const SeverityBadge = styled.span`
  padding: var(--Space-0-5) var(--Space-1-5);
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Medium);
  border-radius: var(--Radius-SM);
  text-transform: uppercase;

  ${(props) => {
    switch (props.$severity) {
      case "CRITICAL":
        return `
          background: var(--Color-Status-Error-Light);
          color: var(--Color-Status-Error-Text);
        `;
      case "HIGH":
        return `
          background: var(--Color-Status-Warning-Light);
          color: var(--Color-Status-Warning-Text);
        `;
      case "MEDIUM":
        return `
          background: var(--Color-Status-Info-Light);
          color: var(--Color-Status-Info-Text);
        `;
      default:
        return `
          background: var(--Color-Background-Tertiary);
          color: var(--Color-Text-Secondary);
        `;
    }
  }}
`;

const PatternSummary = styled.p`
  margin: 0;
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Secondary);
  line-height: 1.5;
`;

const PatternMeta = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  margin-top: var(--Space-2);
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
`;

const MetaItem = styled.span`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
`;

const ExpandButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  background: transparent;
  border: none;
  color: var(--Color-Text-Muted);
  cursor: pointer;
  border-radius: var(--Radius-SM);

  &:hover {
    background: var(--Color-Background-Tertiary);
    color: var(--Color-Text-Primary);
  }
`;

const PatternDetails = styled.div`
  padding: 0 var(--Space-3) var(--Space-3);
  border-top: 1px solid var(--Color-Border-Light);
`;

const DetailsSection = styled.div`
  margin-top: var(--Space-3);
`;

const DetailLabel = styled.div`
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Muted);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: var(--Space-1);
`;

const DetailValue = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Primary);
`;

const KeywordsList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--Space-1);
`;

const Keyword = styled.span`
  padding: var(--Space-0-5) var(--Space-1-5);
  background: var(--Color-Background-Tertiary);
  border-radius: var(--Radius-Full);
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Secondary);
`;

const CasesList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--Space-1);
`;

const CaseLink = styled.span`
  padding: var(--Space-0-5) var(--Space-1-5);
  background: var(--Color-Brand-Primary-Light);
  border-radius: var(--Radius-SM);
  font-size: var(--Font-Size-XS);
  color: var(--Color-Brand-Primary);
  cursor: pointer;

  &:hover {
    background: var(--Color-Brand-Primary);
    color: white;
  }
`;

const ActionButton = styled.button`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
  margin-top: var(--Space-3);
  padding: var(--Space-2) var(--Space-3);
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: white;
  background: var(--Color-Brand-Primary);
  border: none;
  border-radius: var(--Radius-SM);
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    opacity: 0.9;
  }
`;

const SeverityIcon = ({ severity }) => {
  switch (severity) {
    case "CRITICAL":
      return <AlertOctagon size={16} color="var(--Color-Status-Error)" />;
    case "HIGH":
      return <AlertTriangle size={16} color="var(--Color-Status-Warning)" />;
    default:
      return <TrendingUp size={16} color="var(--Color-Status-Info)" />;
  }
};

const PatternItem = ({ pattern, onCaseClick }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <PatternCard>
      <PatternHeader onClick={() => setExpanded(!expanded)}>
        <PatternInfo>
          <PatternTitle>
            <SeverityIcon severity={pattern.severity} />
            {pattern.title}
            <SeverityBadge $severity={pattern.severity}>
              {pattern.severity}
            </SeverityBadge>
          </PatternTitle>
          <PatternSummary>{pattern.summary}</PatternSummary>
          <PatternMeta>
            <MetaItem>
              <Users size={12} />
              {pattern.caseCount} cases
            </MetaItem>
            <MetaItem>
              <Clock size={12} />
              {pattern.timeRange}
            </MetaItem>
            <MetaItem>
              <Tag size={12} />
              {pattern.categoryName}
            </MetaItem>
          </PatternMeta>
        </PatternInfo>
        <ExpandButton>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </ExpandButton>
      </PatternHeader>

      {expanded && (
        <PatternDetails>
          <DetailsSection>
            <DetailLabel>Common Keywords</DetailLabel>
            <KeywordsList>
              {pattern.keywords.map((keyword, idx) => (
                <Keyword key={idx}>{keyword}</Keyword>
              ))}
            </KeywordsList>
          </DetailsSection>

          <DetailsSection>
            <DetailLabel>Sample Cases</DetailLabel>
            <CasesList>
              {pattern.sampleCaseNumbers.map((caseNum, idx) => (
                <CaseLink
                  key={idx}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCaseClick?.(pattern.sampleCaseIds[idx]);
                  }}
                >
                  {caseNum}
                </CaseLink>
              ))}
            </CasesList>
          </DetailsSection>

          <DetailsSection>
            <DetailLabel>Suggested Team</DetailLabel>
            <DetailValue>{pattern.suggestedTeam}</DetailValue>
          </DetailsSection>

          <DetailsSection>
            <DetailLabel>Recommended Action</DetailLabel>
            <DetailValue>{pattern.suggestedAction}</DetailValue>
          </DetailsSection>

          <ActionButton>
            Create Task for {pattern.suggestedTeam}
            <ArrowRight size={14} />
          </ActionButton>
        </PatternDetails>
      )}
    </PatternCard>
  );
};

export const ComplaintPatterns = ({ onCaseClick }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadPatterns = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const response = await AnalyticsService.getComplaintPatterns(forceRefresh);
      setData(response.data?.data || response.data);
    } catch (err) {
      console.error("Failed to load complaint patterns:", err);
      setError("Failed to load patterns");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPatterns();
  }, [loadPatterns]);

  const handleRefresh = () => {
    loadPatterns(true);
  };

  if (loading) {
    return (
      <Container>
        <Header>
          <HeaderLeft>
            <HeaderTitle>
              <Sparkles size={18} />
              Complaint Pattern Analysis
            </HeaderTitle>
          </HeaderLeft>
        </Header>
        <LoadingState>
          <Loader2 size={24} />
          <span>Analyzing complaint patterns...</span>
        </LoadingState>
      </Container>
    );
  }

  const patterns = data?.patterns || [];
  const generatedAt = data?.generatedAt;

  return (
    <Container>
      <Header>
        <HeaderLeft>
          <HeaderTitle>
            <Sparkles size={18} />
            Complaint Pattern Analysis
          </HeaderTitle>
          {generatedAt && (
            <HeaderMeta>
              <Clock size={12} />
              Updated {formatDate(generatedAt, "relative")}
              {data?.fromCache && " (cached)"}
            </HeaderMeta>
          )}
        </HeaderLeft>
        <RefreshButton
          onClick={handleRefresh}
          disabled={refreshing}
          $loading={refreshing}
        >
          <RefreshCw size={14} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </RefreshButton>
      </Header>

      <Content>
        {error ? (
          <EmptyState>
            <AlertTriangle size={32} />
            <div>{error}</div>
          </EmptyState>
        ) : patterns.length === 0 ? (
          <EmptyState>
            <TrendingUp size={32} />
            <div>No significant patterns detected</div>
            <span style={{ fontSize: "var(--Font-Size-XS)" }}>
              Patterns will appear when multiple similar complaints are received
            </span>
          </EmptyState>
        ) : (
          <PatternsList>
            {patterns.map((pattern) => (
              <PatternItem
                key={pattern.id}
                pattern={pattern}
                onCaseClick={onCaseClick}
              />
            ))}
          </PatternsList>
        )}
      </Content>
    </Container>
  );
};

export default ComplaintPatterns;
