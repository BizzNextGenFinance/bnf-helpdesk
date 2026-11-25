import styled, { css } from "styled-components";
import { Lock, Check, CheckCheck } from "lucide-react";
import Avatar from "../Avatar";
import { formatDate } from "../../utils/helpers";

const MESSAGE_TYPES = {
  CUSTOMER: "customer",
  AGENT: "agent",
  SYSTEM: "system",
  INTERNAL: "internal",
};

const MessageWrapper = styled.div`
  display: flex;
  gap: var(--Space-2);
  margin-bottom: var(--Space-3);

  ${({ $type }) =>
    $type === MESSAGE_TYPES.AGENT &&
    css`
      flex-direction: row-reverse;
    `}

  ${({ $type }) =>
    $type === MESSAGE_TYPES.SYSTEM &&
    css`
      justify-content: center;
    `}
`;

const MessageContent = styled.div`
  max-width: 70%;
  display: flex;
  flex-direction: column;

  ${({ $type }) =>
    $type === MESSAGE_TYPES.AGENT &&
    css`
      align-items: flex-end;
    `}

  ${({ $type }) =>
    $type === MESSAGE_TYPES.SYSTEM &&
    css`
      align-items: center;
      max-width: 100%;
    `}
`;

const Bubble = styled.div`
  padding: var(--Space-3);
  border-radius: var(--Radius-LG);
  font-size: var(--Font-Size-Base);
  line-height: var(--Line-Height-Normal);
  word-wrap: break-word;

  ${({ $type }) => {
    switch ($type) {
      case MESSAGE_TYPES.AGENT:
        return css`
          background: var(--Color-Action-Primary);
          color: var(--Color-Text-Inverse);
          border-bottom-right-radius: var(--Radius-SM);
        `;
      case MESSAGE_TYPES.CUSTOMER:
        return css`
          background: var(--Color-Background-Subtle);
          color: var(--Color-Text-Default);
          border: 1px solid var(--Color-Border-Default);
          border-bottom-left-radius: var(--Radius-SM);
        `;
      case MESSAGE_TYPES.SYSTEM:
        return css`
          background: transparent;
          color: var(--Color-Text-Subtle);
          font-size: var(--Font-Size-SM);
          padding: var(--Space-2) var(--Space-4);
        `;
      case MESSAGE_TYPES.INTERNAL:
        return css`
          background: var(--Color-Status-Warning-Light);
          color: var(--Color-Text-Default);
          border: 1px dashed var(--Color-Status-Warning-Border);
          border-bottom-right-radius: var(--Radius-SM);
        `;
      default:
        return css`
          background: var(--Color-Background-Subtle);
        `;
    }
  }}
`;

const InternalLabel = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
  font-size: var(--Font-Size-XS);
  color: var(--Color-Status-Warning);
  margin-bottom: var(--Space-1);
  font-weight: var(--Font-Weight-Medium);
`;

const MessageMeta = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  margin-top: var(--Space-1);
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
`;

const SenderName = styled.span`
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Subtle);
`;

const StatusIcon = styled.span`
  display: flex;
  align-items: center;
  color: ${({ $read }) => ($read ? "var(--Color-Action-Primary)" : "var(--Color-Text-Muted)")};
`;

const SystemDivider = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  width: 100%;
  margin: var(--Space-4) 0;

  &::before,
  &::after {
    content: "";
    flex: 1;
    height: 1px;
    background: var(--Color-Border-Default);
  }
`;

const SystemText = styled.span`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Muted);
  white-space: nowrap;
`;

export const ChatMessage = ({
  content,
  type = MESSAGE_TYPES.CUSTOMER,
  sender,
  timestamp,
  isInternal = false,
  isRead = false,
  showAvatar = true,
}) => {
  const messageType = isInternal ? MESSAGE_TYPES.INTERNAL : type;

  if (type === MESSAGE_TYPES.SYSTEM) {
    return (
      <SystemDivider>
        <SystemText>{content}</SystemText>
      </SystemDivider>
    );
  }

  return (
    <MessageWrapper $type={messageType}>
      {showAvatar && type === MESSAGE_TYPES.CUSTOMER && (
        <Avatar name={sender?.name} size="sm" />
      )}
      <MessageContent $type={messageType}>
        {isInternal && (
          <InternalLabel>
            <Lock size={10} />
            Private Note
          </InternalLabel>
        )}
        <Bubble $type={messageType}>{content}</Bubble>
        <MessageMeta>
          {sender?.name && <SenderName>{sender.name}</SenderName>}
          <span>{formatDate(timestamp, "relative")}</span>
          {type === MESSAGE_TYPES.AGENT && (
            <StatusIcon $read={isRead}>
              {isRead ? <CheckCheck size={14} /> : <Check size={14} />}
            </StatusIcon>
          )}
        </MessageMeta>
      </MessageContent>
      {showAvatar && (type === MESSAGE_TYPES.AGENT || isInternal) && (
        <Avatar name={sender?.name} size="sm" />
      )}
    </MessageWrapper>
  );
};

export { MESSAGE_TYPES };
export default ChatMessage;
