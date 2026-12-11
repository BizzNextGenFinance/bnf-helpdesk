import styled, { css } from "styled-components";
import { AlertTriangle } from "lucide-react";
import Avatar from "../../common/components/Avatar";

const CardContainer = styled.div`
  display: flex;
  gap: var(--Space-3);
  padding: var(--Space-3) var(--Space-4);
  cursor: pointer;
  border-bottom: 1px solid var(--Color-Border-Subtle);
  transition: background 0.15s ease;
  position: relative;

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

  ${({ $unread, $selected }) =>
    $unread &&
    !$selected &&
    css`
      background: var(--Color-Action-Primary-Light);
      border-left: 3px solid var(--Color-Action-Primary);
      padding-left: calc(var(--Space-4) - 3px);
    `}
`;

const AvatarWrapper = styled.div`
  flex-shrink: 0;
`;

const Content = styled.div`
  flex: 1;
  min-width: 0;
`;

const CustomerName = styled.div`
  font-size: var(--Font-Size-Base);
  font-weight: ${({ $unread }) => $unread ? "var(--Font-Weight-Semibold)" : "var(--Font-Weight-Medium)"};
  color: var(--Color-Text-Bold);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 2px;
`;

const UnreadBadge = styled.div`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  font-size: 11px;
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Inverse);
  background: var(--Color-Action-Primary);
  border-radius: var(--Radius-Full);
`;

const CaseNumber = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
`;

const InfoRow = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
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

export const CaseCard = ({
  caseData,
  selected = false,
  onClick,
}) => {
  const { id, caseNumber, isEscalated, unreadCount = 0 } = caseData;
  const customerName = caseData.customerName || "Unknown Customer";
  const hasUnread = unreadCount > 0;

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
        <CustomerName $unread={hasUnread}>{customerName}</CustomerName>
        <InfoRow>
          <CaseNumber>{caseNumber}</CaseNumber>
          {isEscalated && (
            <EscalatedBadge>
              <AlertTriangle size={10} />
              Escalated
            </EscalatedBadge>
          )}
          {hasUnread && (
            <UnreadBadge title={`${unreadCount} unread message${unreadCount > 1 ? 's' : ''}`}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </UnreadBadge>
          )}
        </InfoRow>
      </Content>
    </CardContainer>
  );
};

export default CaseCard;
