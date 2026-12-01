import styled, { css } from "styled-components";
import { Lock, Check, CheckCheck, FileText, Download, Paperclip, Image } from "lucide-react";
import ReactMarkdown from "react-markdown";
import Avatar from "../Avatar";
import { formatDate, formatFileSize } from "../../utils/helpers";
import { toApiUrl } from "../../utils/apiUrls";

const MESSAGE_TYPES = {
  CUSTOMER: "customer",
  AGENT: "agent",
  SYSTEM: "system",
  INTERNAL: "internal",
};

const CONTENT_TYPES = {
  TEXT: "TEXT",
  IMAGE: "IMAGE",
  DOCUMENT: "DOCUMENT",
  TEMPLATE: "TEMPLATE",
};

const MessageWrapper = styled.div`
  display: flex;
  align-items: flex-start;
  gap: var(--Space-2);
  margin-bottom: var(--Space-3);

  ${({ $type }) =>
    ($type === MESSAGE_TYPES.AGENT || $type === MESSAGE_TYPES.INTERNAL) &&
    css`
      justify-content: flex-end;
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
    ($type === MESSAGE_TYPES.AGENT || $type === MESSAGE_TYPES.INTERNAL) &&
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
          border-top-right-radius: var(--Radius-SM);
        `;
      case MESSAGE_TYPES.CUSTOMER:
        return css`
          background: var(--Color-Background-Subtle);
          color: var(--Color-Text-Default);
          border: 1px solid var(--Color-Border-Default);
          border-top-left-radius: var(--Radius-SM);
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
          border-top-right-radius: var(--Radius-SM);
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

const ImageContainer = styled.div`
  max-width: 280px;
  border-radius: var(--Radius-MD);
  overflow: hidden;
  cursor: pointer;

  img {
    width: 100%;
    height: auto;
    display: block;
  }
`;

const DocumentContainer = styled.a`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  padding: var(--Space-3);
  background: ${({ $isAgent }) =>
    $isAgent ? "rgba(255,255,255,0.15)" : "var(--Color-Background-Default)"};
  border-radius: var(--Radius-MD);
  text-decoration: none;
  color: inherit;
  min-width: 200px;
  transition: background 0.15s ease;

  &:hover {
    background: ${({ $isAgent }) =>
      $isAgent ? "rgba(255,255,255,0.25)" : "var(--Color-Background-Subtle)"};
  }
`;

const DocumentIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: var(--Radius-MD);
  background: ${({ $isAgent }) =>
    $isAgent ? "rgba(255,255,255,0.2)" : "var(--Color-Action-Primary-Light)"};
  color: ${({ $isAgent }) =>
    $isAgent ? "var(--Color-Text-Inverse)" : "var(--Color-Action-Primary)"};
  flex-shrink: 0;
`;

const DocumentInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const DocumentName = styled.div`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const DocumentSize = styled.div`
  font-size: var(--Font-Size-XS);
  opacity: 0.7;
  margin-top: 2px;
`;

const DownloadIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.7;
`;

const AttachmentIndicator = styled.a`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  padding: var(--Space-2);
  margin-bottom: var(--Space-1);
  background: ${({ $isAgent }) =>
    $isAgent ? "rgba(255,255,255,0.15)" : "var(--Color-Background-Default)"};
  border-radius: var(--Radius-SM);
  text-decoration: none;
  color: inherit;
  font-size: var(--Font-Size-SM);
  transition: background 0.15s ease;
  cursor: pointer;

  &:hover {
    background: ${({ $isAgent }) =>
      $isAgent ? "rgba(255,255,255,0.25)" : "var(--Color-Background-Subtle)"};
  }
`;

const AttachmentIcon = styled.span`
  display: flex;
  align-items: center;
  flex-shrink: 0;
`;

const AttachmentFileName = styled.span`
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: var(--Font-Weight-Medium);
`;

const AttachmentSize = styled.span`
  font-size: var(--Font-Size-XS);
  opacity: 0.7;
  flex-shrink: 0;
`;

const MessageText = styled.div`
  white-space: pre-wrap;
  word-break: break-word;

  /* Markdown styling */
  > *:first-child {
    margin-top: 0;
  }
  > *:last-child {
    margin-bottom: 0;
  }

  p {
    margin: 0 0 0.5em 0;
    &:last-child {
      margin-bottom: 0;
    }
  }

  strong {
    font-weight: 600;
  }

  em {
    font-style: italic;
  }

  ul, ol {
    margin: 0.5em 0;
    padding-left: 1.5em;
  }

  li {
    margin: 0.25em 0;
  }

  code {
    font-family: "SF Mono", Monaco, Consolas, monospace;
    font-size: 0.9em;
    padding: 0.1em 0.3em;
    border-radius: 4px;
    background: ${({ $isAgent }) =>
      $isAgent
        ? 'rgba(255, 255, 255, 0.2)'
        : 'var(--Color-Background-Default, #f1f5f9)'};
  }

  pre {
    margin: 0.5em 0;
    padding: 0.75em;
    border-radius: 6px;
    overflow-x: auto;
    background: ${({ $isAgent }) =>
      $isAgent
        ? 'rgba(0, 0, 0, 0.2)'
        : 'var(--Color-Background-Default, #f1f5f9)'};

    code {
      padding: 0;
      background: none;
    }
  }

  a {
    color: ${({ $isAgent }) =>
      $isAgent
        ? '#93c5fd'
        : 'var(--Color-Action-Primary, #2563eb)'};
    text-decoration: underline;
    &:hover {
      text-decoration: none;
    }
  }

  h1, h2, h3, h4, h5, h6 {
    margin: 0.5em 0 0.25em 0;
    font-weight: 600;
    line-height: 1.3;
  }
  h1 { font-size: 1.1em; }
  h2 { font-size: 1.05em; }
  h3, h4, h5, h6 { font-size: 1em; }

  blockquote {
    margin: 0.5em 0;
    padding-left: 0.75em;
    border-left: 3px solid ${({ $isAgent }) =>
      $isAgent
        ? 'rgba(255, 255, 255, 0.4)'
        : 'var(--Color-Border-Default, #e2e8f0)'};
    opacity: 0.9;
  }

  hr {
    margin: 0.75em 0;
    border: none;
    border-top: 1px solid ${({ $isAgent }) =>
      $isAgent
        ? 'rgba(255, 255, 255, 0.3)'
        : 'var(--Color-Border-Default, #e2e8f0)'};
  }
`;

const getAttachmentIcon = (mimeType) => {
  if (mimeType?.startsWith("image/")) {
    return <Image size={14} />;
  }
  return <Paperclip size={14} />;
};

export const ChatMessage = ({
  content,
  type = MESSAGE_TYPES.CUSTOMER,
  contentType = CONTENT_TYPES.TEXT,
  mediaUrl,
  mediaMimeType,
  mediaSizeBytes,
  attachment,
  sender,
  timestamp,
  isInternal = false,
  isRead = false,
  showAvatar = true,
}) => {
  const messageType = isInternal ? MESSAGE_TYPES.INTERNAL : type;
  const isAgent = type === MESSAGE_TYPES.AGENT;

  if (type === MESSAGE_TYPES.SYSTEM) {
    return (
      <SystemDivider>
        <SystemText>{content}</SystemText>
      </SystemDivider>
    );
  }

  const renderContent = () => {
    const resolvedMediaUrl = mediaUrl ? toApiUrl(mediaUrl) : null;

    switch (contentType) {
      case CONTENT_TYPES.IMAGE:
        return (
          <ImageContainer
            role="button"
            tabIndex={0}
            aria-label="Open image in new tab"
            onClick={() => resolvedMediaUrl && window.open(resolvedMediaUrl, "_blank")}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && resolvedMediaUrl) {
                window.open(resolvedMediaUrl, "_blank");
              }
            }}
          >
            <img src={resolvedMediaUrl} alt={content || "Attached image"} />
          </ImageContainer>
        );

      case CONTENT_TYPES.DOCUMENT:
        return (
          <DocumentContainer href={resolvedMediaUrl} target="_blank" rel="noopener noreferrer" $isAgent={isAgent}>
            <DocumentIcon $isAgent={isAgent}>
              <FileText size={20} />
            </DocumentIcon>
            <DocumentInfo>
              <DocumentName title={content}>{content || "Document"}</DocumentName>
              {mediaSizeBytes && <DocumentSize>{formatFileSize(mediaSizeBytes)}</DocumentSize>}
            </DocumentInfo>
            <DownloadIcon>
              <Download size={16} />
            </DownloadIcon>
          </DocumentContainer>
        );

      default:
        return content;
    }
  };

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
        <Bubble $type={messageType}>
          {attachment?.downloadUrl && (
            <AttachmentIndicator
              href={toApiUrl(attachment.downloadUrl)}
              target="_blank"
              rel="noopener noreferrer"
              $isAgent={isAgent}
              title={`Download ${attachment.originalName}`}
            >
              <AttachmentIcon>{getAttachmentIcon(attachment.mimeType)}</AttachmentIcon>
              <AttachmentFileName>{attachment.originalName}</AttachmentFileName>
              {attachment.sizeBytes && (
                <AttachmentSize>{formatFileSize(attachment.sizeBytes)}</AttachmentSize>
              )}
              <Download size={12} />
            </AttachmentIndicator>
          )}
          {contentType === CONTENT_TYPES.TEXT || contentType === CONTENT_TYPES.TEMPLATE ? (
            <MessageText $isAgent={isAgent}>
              <ReactMarkdown>{content}</ReactMarkdown>
            </MessageText>
          ) : (
            renderContent()
          )}
        </Bubble>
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

export { MESSAGE_TYPES, CONTENT_TYPES };
export default ChatMessage;
