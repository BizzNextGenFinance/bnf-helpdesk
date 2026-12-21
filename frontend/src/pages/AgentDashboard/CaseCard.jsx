import styled, { css } from "styled-components";
import { AlertTriangle, Clock, MessageSquare } from "lucide-react";
import Avatar from "../../common/components/Avatar";

const CardContainer = styled.div`
  display: flex;
  gap: var(--Space-3);
  padding: var(--Space-3) var(--Space-4);
  cursor: pointer;
  border-bottom: 1px solid var(--Color-Border-Subtle);
  transition: all 0.15s ease;
  position: relative;
  background: var(--Color-Background-Default);

  ${({ $selected }) =>
    $selected &&
    css`
      background: var(--Color-Action-Primary-Light);
      border-left: 3px solid var(--Color-Action-Primary);
      padding-left: calc(var(--Space-4) - 3px);
    `}

  &:hover {
    background: ${({ $selected }) =>
      $selected ? "var(--Color-Action-Primary-Light)" : "var(--Color-Background-Hover)"};
    transform: ${({ $selected }) => $selected ? "none" : "translateX(2px)"};
  }

  ${({ $unread, $selected }) =>
    $unread &&
    !$selected &&
    css`
      background: rgba(31, 147, 255, 0.04);
      border-left: 3px solid var(--Color-Action-Primary);
      padding-left: calc(var(--Space-4) - 3px);
    `}

  &:last-child {
    border-bottom: none;
  }
`;

const AvatarWrapper = styled.div`
  flex-shrink: 0;
  position: relative;
`;

const OnlineIndicator = styled.div`
  position: absolute;
  bottom: 0;
  right: 0;
  width: 10px;
  height: 10px;
  background: var(--Color-Status-Success);
  border: 2px solid var(--Color-Background-Default);
  border-radius: var(--Radius-Full);
`;

const Content = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--Space-1);
`;

const TopRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--Space-2);
`;

const CustomerName = styled.div`
  font-size: var(--Font-Size-SM);
  font-weight: ${({ $unread }) => $unread ? "var(--Font-Weight-Semibold)" : "var(--Font-Weight-Medium)"};
  color: var(--Color-Text-Bold);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
`;

const TimeStamp = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
  white-space: nowrap;
  flex-shrink: 0;
`;

const MiddleRow = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
`;

const CaseNumber = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Subtle);
  font-weight: var(--Font-Weight-Medium);
`;

const StatusBadge = styled.div`
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  font-size: 10px;
  font-weight: var(--Font-Weight-Semibold);
  text-transform: uppercase;
  letter-spacing: 0.02em;
  border-radius: var(--Radius-Full);
  background: ${({ $status }) => {
    switch ($status) {
      case "NEW": return "var(--Color-Action-Primary-Light)";
      case "OPEN": return "var(--Color-Status-Info-Light, #dbeafe)";
      case "PENDING": return "var(--Color-Status-Warning-Light)";
      case "RESOLVED": return "var(--Color-Status-Success-Light)";
      case "CLOSED": return "var(--Color-Background-Subtle)";
      default: return "var(--Color-Background-Subtle)";
    }
  }};
  color: ${({ $status }) => {
    switch ($status) {
      case "NEW": return "var(--Color-Action-Primary)";
      case "OPEN": return "var(--Color-Status-Info, #2563eb)";
      case "PENDING": return "var(--Color-Status-Warning)";
      case "RESOLVED": return "var(--Color-Status-Success)";
      case "CLOSED": return "var(--Color-Text-Muted)";
      default: return "var(--Color-Text-Subtle)";
    }
  }};
`;

const BottomRow = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  margin-top: var(--Space-1);
`;

const PriorityDot = styled.div`
  width: 8px;
  height: 8px;
  border-radius: var(--Radius-Full);
  flex-shrink: 0;
  background: ${({ $priority }) => {
    switch ($priority) {
      case "URGENT": return "var(--Color-Action-Danger)";
      case "HIGH": return "var(--Color-Status-Warning)";
      case "MEDIUM": return "var(--Color-Action-Primary)";
      case "LOW": return "var(--Color-Status-Success)";
      default: return "var(--Color-Border-Default)";
    }
  }};
`;

const CategoryTag = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 120px;
`;

const MetaInfo = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
  margin-left: auto;

  svg {
    flex-shrink: 0;
  }
`;

const EscalatedBadge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 6px;
  font-size: 10px;
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Status-Error-Text);
  background: var(--Color-Status-Error-Light);
  border-radius: var(--Radius-Full);
`;

const UnreadBadge = styled.div`
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: var(--Font-Weight-Bold);
  color: white;
  background: var(--Color-Action-Primary);
  border-radius: var(--Radius-Full);
`;

const SLAIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: var(--Font-Size-XS);
  color: ${({ $breached }) => $breached ? "var(--Color-Action-Danger)" : "var(--Color-Text-Muted)"};

  svg {
    color: ${({ $breached }) => $breached ? "var(--Color-Action-Danger)" : "var(--Color-Text-Muted)"};
  }
`;

const formatTimeAgo = (dateString) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "now";
  if (diffMins < 60) return `${diffMins}m`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays < 7) return `${diffDays}d`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export const CaseCard = ({
  caseData,
  selected = false,
  onClick,
}) => {
  const {
    id,
    caseNumber,
    isEscalated,
    unreadCount = 0,
    status,
    priority,
    category,
    createdAt,
    updatedAt,
    slaBreached,
  } = caseData;

  const customerName = caseData.customerName || "Unknown Customer";
  const hasUnread = unreadCount > 0;
  const categoryName = category?.name || caseData.categoryName;

  return (
    <CardContainer
      $selected={selected}
      $unread={hasUnread}
      role="button"
      tabIndex={0}
      onClick={() => onClick?.(id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.(id);
        }
      }}
    >
      <AvatarWrapper>
        <Avatar name={customerName} size="sm" />
      </AvatarWrapper>

      <Content>
        <TopRow>
          <CustomerName $unread={hasUnread}>{customerName}</CustomerName>
          <TimeStamp>{formatTimeAgo(updatedAt || createdAt)}</TimeStamp>
        </TopRow>

        <MiddleRow>
          <CaseNumber>{caseNumber}</CaseNumber>
          {status && <StatusBadge $status={status}>{status}</StatusBadge>}
          {isEscalated && (
            <EscalatedBadge>
              <AlertTriangle size={10} />
              Escalated
            </EscalatedBadge>
          )}
        </MiddleRow>

        <BottomRow>
          {priority && <PriorityDot $priority={priority} title={`Priority: ${priority}`} />}
          {categoryName && <CategoryTag title={categoryName}>{categoryName}</CategoryTag>}

          <MetaInfo>
            {slaBreached && (
              <SLAIndicator $breached>
                <Clock size={12} />
                SLA
              </SLAIndicator>
            )}
            {hasUnread ? (
              <UnreadBadge title={`${unreadCount} new messages`}>
                {unreadCount > 9 ? "9+" : unreadCount}
              </UnreadBadge>
            ) : null}
          </MetaInfo>
        </BottomRow>
      </Content>
    </CardContainer>
  );
};

export default CaseCard;
