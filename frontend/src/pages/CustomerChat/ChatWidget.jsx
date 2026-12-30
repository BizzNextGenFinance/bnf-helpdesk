import { useState, useEffect, useRef, useCallback } from "react";
import { Send, Paperclip, FileText, X, Download, CreditCard, FileCheck, AlertCircle, HelpCircle, ChevronDown } from "lucide-react";
import bnfLogo from "../../assets/bnf-logo.jpg";
import ReactMarkdown from "react-markdown";
import customerSocketService from "../../services/customerSocket.service";
import { toApiUrl } from "../../common/utils/apiUrls";
import {
  WidgetContainer,
  ChatHeader,
  HeaderIcon,
  HeaderInfo,
  HeaderTitle,
  HeaderSubtitle,
  StatusDot,
  CloseButton,
  MessagesArea,
  MessageGroup,
  MessageBubble,
  MessageMeta,
  SenderName,
  TypingIndicator,
  TypingDots,
  InputRow,
  MessageInput,
  IconButton,
  SendButton,
  ErrorMessage,
  ConnectingOverlay,
  ConnectingSpinner,
  ConnectingText,
  FilePreview,
  FilePreviewName,
  FilePreviewSize,
  FilePreviewRemove,
  AttachmentLink,
  AttachmentName,
  AttachmentSize,
  WelcomeContainer,
  WelcomeIcon,
  WelcomeTitle,
  WelcomeSubtitle,
  QuickActionsGrid,
  QuickActionButton,
  QuickActionIcon,
  QuickActionLabel,
} from "./styles";

const SESSION_STORAGE_KEY = "bnf_widget_session";

const INPUT_HEIGHT = {
  MIN: 36,
  MAX: 56,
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

const formatFileSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/**
 * ChatWidget
 *
 * Customer-facing chat widget with anonymous session support.
 * Auto-connects and initializes session on mount.
 */
export const ChatWidget = ({ onClose }) => {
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
        setError("Failed to connect. Please try again.");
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
        // Initialize session (anonymous - no name/mobile required)
        const response = await customerSocketService.initSession(
          "", // No mobile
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
          setError("Failed to initialize chat. Please try again.");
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
      // Don't disconnect on unmount - keep session alive for reopening
    };
  }, []);

  const resetInputHeight = useCallback(() => {
    if (inputRef.current) {
      inputRef.current.style.height = `${INPUT_HEIGHT.MIN}px`;
    }
  }, []);

  const handleSend = useCallback(async (quickActionText = null) => {
    const content = quickActionText || messageText.trim();
    const file = quickActionText ? null : selectedFile;

    if ((!content && !file) || isSending || !isSessionReady) return;

    const tempId = `temp_${Date.now()}`;

    setMessages((prev) => [
      ...prev,
      {
        id: tempId,
        content: content || `Attachment: ${file.name}`,
        senderType: "CUSTOMER",
        senderName: "You",
        timestamp: new Date().toISOString(),
        isTemp: true,
        attachment: file ? { fileName: file.name, sizeBytes: file.size } : null,
      },
    ]);

    if (!quickActionText) {
      setMessageText("");
      setSelectedFile(null);
    }
    setIsSending(true);
    setError("");

    try {
      const response = file
        ? await customerSocketService.sendAttachment(file, content)
        : await customerSocketService.sendMessage(content);

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === tempId
            ? {
                ...msg,
                id: response.messageId,
                isTemp: false,
                attachment: msg.attachment
                  ? { ...msg.attachment, id: response.attachmentId, downloadUrl: response.downloadUrl || "" }
                  : null,
              }
            : msg
        )
      );
    } catch (err) {
      setMessages((prev) => prev.filter((msg) => msg.id !== tempId));
      if (!quickActionText) {
        setMessageText(content);
        setSelectedFile(file);
      }
      setError(err.message || "Failed to send message");
    } finally {
      setIsSending(false);
      resetInputHeight();
    }
  }, [messageText, selectedFile, isSending, isSessionReady, resetInputHeight]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const resizeTextarea = (textarea) => {
    textarea.style.height = `${INPUT_HEIGHT.MIN}px`;
    textarea.style.height = `${Math.min(textarea.scrollHeight, INPUT_HEIGHT.MAX)}px`;
  };

  const handleInputChange = useCallback((e) => {
    setMessageText(e.target.value);
    resizeTextarea(e.target);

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

  return (
    <WidgetContainer>
      {isConnecting && (
        <ConnectingOverlay>
          <ConnectingSpinner />
          <ConnectingText>Connecting to support...</ConnectingText>
        </ConnectingOverlay>
      )}

      <ChatHeader>
        <HeaderIcon>
          <img src={bnfLogo} alt="BNF" style={{ width: "24px", height: "24px", objectFit: "contain" }} />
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
        {onClose && (
          <CloseButton onClick={onClose} aria-label="Close chat">
            <ChevronDown size={24} />
          </CloseButton>
        )}
      </ChatHeader>

      <MessagesArea>
        {/* Welcome screen with quick actions shown initially */}
        {messages.length === 0 && isSessionReady && (
          <WelcomeContainer>
            <WelcomeIcon>
              <img src={bnfLogo} alt="BNF Finance" />
            </WelcomeIcon>
            <WelcomeTitle>Welcome to BNF Finance Support</WelcomeTitle>
            <WelcomeSubtitle>
              How can we help you today? Choose an option below or type your question.
            </WelcomeSubtitle>
            <QuickActionsGrid>
              <QuickActionButton onClick={() => handleSend("I have a question about my loan and EMI")}>
                <QuickActionIcon>
                  <HelpCircle size={20} />
                </QuickActionIcon>
                <QuickActionLabel>Loan & EMI Questions</QuickActionLabel>
              </QuickActionButton>
              <QuickActionButton onClick={() => handleSend("I want to check my payment status")}>
                <QuickActionIcon>
                  <CreditCard size={20} />
                </QuickActionIcon>
                <QuickActionLabel>Check Payment Status</QuickActionLabel>
              </QuickActionButton>
              <QuickActionButton onClick={() => handleSend("I want to register a complaint")}>
                <QuickActionIcon>
                  <AlertCircle size={20} />
                </QuickActionIcon>
                <QuickActionLabel>Register a Complaint</QuickActionLabel>
              </QuickActionButton>
              <QuickActionButton onClick={() => handleSend("I need to request documents like NOC or statements")}>
                <QuickActionIcon>
                  <FileCheck size={20} />
                </QuickActionIcon>
                <QuickActionLabel>Request Documents</QuickActionLabel>
              </QuickActionButton>
            </QuickActionsGrid>
          </WelcomeContainer>
        )}

        {messages.map((msg) => {
          const isCustomer = msg.senderType === "CUSTOMER";
          const displayContent = isCustomer ? msg.content : sanitizeContent(msg.content);
          const attachment = msg.attachment || (msg.attachments && msg.attachments[0]) || null;

          return (
            <MessageGroup key={msg.id} $isCustomer={isCustomer}>
              <MessageBubble $isCustomer={isCustomer} $isTemp={msg.isTemp}>
                {attachment && (
                  <AttachmentLink
                    href={attachment.downloadUrl ? toApiUrl(attachment.downloadUrl) : "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    $isCustomer={isCustomer}
                    $hasContent={!!displayContent}
                    onClick={(e) => !attachment.downloadUrl && e.preventDefault()}
                  >
                    <FileText size={16} />
                    <AttachmentName>
                      {attachment.originalName || attachment.fileName}
                    </AttachmentName>
                    {attachment.downloadUrl && <Download size={16} />}
                  </AttachmentLink>
                )}
                {isCustomer ? (
                  displayContent
                ) : (
                  displayContent && <ReactMarkdown>{displayContent}</ReactMarkdown>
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
        <FilePreview>
          <FileText size={18} style={{ color: "var(--Color-Action-Primary, #28444e)", flexShrink: 0 }} />
          <FilePreviewName>{selectedFile.name}</FilePreviewName>
          <FilePreviewSize>{formatFileSize(selectedFile.size)}</FilePreviewSize>
          <FilePreviewRemove onClick={handleRemoveFile} aria-label="Remove file">
            <X size={16} />
          </FilePreviewRemove>
        </FilePreview>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        style={{ display: "none" }}
        onChange={handleFileSelect}
      />

      <InputRow>
        <IconButton
          onClick={handleAttachClick}
          disabled={isSending || !isSessionReady}
          title="Attach PDF (max 5MB)"
          aria-label="Attach file"
        >
          <Paperclip size={16} />
        </IconButton>
        <MessageInput
          ref={inputRef}
          placeholder="Type your message..."
          value={messageText}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          disabled={isSending || !isSessionReady}
          rows={1}
        />
        <SendButton
          onClick={() => handleSend()}
          disabled={(!messageText.trim() && !selectedFile) || isSending || !isSessionReady}
          aria-label="Send message"
        >
          <Send size={16} />
        </SendButton>
      </InputRow>
    </WidgetContainer>
  );
};

export default ChatWidget;
