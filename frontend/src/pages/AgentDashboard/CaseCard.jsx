import styled, { css } from "styled-components";
import { MessageSquare, Globe, Smartphone, AlertTriangle } from "lucide-react";
import Avatar from "../../common/components/Avatar";
import StatusBadge from "../../common/components/StatusBadge";
import PriorityBadge from "../../common/components/PriorityBadge";
import SLAIndicator from "../../common/components/SLAIndicator";
import { formatDate } from "../../common/utils/helpers";
import { ChannelIcon } from "./styles";

const CardContainer = styled.div`
  display: flex;
  gap: var(--Space-3);
  padding: var(--Space-3) var(--Space-4);
  cursor: pointer;
  border-bottom: 1px solid var(--Color-Border-Subtle);
  transition: background 0.15s ease;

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
  }

  ${({ $unread }) =>
    $unread &&
    css`
      background: var(--Color-Status-Info-Light);
    `}
`;

const AvatarWrapper = styled.div`
  flex-shrink: 0;
`;

const Content = styled.div`
  flex: 1;
  min-width: 0;
`;

const TopRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--Space-2);
  margin-bottom: var(--Space-1);
`;

const CustomerName = styled.div`
  font-size: var(--Font-Size-Base);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const TimeStamp = styled.div`
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
  white-space: nowrap;
`;

const MiddleRow = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  margin-bottom: var(--Space-2);
`;

const CaseNumber = styled.span`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  font-weight: var(--Font-Weight-Medium);
`;

const Preview = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: var(--Space-2);
`;

const BottomRow = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  flex-wrap: wrap;
`;

const EscalatedBadge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Status-Error-Text);
  background: var(--Color-Status-Error-Light);
  border-radius: var(--Border-Radius-SM);
`;

const getChannelIcon = (channel) => {
  switch (channel) {
    case "WHATSAPP":
      return <Smartphone size={14} />;
    case "WEB":
      return <Globe size={14} />;
    case "PORTAL":
      return <MessageSquare size={14} />;
    default:
      return <MessageSquare size={14} />;
  }
};

export const CaseCard = ({
  caseData,
  selected = false,
  unread = false,
  onClick,
}) => {
  const {
    id,
    caseNumber,
    subject,
    status,
    priority,
    channel,
    customer,
    lastMessage,
    slaDeadline,
    slaTotalMinutes,
    updatedAt,
    isEscalated,
  } = caseData;

  const customerName = caseData.customerName || "Unknown Customer";
  const preview = lastMessage?.content || subject || "No messages yet";

  return (
    <CardContainer
      $selected={selected}
      $unread={unread}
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
          <CustomerName>{customerName}</CustomerName>
          <TimeStamp>{formatDate(updatedAt, "relative")}</TimeStamp>
        </TopRow>

        <MiddleRow>
          <CaseNumber>{caseNumber}</CaseNumber>
          <ChannelIcon $channel={channel}>{getChannelIcon(channel)}</ChannelIcon>
        </MiddleRow>

        <Preview>{preview}</Preview>

        <BottomRow>
          <StatusBadge status={status} size="sm" />
          <PriorityBadge priority={priority} size={10} showLabel={false} />
          {isEscalated && (
            <EscalatedBadge>
              <AlertTriangle size={10} />
              Escalated
            </EscalatedBadge>
          )}
          {slaDeadline && (
            <SLAIndicator dueDate={slaDeadline} totalMinutes={slaTotalMinutes} compact />
          )}
        </BottomRow>
      </Content>
    </CardContainer>
  );
};

export default CaseCard;
