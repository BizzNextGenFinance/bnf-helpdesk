import styled, { keyframes } from "styled-components";

// Animations
const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
`;

const bounce = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

// Main widget container
export const WidgetContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  background: var(--Color-Background-Default, #ffffff);
  border-radius: 12px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
  overflow: hidden;
  font-family: var(--Font-Family-Sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
  position: relative;

  @media (max-width: 480px) {
    border-radius: 0;
  }
`;

// Header
export const ChatHeader = styled.div`
  background: var(--Color-Action-Primary, #2563eb);
  color: white;
  padding: var(--Space-3, 12px) var(--Space-4, 16px);
  display: flex;
  align-items: center;
  gap: var(--Space-3, 12px);
  flex-shrink: 0;
`;

export const HeaderIcon = styled.div`
  width: 36px;
  height: 36px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

export const HeaderInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

export const HeaderTitle = styled.div`
  font-size: var(--Font-Size-MD, 16px);
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const HeaderSubtitle = styled.div`
  font-size: var(--Font-Size-SM, 14px);
  opacity: 0.9;
  display: flex;
  align-items: center;
  gap: var(--Space-1, 4px);
`;

export const StatusDot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ $online }) => ($online ? "#22c55e" : "#94a3b8")};
  flex-shrink: 0;
`;

export const CloseButton = styled.button`
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  padding: var(--Space-1, 4px);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s;
  flex-shrink: 0;

  &:hover {
    color: white;
  }
`;

// Messages Area
export const MessagesArea = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: var(--Space-4, 16px);
  display: flex;
  flex-direction: column;
  gap: var(--Space-3, 12px);
  background: var(--Color-Background-Subtle, #f8fafc);

  /* Hide scrollbar but keep functionality */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE/Edge */
  &::-webkit-scrollbar {
    display: none; /* Chrome/Safari/Opera */
  }
`;

export const MessageGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-1, 4px);
  align-items: ${({ $isCustomer }) => ($isCustomer ? "flex-end" : "flex-start")};
`;

export const MessageBubble = styled.div`
  max-width: 85%;
  padding: var(--Space-3, 12px) var(--Space-4, 16px);
  border-radius: 16px;
  font-size: var(--Font-Size-SM, 14px);
  line-height: 1.5;
  word-break: break-word;
  animation: ${fadeIn} 0.2s ease-out;

  ${({ $isCustomer }) =>
    $isCustomer
      ? `
    background: var(--Color-Action-Primary, #2563eb);
    color: white;
    border-bottom-right-radius: 4px;
    white-space: pre-wrap;
  `
      : `
    background: white;
    color: var(--Color-Text-Default, #1e293b);
    border-bottom-left-radius: 4px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  `}

  ${({ $isTemp }) => $isTemp && `opacity: 0.7;`}

  /* Markdown styling for AI messages */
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
    background: ${({ $isCustomer }) =>
      $isCustomer
        ? "rgba(255, 255, 255, 0.2)"
        : "var(--Color-Background-Subtle, #f1f5f9)"};
  }

  pre {
    margin: 0.5em 0;
    padding: 0.75em;
    border-radius: 6px;
    overflow-x: auto;
    background: ${({ $isCustomer }) =>
      $isCustomer
        ? "rgba(0, 0, 0, 0.2)"
        : "var(--Color-Background-Subtle, #f1f5f9)"};

    code {
      padding: 0;
      background: none;
    }
  }

  a {
    color: ${({ $isCustomer }) =>
      $isCustomer ? "#93c5fd" : "var(--Color-Action-Primary, #2563eb)"};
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
    border-left: 3px solid ${({ $isCustomer }) =>
      $isCustomer
        ? "rgba(255, 255, 255, 0.4)"
        : "var(--Color-Border-Default, #e2e8f0)"};
    opacity: 0.9;
  }
`;

export const MessageMeta = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-1, 4px);
  font-size: var(--Font-Size-XS, 12px);
  color: var(--Color-Text-Muted, #94a3b8);
  padding: 0 var(--Space-2, 8px);
`;

export const SenderName = styled.span`
  font-weight: 500;
`;

// Typing Indicator
export const TypingIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2, 8px);
  padding: var(--Space-3, 12px) var(--Space-4, 16px);
  background: white;
  border-radius: 16px;
  border-bottom-left-radius: 4px;
  align-self: flex-start;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
`;

export const TypingDots = styled.div`
  display: flex;
  gap: 4px;

  span {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--Color-Action-Primary, #2563eb);
    animation: ${bounce} 1.4s infinite ease-in-out;

    &:nth-child(1) { animation-delay: -0.32s; }
    &:nth-child(2) { animation-delay: -0.16s; }
    &:nth-child(3) { animation-delay: 0s; }
  }
`;

// Input Area
export const InputRow = styled.div`
  display: flex;
  align-items: flex-end;
  gap: var(--Space-2, 8px);
  padding: var(--Space-2, 8px) var(--Space-3, 12px);
  border-top: 1px solid var(--Color-Border-Default, #e2e8f0);
  background: white;
  flex-shrink: 0;
`;

export const MessageInput = styled.textarea`
  --input-min-height: 36px;
  --input-max-height: 84px;

  flex: 1;
  padding: 8px 12px;
  border: 1px solid var(--Color-Border-Default, #e2e8f0);
  border-radius: 8px;
  font-size: var(--Font-Size-SM, 14px);
  font-family: inherit;
  color: var(--Color-Text-Default, #1e293b);
  background: white;
  resize: none;
  min-height: var(--input-min-height);
  max-height: var(--input-max-height);
  box-sizing: border-box;
  outline: none;
  transition: border-color 0.2s;
  line-height: 1.4;
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;

  &::-webkit-scrollbar {
    display: none;
  }

  &:focus {
    border-color: var(--Color-Action-Primary, #2563eb);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  &::placeholder {
    color: var(--Color-Text-Muted, #94a3b8);
  }
`;

export const IconButton = styled.button`
  width: 36px;
  height: 36px;
  background: var(--Color-Background-Subtle, #f1f5f9);
  border: 1px solid var(--Color-Border-Default, #e2e8f0);
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--Color-Text-Muted, #64748b);
  flex-shrink: 0;
  transition: background 0.2s, border-color 0.2s;

  &:hover:not(:disabled) {
    background: var(--Color-Background-Default, #ffffff);
    border-color: var(--Color-Action-Primary, #2563eb);
    color: var(--Color-Action-Primary, #2563eb);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

export const SendButton = styled.button`
  width: 36px;
  height: 36px;
  background: var(--Color-Action-Primary, #2563eb);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background 0.2s, transform 0.1s;

  &:hover:not(:disabled) {
    background: var(--Color-Action-Primary-Hover, #1d4ed8);
  }

  &:active:not(:disabled) {
    transform: scale(0.95);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

// Error message
export const ErrorMessage = styled.div`
  padding: var(--Space-2, 8px) var(--Space-3, 12px);
  background: var(--Color-Status-Error-Light, #fef2f2);
  color: var(--Color-Status-Error, #dc2626);
  border-radius: 8px;
  font-size: var(--Font-Size-SM, 14px);
  text-align: center;
  margin: 0 var(--Space-3, 12px) var(--Space-2, 8px);
`;

// Connecting overlay
export const ConnectingOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: var(--Space-3, 12px);
  z-index: 10;
  border-radius: 12px;
`;

export const ConnectingSpinner = styled.div`
  width: 40px;
  height: 40px;
  border: 3px solid var(--Color-Border-Default, #e2e8f0);
  border-top-color: var(--Color-Action-Primary, #2563eb);
  border-radius: 50%;
  animation: ${spin} 0.8s linear infinite;
`;

export const ConnectingText = styled.div`
  color: var(--Color-Text-Subtle, #64748b);
  font-size: var(--Font-Size-SM, 14px);
`;

// File preview (selected file before sending)
export const FilePreview = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2, 8px);
  padding: var(--Space-2, 8px) var(--Space-4, 16px);
  background: var(--Color-Background-Subtle, #f1f5f9);
  border-top: 1px solid var(--Color-Border-Default, #e2e8f0);
  font-size: var(--Font-Size-SM, 14px);
`;

export const FilePreviewName = styled.span`
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--Color-Text-Default, #1e293b);
`;

export const FilePreviewSize = styled.span`
  font-size: var(--Font-Size-XS, 12px);
  color: var(--Color-Text-Muted, #64748b);
  flex-shrink: 0;
`;

export const FilePreviewRemove = styled.button`
  background: transparent;
  border: none;
  cursor: pointer;
  padding: var(--Space-1, 4px);
  color: var(--Color-Text-Muted, #64748b);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  flex-shrink: 0;

  &:hover {
    background: var(--Color-Background-Default, #ffffff);
    color: var(--Color-Status-Error, #dc2626);
  }
`;

// Attachment link in messages (matches /chat WebChat styling)
export const AttachmentLink = styled.a`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  margin-bottom: ${({ $hasContent }) => ($hasContent ? "8px" : "0")};
  background: ${({ $isCustomer }) =>
    $isCustomer ? "rgba(255, 255, 255, 0.15)" : "#f1f5f9"};
  border-radius: 6px;
  font-size: 13px;
  text-decoration: none;
  cursor: ${({ href }) => (href && href !== "#" ? "pointer" : "default")};

  /* Override browser default link colors */
  &, &:link, &:visited, &:hover, &:active {
    color: ${({ $isCustomer }) => ($isCustomer ? "white" : "#1e293b")};
  }

  svg {
    flex-shrink: 0;
    color: ${({ $isCustomer }) => ($isCustomer ? "white" : "#1e293b")};
  }

  &:hover {
    background: ${({ $isCustomer }) =>
      $isCustomer ? "rgba(255, 255, 255, 0.25)" : "#e2e8f0"};
  }
`;

export const AttachmentName = styled.span`
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: inherit;
`;

export const AttachmentSize = styled.span`
  font-size: var(--Font-Size-XS, 11px);
  opacity: 0.7;
  flex-shrink: 0;
`;

// Welcome Screen with Quick Actions
export const WelcomeContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  padding: var(--Space-6, 24px);
  text-align: center;
  animation: ${fadeIn} 0.3s ease-out;
`;

export const WelcomeIcon = styled.div`
  width: 64px;
  height: 64px;
  background: linear-gradient(135deg, var(--Color-Action-Primary, #2563eb) 0%, #1d4ed8 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: var(--Space-4, 16px);
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);

  img {
    width: 32px;
    height: 32px;
    object-fit: contain;
  }
`;

export const WelcomeTitle = styled.h2`
  font-size: var(--Font-Size-LG, 18px);
  font-weight: 600;
  color: var(--Color-Text-Default, #1e293b);
  margin: 0 0 var(--Space-2, 8px) 0;
`;

export const WelcomeSubtitle = styled.p`
  font-size: var(--Font-Size-SM, 14px);
  color: var(--Color-Text-Subtle, #64748b);
  margin: 0 0 var(--Space-5, 20px) 0;
  line-height: 1.5;
`;

export const QuickActionsGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--Space-3, 12px);
  width: 100%;
  max-width: 320px;
`;

export const QuickActionButton = styled.button`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--Space-2, 8px);
  padding: var(--Space-4, 16px) var(--Space-3, 12px);
  background: var(--Color-Background-Default, #ffffff);
  border: 1px solid var(--Color-Border-Default, #e2e8f0);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: center;

  &:hover {
    border-color: var(--Color-Action-Primary, #2563eb);
    background: var(--Color-Action-Primary-Light, #eff6ff);
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.15);
  }

  &:active {
    transform: translateY(0);
  }
`;

export const QuickActionIcon = styled.div`
  width: 40px;
  height: 40px;
  background: var(--Color-Action-Primary-Light, #eff6ff);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--Color-Action-Primary, #2563eb);

  ${QuickActionButton}:hover & {
    background: var(--Color-Action-Primary, #2563eb);
    color: white;
  }
`;

export const QuickActionLabel = styled.span`
  font-size: var(--Font-Size-SM, 14px);
  font-weight: 500;
  color: var(--Color-Text-Default, #1e293b);
  line-height: 1.3;
`;
