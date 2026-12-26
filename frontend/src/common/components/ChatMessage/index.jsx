import styled, { css } from "styled-components";
import { Check, CheckCheck, FileText, Download, Image as ImageIcon, BookOpen, Lock } from "lucide-react";
import ReactMarkdown from "react-markdown";
import Avatar from "../Avatar";
import PrivateNoteCard from "../PrivateNoteCard";
import { formatDate, formatFileSize } from "../../utils/helpers";
import { toApiUrl } from "../../utils/apiUrls";

// PDF Icon SVG Component
const PdfIcon = ({ size = 16, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14 2V8H20"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <text
      x="12"
      y="17"
      textAnchor="middle"
      fontSize="6"
      fontWeight="bold"
      fill="currentColor"
      fontFamily="system-ui, sans-serif"
    >
      PDF
    </text>
  </svg>
);

// Generic Document Icon SVG Component
const DocIcon = ({ size = 16, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14 2V8H20"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M8 13H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M8 17H13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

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
  align-items: flex-end;
  gap: var(--Space-2);
  margin-bottom: var(--Space-4);
  padding: 0 var(--Space-2);
  animation: messageSlideIn 0.2s ease-out;

  @keyframes messageSlideIn {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  ${({ $type }) =>
    $type === MESSAGE_TYPES.AGENT &&
    css`
      justify-content: flex-end;
    `}

  ${({ $type }) =>
    ($type === MESSAGE_TYPES.SYSTEM || $type === MESSAGE_TYPES.INTERNAL) &&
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
    ($type === MESSAGE_TYPES.SYSTEM || $type === MESSAGE_TYPES.INTERNAL) &&
    css`
      align-items: center;
      max-width: 85%;
    `}
`;

const Bubble = styled.div`
  padding: var(--Space-3) var(--Space-4);
  border-radius: 18px;
  font-size: var(--Font-Size-Base);
  line-height: var(--Line-Height-Normal);
  word-wrap: break-word;
  position: relative;
  transition: transform 0.1s ease;

  &:hover {
    transform: scale(1.005);
  }

  ${({ $type }) => {
    switch ($type) {
      case MESSAGE_TYPES.AGENT:
        return css`
          background: linear-gradient(135deg, #1F93FF 0%, #0d7fe8 100%);
          color: var(--Color-Text-Inverse);
          border-bottom-right-radius: 6px;
          box-shadow: 0 2px 8px rgba(31, 147, 255, 0.25);
        `;
      case MESSAGE_TYPES.CUSTOMER:
        return css`
          background: var(--Color-Background-Default);
          color: var(--Color-Text-Default);
          border: 1px solid var(--Color-Border-Default);
          border-bottom-left-radius: 6px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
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
          background: var(--Color-Status-Warning-Light, #fef9c3);
          color: var(--Color-Text-Default);
          border: 1px dashed var(--Color-Status-Warning-Border, #fbbf24);
          border-radius: var(--Radius-LG);
          font-size: var(--Font-Size-SM);
        `;
      default:
        return css`
          background: var(--Color-Background-Default);
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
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
  margin-top: 6px;
  padding: 0 var(--Space-1);
  font-size: 11px;
  color: var(--Color-Text-Muted);
  opacity: 0.8;
`;

const SourcesContainer = styled.div`
  display: flex;
  align-items: flex-start;
  gap: var(--Space-1);
  margin-top: var(--Space-2);
  padding: var(--Space-2);
  background: rgba(37, 99, 235, 0.08);
  border-radius: var(--Radius-SM);
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Subtle);

  svg {
    flex-shrink: 0;
    margin-top: 2px;
    color: var(--Color-Action-Primary);
  }
`;

const SourcesList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--Space-1);
`;

const SourceTag = styled.span`
  padding: 2px 6px;
  background: var(--Color-Background-Default);
  border-radius: var(--Radius-XS);
  font-size: var(--Font-Size-XS);
  color: var(--Color-Action-Primary);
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
  justify-content: center;
  width: 100%;
  margin: var(--Space-5) 0;
  padding: 0 var(--Space-4);
`;

const SystemText = styled.span`
  font-size: 12px;
  color: var(--Color-Text-Muted);
  white-space: nowrap;
  padding: 6px 14px;
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Subtle);
  border-radius: var(--Radius-Full);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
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

const AttachmentChip = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  margin-bottom: 8px;
  background: ${({ $isAgent }) =>
    $isAgent ? "rgba(255,255,255,0.18)" : "#f0f4f8"};
  border-radius: 8px;
  text-decoration: none;
  color: inherit;
  font-size: 13px;
  transition: all 0.15s ease;
  cursor: pointer;
  max-width: 100%;

  &:hover {
    background: ${({ $isAgent }) =>
      $isAgent ? "rgba(255,255,255,0.28)" : "#e2e8f0"};
  }
`;

const AttachmentIconWrapper = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: ${({ $isAgent }) =>
    $isAgent ? "rgba(255,255,255,0.9)" : "#dc2626"};
`;

const AttachmentFileName = styled.span`
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 500;
`;

const AttachmentMeta = styled.span`
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  opacity: 0.7;
  font-size: 12px;
`;

const MessageText = styled.div`
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.5;

  /* Markdown styling */
  > *:first-child {
    margin-top: 0;
  }
  > *:last-child {
    margin-bottom: 0;
  }

  p {
    margin: 0 0 0.3em 0;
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
    margin: 0.25em 0;
    padding-left: 1.5em;
  }

  li {
    margin: 0.1em 0;
    padding-left: 0.25em;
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
    return <ImageIcon size={16} />;
  }
  if (mimeType === "application/pdf") {
    return <PdfIcon size={16} />;
  }
  return <DocIcon size={16} />;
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
  metadata = null,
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

  // Render internal/private notes using the shared PrivateNoteCard component
  if (isInternal) {
    return (
      <MessageWrapper $type={MESSAGE_TYPES.INTERNAL}>
        <MessageContent $type={MESSAGE_TYPES.INTERNAL}>
          <PrivateNoteCard
            content={content}
            sender={sender}
            timestamp={timestamp}
            showHeader={true}
          />
        </MessageContent>
      </MessageWrapper>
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
            <AttachmentChip
              href={toApiUrl(attachment.downloadUrl)}
              target="_blank"
              rel="noopener noreferrer"
              $isAgent={isAgent}
              title={`Download ${attachment.originalName}`}
            >
              <AttachmentIconWrapper $isAgent={isAgent}>
                {getAttachmentIcon(attachment.mimeType, isAgent)}
              </AttachmentIconWrapper>
              <AttachmentFileName>{attachment.originalName}</AttachmentFileName>
              <AttachmentMeta>
                {attachment.sizeBytes && formatFileSize(attachment.sizeBytes)}
                <Download size={12} />
              </AttachmentMeta>
            </AttachmentChip>
          )}
          {attachment?.downloadUrl ? (
            // When attachment is shown above, always render content as text
            content && (
              <MessageText $isAgent={isAgent}>
                <ReactMarkdown>{content}</ReactMarkdown>
              </MessageText>
            )
          ) : contentType === CONTENT_TYPES.TEXT || contentType === CONTENT_TYPES.TEMPLATE ? (
            <MessageText $isAgent={isAgent}>
              <ReactMarkdown>{content}</ReactMarkdown>
            </MessageText>
          ) : (
            renderContent()
          )}
        </Bubble>
        {metadata?.sources?.length > 0 && (
          <SourcesContainer>
            <BookOpen size={12} />
            <SourcesList>
              {metadata.sources.map((source, idx) => (
                <SourceTag key={idx}>{source}</SourceTag>
              ))}
            </SourcesList>
          </SourcesContainer>
        )}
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
      {showAvatar && type === MESSAGE_TYPES.AGENT && !isInternal && (
        <Avatar name={sender?.name} size="sm" />
      )}
    </MessageWrapper>
  );
};

export { MESSAGE_TYPES, CONTENT_TYPES };
export default ChatMessage;
