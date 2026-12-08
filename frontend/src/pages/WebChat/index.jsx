import { useState, useEffect, useRef, useCallback } from "react";
import styled, { keyframes } from "styled-components";
import { Send, Bot, Paperclip, FileText, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import customerSocketService from "../../services/customerSocket.service";
import { toApiUrl } from "../../common/utils/apiUrls";

// ─── Animations ───────────────────────────────────────────────────────────────

const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
`;

const bounce = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
`;

// ─── Styled Components ────────────────────────────────────────────────────────

const PageWrapper = styled.div`
  min-height: 100vh;
  background: var(--Color-Background-Root, #f1f5f9);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--Space-4, 16px);
`;

const ChatCard = styled.div`
  width: 100%;
  max-width: 440px;
  background: var(--Color-Background-Default, #ffffff);
  border-radius: 16px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.12);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  height: 90vh;
  max-height: 700px;
`;

const ChatHeader = styled.div`
  background: var(--Color-Action-Primary, #2563eb);
  color: white;
  padding: var(--Space-4, 16px) var(--Space-5, 20px);
  display: flex;
  align-items: center;
  gap: var(--Space-3, 12px);
  flex-shrink: 0;
`;

const HeaderIcon = styled.div`
  width: 44px;
  height: 44px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const HeaderInfo = styled.div`
  flex: 1;
`;

const HeaderTitle = styled.div`
  font-size: var(--Font-Size-MD, 16px);
  font-weight: 600;
`;

const HeaderSubtitle = styled.div`
  font-size: var(--Font-Size-SM, 14px);
  opacity: 0.9;
  display: flex;
  align-items: center;
  gap: var(--Space-1, 4px);
`;

const StatusDot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ $online }) => ($online ? "#22c55e" : "#94a3b8")};
`;

// Messages Area
const MessagesArea = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: var(--Space-4, 16px);
  display: flex;
  flex-direction: column;
  gap: var(--Space-3, 12px);
  background: var(--Color-Background-Subtle, #f8fafc);
`;

const MessageGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-1, 4px);
  align-items: ${({ $isCustomer }) => ($isCustomer ? "flex-end" : "flex-start")};
`;

const MessageBubble = styled.div`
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
    background: var(--Color-Background-Subtle, #f1f5f9);
  }

  pre {
    margin: 0.5em 0;
    padding: 0.75em;
    border-radius: 6px;
    overflow-x: auto;
    background: var(--Color-Background-Subtle, #f1f5f9);

    code {
      padding: 0;
      background: none;
    }
  }

  a {
    color: var(--Color-Action-Primary, #2563eb);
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
    border-left: 3px solid var(--Color-Border-Default, #e2e8f0);
    opacity: 0.9;
  }
`;

const MessageMeta = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-1, 4px);
  font-size: var(--Font-Size-XS, 12px);
  color: var(--Color-Text-Muted, #94a3b8);
  padding: 0 var(--Space-2, 8px);
`;

const SenderName = styled.span`
  font-weight: 500;
`;

// Typing Indicator
const TypingIndicator = styled.div`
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

const TypingDots = styled.div`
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
const InputRow = styled.div`
  display: flex;
  gap: var(--Space-2, 8px);
  padding: var(--Space-3, 12px) var(--Space-4, 16px);
  border-top: 1px solid var(--Color-Border-Default, #e2e8f0);
  background: white;
  flex-shrink: 0;
`;

const MessageInput = styled.textarea`
  flex: 1;
  padding: var(--Space-3, 12px);
  border: 1px solid var(--Color-Border-Default, #e2e8f0);
  border-radius: 8px;
  font-size: var(--Font-Size-SM, 14px);
  font-family: inherit;
  color: var(--Color-Text-Default, #1e293b);
  background: var(--Color-Background-Subtle, #f8fafc);
  resize: none;
  min-height: 44px;
  max-height: 100px;
  outline: none;
  transition: border-color 0.2s;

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

const SendButtonStyled = styled.button`
  width: 44px;
  height: 44px;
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

const ErrorMessage = styled.div`
  padding: var(--Space-2, 8px) var(--Space-3, 12px);
  background: var(--Color-Status-Error-Light, #fef2f2);
  color: var(--Color-Status-Error, #dc2626);
  border-radius: 8px;
  font-size: var(--Font-Size-SM, 14px);
  text-align: center;
  margin: var(--Space-2, 8px);
`;

const LoadingSpinner = styled.div`
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;

  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;

const ConnectingOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: var(--Space-3, 12px);
  z-index: 10;
`;

const ConnectingSpinner = styled.div`
  width: 40px;
  height: 40px;
  border: 3px solid var(--Color-Border-Default, #e2e8f0);
  border-top-color: var(--Color-Action-Primary, #2563eb);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;

  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;

const ConnectingText = styled.div`
  color: var(--Color-Text-Subtle, #64748b);
  font-size: var(--Font-Size-SM, 14px);
`;

// ─── Helper Functions ─────────────────────────────────────────────────────────

const formatTime = (timestamp) => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const getSenderName = (message) => {
  if (message.senderType === "CUSTOMER") return "You";
  if (message.senderType === "AI") return "AI Assistant";
  if (message.senderType === "AGENT") return message.senderName || "Support Agent";
  return "System";
};

/**
 * Sanitize message content - remove any leaked internal markers
 * Defense-in-depth: AI Engine and Backend should strip these, but we double-check
 */
const sanitizeContent = (content) => {
  if (!content) return "";
  return content
    .replace(/<thinking>[\s\S]*?<\/thinking>\s*/gi, "")
    .replace(/<scratchpad>[\s\S]*?<\/scratchpad>\s*/gi, "")
    .replace(/<internal>[\s\S]*?<\/internal>\s*/gi, "")
    .trim();
};

const SESSION_STORAGE_KEY = "bnf_webchat_session";

// ─── Main Component ───────────────────────────────────────────────────────────

export const WebChat = () => {
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);
  const [isSessionReady, setIsSessionReady] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [sessionInfo, setSessionInfo] = useState(null);
  const [error, setError] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Connect and initialize session on mount
  useEffect(() => {
    let mounted = true;

    const initializeChat = async () => {
      setIsConnecting(true);
      customerSocketService.connect();

      // Wait for connection
      let attempts = 0;
      while (!customerSocketService.isConnected() && attempts < 50 && mounted) {
        await new Promise((r) => setTimeout(r, 100));
        attempts++;
      }

      if (!mounted) return;

      if (!customerSocketService.isConnected()) {
        setError("Failed to connect. Please refresh the page.");
        setIsConnecting(false);
        return;
      }

      setIsConnected(true);

      // Check for existing session or create new one
      const savedSession = sessionStorage.getItem(SESSION_STORAGE_KEY);
      let sessionId = null;

      if (savedSession) {
        try {
          const parsed = JSON.parse(savedSession);
          sessionId = parsed.sessionId;
        } catch {
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        }
      }

      try {
        // Initialize session (anonymous - no name/mobile required initially)
        const response = await customerSocketService.initSession(
          "", // No mobile initially
          "Guest", // Default name
          sessionId
        );

        const sessionData = {
          sessionId: response.sessionId,
          conversationId: response.conversationId,
          isAuthenticated: false,
        };

        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
        setSessionInfo(sessionData);
        setIsSessionReady(true);

        // Load history if resuming session
        if (sessionId) {
          try {
            const history = await customerSocketService.getHistory();
            if (history.messages?.length > 0) {
              setMessages(history.messages);
            }
          } catch {
            // No history, that's fine
          }
        }
      } catch (err) {
        console.error("Session init failed:", err);
        // Clear saved session and try fresh
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        try {
          const response = await customerSocketService.initSession("", "Guest", null);
          const sessionData = {
            sessionId: response.sessionId,
            conversationId: response.conversationId,
            isAuthenticated: false,
          };
          sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
          setSessionInfo(sessionData);
          setIsSessionReady(true);
        } catch {
          setError("Failed to initialize chat. Please refresh.");
        }
      }

      setIsConnecting(false);

      // Focus input
      setTimeout(() => inputRef.current?.focus(), 100);
    };

    initializeChat();

    // Listen for incoming messages
    const unsubMessage = customerSocketService.onMessage((message) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
      setIsTyping(false);
    });

    // Listen for typing indicators
    const unsubTyping = customerSocketService.onTyping(({ isTyping: typing }) => {
      setIsTyping(typing);
    });

    // Listen for session updates (e.g., after OTP verification)
    const unsubSession = customerSocketService.onSessionUpdate((data) => {
      setSessionInfo((prev) => ({ ...prev, ...data }));
      const current = JSON.parse(sessionStorage.getItem(SESSION_STORAGE_KEY) || "{}");
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ ...current, ...data }));
    });

    return () => {
      mounted = false;
      unsubMessage();
      unsubTyping();
      unsubSession();
      customerSocketService.disconnect();
    };
  }, []);

  // Send message
  const handleSendMessage = async () => {
    if (!messageText.trim() || isSending || !isSessionReady) return;

    const content = messageText.trim();
    const tempId = `temp_${Date.now()}`;

    // Optimistic update
    setMessages((prev) => [
      ...prev,
      {
        id: tempId,
        content,
        senderType: "CUSTOMER",
        senderName: "You",
        timestamp: new Date().toISOString(),
        isTemp: true,
      },
    ]);
    setMessageText("");
    setIsSending(true);
    setError("");

    try {
      const response = await customerSocketService.sendMessage(content);

      // Update temp message with real ID
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === tempId
            ? { ...msg, id: response.messageId, isTemp: false }
            : msg
        )
      );
    } catch (err) {
      // Remove temp message on error
      setMessages((prev) => prev.filter((msg) => msg.id !== tempId));
      setMessageText(content);
      setError(err.message || "Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleInputChange = useCallback((e) => {
    setMessageText(e.target.value);

    // Send typing indicator
    customerSocketService.sendTyping(true);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      customerSocketService.sendTyping(false);
    }, 2000);
  }, []);

  // File handling
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const MAX_SIZE = 5 * 1024 * 1024; // 5MB
      if (file.size > MAX_SIZE) {
        setError("File size exceeds 5MB limit.");
        return;
      }
      if (file.type !== "application/pdf") {
        setError("Only PDF files are allowed.");
        return;
      }
      setSelectedFile(file);
      setError("");
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleAttachClick = () => {
    fileInputRef.current?.click();
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
  };

  // Send message with optional attachment
  const handleSendWithAttachment = async () => {
    if ((!messageText.trim() && !selectedFile) || isSending || !isSessionReady) return;

    const content = messageText.trim();
    const file = selectedFile;
    const tempId = `temp_${Date.now()}`;

    // Optimistic update
    setMessages((prev) => [
      ...prev,
      {
        id: tempId,
        content: content || (file ? `Attachment: ${file.name}` : ""),
        senderType: "CUSTOMER",
        senderName: "You",
        timestamp: new Date().toISOString(),
        isTemp: true,
        attachment: file ? { fileName: file.name, sizeBytes: file.size } : null,
      },
    ]);
    setMessageText("");
    setSelectedFile(null);
    setIsSending(true);
    setError("");

    try {
      let response;
      if (file) {
        response = await customerSocketService.sendAttachment(file, content);
      } else {
        response = await customerSocketService.sendMessage(content);
      }

      // Update temp message with real ID and attachment info
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === tempId
            ? {
                ...msg,
                id: response.messageId,
                isTemp: false,
                // Update attachment with downloadUrl from response
                attachment: msg.attachment
                  ? {
                      ...msg.attachment,
                      id: response.attachmentId,
                      downloadUrl: response.downloadUrl || "",
                    }
                  : null,
              }
            : msg
        )
      );
    } catch (err) {
      // Remove temp message on error
      setMessages((prev) => prev.filter((msg) => msg.id !== tempId));
      setMessageText(content);
      setSelectedFile(file);
      setError(err.message || "Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <PageWrapper>
      <ChatCard style={{ position: "relative" }}>
        {isConnecting && (
          <ConnectingOverlay>
            <ConnectingSpinner />
            <ConnectingText>Connecting to support...</ConnectingText>
          </ConnectingOverlay>
        )}

        <ChatHeader>
          <HeaderIcon>
            <Bot size={24} />
          </HeaderIcon>
          <HeaderInfo>
            <HeaderTitle>BNF Finance Support</HeaderTitle>
            <HeaderSubtitle>
              <StatusDot $online={isConnected} />
              {isConnected
                ? sessionInfo?.isAuthenticated
                  ? "Verified Customer"
                  : "AI Assistant"
                : "Connecting..."}
            </HeaderSubtitle>
          </HeaderInfo>
        </ChatHeader>

        <MessagesArea>
          {/* Welcome message shown initially */}
          {messages.length === 0 && isSessionReady && (
            <MessageGroup $isCustomer={false}>
              <MessageBubble $isCustomer={false}>
                Hello! I&apos;m your AI assistant at BNF Finance. How can I help you today?
                {"\n\n"}I can help you with:
                {"\n"}- General questions about loans and EMI
                {"\n"}- Check your loan or payment status (requires verification)
                {"\n"}- Register a complaint
                {"\n"}- Request documents like NOC or statements
                {"\n\n"}Just type your question below!
              </MessageBubble>
              <MessageMeta>
                <SenderName>AI Assistant</SenderName>
              </MessageMeta>
            </MessageGroup>
          )}

          {messages.map((msg) => {
            const isCustomer = msg.senderType === "CUSTOMER";
            const displayContent = isCustomer ? msg.content : sanitizeContent(msg.content);
            // Handle both 'attachment' (from optimistic update) and 'attachments' array (from server)
            const attachment = msg.attachment || (msg.attachments && msg.attachments[0]) || null;
            return (
              <MessageGroup key={msg.id} $isCustomer={isCustomer}>
                <MessageBubble $isCustomer={isCustomer} $isTemp={msg.isTemp}>
                  {attachment && (
                    <a
                      href={attachment.downloadUrl ? toApiUrl(attachment.downloadUrl) : "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "8px",
                        marginBottom: displayContent ? "8px" : 0,
                        background: isCustomer ? "rgba(255,255,255,0.15)" : "#f1f5f9",
                        borderRadius: "6px",
                        fontSize: "13px",
                        textDecoration: "none",
                        color: "inherit",
                        cursor: attachment.downloadUrl ? "pointer" : "default",
                      }}
                      onClick={(e) => !attachment.downloadUrl && e.preventDefault()}
                    >
                      <FileText size={16} />
                      <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {attachment.originalName || attachment.fileName}
                      </span>
                      {attachment.sizeBytes && (
                        <span style={{ fontSize: "11px", opacity: 0.7 }}>
                          {(attachment.sizeBytes / 1024).toFixed(1)} KB
                        </span>
                      )}
                    </a>
                  )}
                  {isCustomer ? (
                    displayContent
                  ) : (
                    <ReactMarkdown>{displayContent}</ReactMarkdown>
                  )}
                </MessageBubble>
                <MessageMeta>
                  <SenderName>{getSenderName(msg)}</SenderName>
                  <span>·</span>
                  <span>{formatTime(msg.timestamp || msg.createdAt)}</span>
                </MessageMeta>
              </MessageGroup>
            );
          })}

          {isTyping && (
            <TypingIndicator>
              <TypingDots>
                <span />
                <span />
                <span />
              </TypingDots>
            </TypingIndicator>
          )}

          <div ref={messagesEndRef} />
        </MessagesArea>

        {error && <ErrorMessage>{error}</ErrorMessage>}

        {selectedFile && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 16px",
            background: "#f1f5f9",
            borderTop: "1px solid #e2e8f0",
            fontSize: "14px",
          }}>
            <FileText size={18} style={{ color: "#2563eb" }} />
            <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {selectedFile.name}
            </span>
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              {(selectedFile.size / 1024).toFixed(1)} KB
            </span>
            <button
              onClick={handleRemoveFile}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "4px",
                color: "#64748b",
                display: "flex",
              }}
            >
              <X size={16} />
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          style={{ display: "none" }}
          onChange={handleFileSelect}
        />

        <InputRow>
          <button
            onClick={handleAttachClick}
            disabled={isSending || !isSessionReady || !messageText.trim()}
            style={{
              width: "44px",
              height: "44px",
              background: "#f1f5f9",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              cursor: isSending || !isSessionReady || !messageText.trim() ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#64748b",
              opacity: isSending || !isSessionReady || !messageText.trim() ? 0.5 : 1,
              flexShrink: 0,
            }}
            title={messageText.trim() ? "Attach PDF (max 5MB)" : "Type a message first to attach a file"}
          >
            <Paperclip size={18} />
          </button>
          <MessageInput
            ref={inputRef}
            placeholder="Type your message..."
            value={messageText}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            disabled={isSending || !isSessionReady}
            rows={1}
          />
          <SendButtonStyled
            onClick={handleSendWithAttachment}
            disabled={(!messageText.trim() && !selectedFile) || isSending || !isSessionReady}
          >
            {isSending ? <LoadingSpinner /> : <Send size={18} />}
          </SendButtonStyled>
        </InputRow>
      </ChatCard>
    </PageWrapper>
  );
};

export default WebChat;
