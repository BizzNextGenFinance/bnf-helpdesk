import styled, { keyframes } from "styled-components";

// Animations
const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
`;

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
`;

const bounce = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
`;

// Container for the chat widget
export const WidgetContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  max-height: 600px;
  width: 100%;
  max-width: 400px;
  background: var(--Color-Background-Default, #ffffff);
  border-radius: 12px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.12);
  overflow: hidden;
  font-family: var(--Font-Family-Sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
`;

// Header
export const Header = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3, 12px);
  padding: var(--Space-4, 16px);
  background: var(--Color-Primary-Default, #2563eb);
  color: white;
`;

export const HeaderIcon = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
`;

export const HeaderInfo = styled.div`
  flex: 1;
`;

export const HeaderTitle = styled.h3`
  margin: 0;
  font-size: var(--Font-Size-MD, 16px);
  font-weight: 600;
`;

export const HeaderStatus = styled.p`
  margin: 0;
  font-size: var(--Font-Size-SM, 14px);
  opacity: 0.9;
`;

export const CloseButton = styled.button`
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  padding: var(--Space-2, 8px);
  opacity: 0.8;
  transition: opacity 0.2s;

  &:hover {
    opacity: 1;
  }
`;

// Messages area
export const MessagesContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: var(--Space-4, 16px);
  display: flex;
  flex-direction: column;
  gap: var(--Space-3, 12px);
  background: var(--Color-Background-Subtle, #f8fafc);
`;

// Message bubble
export const MessageBubble = styled.div`
  max-width: 85%;
  padding: var(--Space-3, 12px);
  border-radius: 12px;
  animation: ${fadeIn} 0.2s ease-out;
  word-wrap: break-word;

  ${({ $isCustomer }) =>
    $isCustomer
      ? `
    align-self: flex-end;
    background: var(--Color-Primary-Default, #2563eb);
    color: white;
    border-bottom-right-radius: 4px;
  `
      : `
    align-self: flex-start;
    background: white;
    color: var(--Color-Text-Default, #1e293b);
    border-bottom-left-radius: 4px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  `}

  ${({ $isTemp }) =>
    $isTemp &&
    `
    opacity: 0.7;
  `}
`;

export const MessageContent = styled.p`
  margin: 0;
  font-size: var(--Font-Size-SM, 14px);
  line-height: 1.5;
  white-space: pre-wrap;
  word-wrap: break-word;
  overflow-wrap: break-word;
  word-break: break-word;
`;

export const MarkdownContent = styled.div`
  margin: 0;
  font-size: var(--Font-Size-SM, 14px);
  line-height: 1.5;
  word-wrap: break-word;
  overflow-wrap: break-word;
  word-break: break-word;
  white-space: pre-wrap;

  /* Reset margins for first/last elements */
  > *:first-child {
    margin-top: 0;
  }
  > *:last-child {
    margin-bottom: 0;
  }

  /* Paragraphs */
  p {
    margin: 0 0 0.5em 0;
    &:last-child {
      margin-bottom: 0;
    }
  }

  /* Bold and italic */
  strong {
    font-weight: 600;
  }
  em {
    font-style: italic;
  }

  /* Lists */
  ul, ol {
    margin: 0.5em 0;
    padding-left: 1.5em;
  }
  li {
    margin: 0.25em 0;
  }

  /* Code */
  code {
    font-family: "SF Mono", Monaco, Consolas, monospace;
    font-size: 0.9em;
    padding: 0.1em 0.3em;
    border-radius: 4px;
    background: ${({ $isCustomer }) =>
      $isCustomer
        ? 'rgba(255, 255, 255, 0.2)'
        : 'var(--Color-Background-Subtle, #f1f5f9)'};
  }

  /* Code blocks */
  pre {
    margin: 0.5em 0;
    padding: 0.75em;
    border-radius: 6px;
    overflow-x: auto;
    background: ${({ $isCustomer }) =>
      $isCustomer
        ? 'rgba(0, 0, 0, 0.2)'
        : 'var(--Color-Background-Subtle, #f1f5f9)'};

    code {
      padding: 0;
      background: none;
    }
  }

  /* Links */
  a {
    color: ${({ $isCustomer }) =>
      $isCustomer
        ? '#93c5fd'
        : 'var(--Color-Primary-Default, #2563eb)'};
    text-decoration: underline;
    &:hover {
      text-decoration: none;
    }
  }

  /* Headers - scaled down for chat */
  h1, h2, h3, h4, h5, h6 {
    margin: 0.5em 0 0.25em 0;
    font-weight: 600;
    line-height: 1.3;
  }
  h1 { font-size: 1.1em; }
  h2 { font-size: 1.05em; }
  h3, h4, h5, h6 { font-size: 1em; }

  /* Blockquotes */
  blockquote {
    margin: 0.5em 0;
    padding-left: 0.75em;
    border-left: 3px solid ${({ $isCustomer }) =>
      $isCustomer
        ? 'rgba(255, 255, 255, 0.4)'
        : 'var(--Color-Border-Default, #e2e8f0)'};
    opacity: 0.9;
  }

  /* Horizontal rule */
  hr {
    margin: 0.75em 0;
    border: none;
    border-top: 1px solid ${({ $isCustomer }) =>
      $isCustomer
        ? 'rgba(255, 255, 255, 0.3)'
        : 'var(--Color-Border-Default, #e2e8f0)'};
  }
`;

export const MessageMeta = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-1, 4px);
  margin-top: var(--Space-1, 4px);
  font-size: var(--Font-Size-XS, 12px);
  opacity: 0.7;
`;

export const SenderName = styled.span`
  font-weight: 500;
  margin-bottom: var(--Space-1, 4px);
  display: block;
  font-size: var(--Font-Size-XS, 12px);
  opacity: 0.8;
`;

// Typing indicator
export const TypingIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2, 8px);
  padding: var(--Space-3, 12px);
  background: white;
  border-radius: 12px;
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
    background: var(--Color-Primary-Default, #2563eb);
    animation: ${bounce} 1.4s infinite ease-in-out;

    &:nth-child(1) { animation-delay: -0.32s; }
    &:nth-child(2) { animation-delay: -0.16s; }
    &:nth-child(3) { animation-delay: 0s; }
  }
`;

// Input area
export const InputContainer = styled.div`
  padding: var(--Space-3, 12px);
  background: white;
  border-top: 1px solid var(--Color-Border-Default, #e2e8f0);
`;

export const InputWrapper = styled.div`
  display: flex;
  gap: var(--Space-2, 8px);
  align-items: flex-end;
`;

export const MessageInput = styled.textarea`
  flex: 1;
  padding: var(--Space-3, 12px);
  border: 1px solid var(--Color-Border-Default, #e2e8f0);
  border-radius: 8px;
  resize: none;
  font-size: var(--Font-Size-SM, 14px);
  font-family: inherit;
  min-height: 44px;
  max-height: 120px;
  outline: none;
  transition: border-color 0.2s;

  &:focus {
    border-color: var(--Color-Primary-Default, #2563eb);
  }

  &:disabled {
    background: var(--Color-Background-Subtle, #f8fafc);
    cursor: not-allowed;
  }

  &::placeholder {
    color: var(--Color-Text-Subtle, #94a3b8);
  }
`;

export const SendButton = styled.button`
  width: 44px;
  height: 44px;
  border: none;
  border-radius: 8px;
  background: var(--Color-Primary-Default, #2563eb);
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s, transform 0.1s;

  &:hover:not(:disabled) {
    background: var(--Color-Primary-Hover, #1d4ed8);
  }

  &:active:not(:disabled) {
    transform: scale(0.95);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

// Welcome screen
export const WelcomeContainer = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--Space-6, 24px);
  text-align: center;
`;

export const WelcomeIcon = styled.div`
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--Color-Primary-Subtle, #dbeafe);
  color: var(--Color-Primary-Default, #2563eb);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: var(--Space-4, 16px);
`;

export const WelcomeTitle = styled.h2`
  margin: 0 0 var(--Space-2, 8px);
  font-size: var(--Font-Size-LG, 18px);
  color: var(--Color-Text-Default, #1e293b);
`;

export const WelcomeText = styled.p`
  margin: 0 0 var(--Space-4, 16px);
  color: var(--Color-Text-Subtle, #64748b);
  font-size: var(--Font-Size-SM, 14px);
  line-height: 1.5;
`;

export const WelcomeForm = styled.form`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--Space-3, 12px);
`;

export const FormInput = styled.input`
  padding: var(--Space-3, 12px);
  border: 1px solid var(--Color-Border-Default, #e2e8f0);
  border-radius: 8px;
  font-size: var(--Font-Size-SM, 14px);
  outline: none;
  transition: border-color 0.2s;

  &:focus {
    border-color: var(--Color-Primary-Default, #2563eb);
  }

  &::placeholder {
    color: var(--Color-Text-Subtle, #94a3b8);
  }
`;

export const StartButton = styled.button`
  padding: var(--Space-3, 12px);
  border: none;
  border-radius: 8px;
  background: var(--Color-Primary-Default, #2563eb);
  color: white;
  font-size: var(--Font-Size-SM, 14px);
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover:not(:disabled) {
    background: var(--Color-Primary-Hover, #1d4ed8);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

// Loading states
export const LoadingContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--Space-4, 16px);
`;

export const LoadingSpinner = styled.div`
  width: 24px;
  height: 24px;
  border: 2px solid var(--Color-Border-Default, #e2e8f0);
  border-top-color: var(--Color-Primary-Default, #2563eb);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;

  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;

// Error state
export const ErrorMessage = styled.div`
  padding: var(--Space-3, 12px);
  background: var(--Color-Error-Subtle, #fef2f2);
  color: var(--Color-Error-Default, #dc2626);
  border-radius: 8px;
  font-size: var(--Font-Size-SM, 14px);
  text-align: center;
  margin: var(--Space-2, 8px);
`;

// Date divider
export const DateDivider = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3, 12px);
  margin: var(--Space-2, 8px) 0;

  &::before,
  &::after {
    content: "";
    flex: 1;
    height: 1px;
    background: var(--Color-Border-Default, #e2e8f0);
  }
`;

export const DateLabel = styled.span`
  font-size: var(--Font-Size-XS, 12px);
  color: var(--Color-Text-Subtle, #94a3b8);
`;
