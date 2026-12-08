import { useState, useRef, useEffect, useCallback } from "react";
import { MessageCircle, Send, X, Bot, Paperclip, FileText } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useCustomerChat } from "../../common/hooks/useCustomerChat";
import { formatFileSize } from "../../common/utils/helpers";
import { toApiUrl } from "../../common/utils/apiUrls";
import {
  WidgetContainer,
  Header,
  HeaderIcon,
  HeaderInfo,
  HeaderTitle,
  HeaderStatus,
  CloseButton,
  MessagesContainer,
  MessageBubble,
  MessageContent,
  MarkdownContent,
  MessageMeta,
  SenderName,
  TypingIndicator,
  TypingDots,
  InputContainer,
  InputWrapper,
  MessageInput,
  SendButton,
  WelcomeContainer,
  WelcomeIcon,
  WelcomeTitle,
  WelcomeText,
  WelcomeForm,
  FormInput,
  StartButton,
  LoadingContainer,
  LoadingSpinner,
  ErrorMessage,
  DateDivider,
  DateLabel,
} from "./styles";

const formatTime = (timestamp) => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const formatDateLabel = (dateString) => {
  const date = new Date(dateString);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
};

const groupMessagesByDate = (messages) => {
  const groups = [];
  let currentDate = null;
  let currentGroup = [];

  messages.forEach((message) => {
    const msgDate = new Date(message.timestamp || message.createdAt).toDateString();
    if (msgDate !== currentDate) {
      if (currentGroup.length > 0) {
        groups.push({ date: currentDate, messages: currentGroup });
      }
      currentDate = msgDate;
      currentGroup = [message];
    } else {
      currentGroup.push(message);
    }
  });

  if (currentGroup.length > 0) {
    groups.push({ date: currentDate, messages: currentGroup });
  }

  return groups;
};

/**
 * CustomerChatWidget
 *
 * Customer-facing chat widget for AI-powered support.
 */
export const CustomerChatWidget = ({ onClose }) => {
  const {
    messages,
    isConnected,
    isConnecting,
    isSessionReady,
    isSending,
    isLoadingHistory,
    isTyping,
    sessionInfo,
    error,
    initSession,
    sendMessage,
    sendTyping,
    clearSession,
  } = useCustomerChat();

  const [inputValue, setInputValue] = useState("");
  const [formData, setFormData] = useState({ name: "", mobile: "" });
  const [isStarting, setIsStarting] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Focus input when session is ready
  useEffect(() => {
    if (isSessionReady) {
      inputRef.current?.focus();
    }
  }, [isSessionReady]);

  const handleStartChat = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.mobile.trim()) return;

    setIsStarting(true);
    try {
      await initSession(formData.mobile, formData.name);
    } catch {
      // Error is handled by the hook
    } finally {
      setIsStarting(false);
    }
  };

  const handleSendMessage = async () => {
    if ((!inputValue.trim() && !selectedFile) || isSending) return;

    const content = inputValue.trim();
    const file = selectedFile;
    setInputValue("");
    setSelectedFile(null);

    try {
      await sendMessage(content, file);
    } catch {
      // Error is handled by the hook
      setInputValue(content); // Restore input on error
      setSelectedFile(file); // Restore file on error
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const MAX_SIZE = 5 * 1024 * 1024; // 5MB
      if (file.size > MAX_SIZE) {
        alert("File size exceeds 5MB limit.");
        return;
      }
      if (file.type !== "application/pdf") {
        alert("Only PDF files are allowed.");
        return;
      }
      setSelectedFile(file);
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

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleInputChange = useCallback(
    (e) => {
      setInputValue(e.target.value);

      // Send typing indicator
      sendTyping(true);

      // Clear previous timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Stop typing indicator after 2 seconds of inactivity
      typingTimeoutRef.current = setTimeout(() => {
        sendTyping(false);
      }, 2000);
    },
    [sendTyping]
  );

  const getSenderName = (message) => {
    if (message.senderType === "CUSTOMER") return "You";
    if (message.senderType === "AI") return "AI Assistant";
    if (message.senderType === "AGENT") return message.senderName || "Support Agent";
    return "System";
  };

  const groupedMessages = groupMessagesByDate(messages);

  // Welcome screen (not yet started)
  if (!isSessionReady) {
    return (
      <WidgetContainer>
        <Header>
          <HeaderIcon>
            <Bot size={24} />
          </HeaderIcon>
          <HeaderInfo>
            <HeaderTitle>BNF Support</HeaderTitle>
            <HeaderStatus>
              {isConnecting ? "Connecting..." : isConnected ? "Online" : "Offline"}
            </HeaderStatus>
          </HeaderInfo>
          {onClose && (
            <CloseButton onClick={onClose} aria-label="Close chat">
              <X size={20} />
            </CloseButton>
          )}
        </Header>

        <WelcomeContainer>
          <WelcomeIcon>
            <MessageCircle size={32} />
          </WelcomeIcon>
          <WelcomeTitle>Welcome to BNF Support</WelcomeTitle>
          <WelcomeText>
            Our AI assistant is here to help you with loan inquiries, EMI status,
            complaints, and more. Enter your details to start chatting.
          </WelcomeText>

          {error && <ErrorMessage>{error}</ErrorMessage>}

          <WelcomeForm onSubmit={handleStartChat}>
            <FormInput
              type="text"
              placeholder="Your Name"
              value={formData.name}
              onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
              disabled={isStarting}
              required
            />
            <FormInput
              type="tel"
              placeholder="Mobile Number (10 digits)"
              value={formData.mobile}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                setFormData((f) => ({ ...f, mobile: val }));
              }}
              disabled={isStarting}
              required
              pattern="[0-9]{10}"
            />
            <StartButton
              type="submit"
              disabled={
                isStarting ||
                !isConnected ||
                !formData.name.trim() ||
                formData.mobile.length !== 10
              }
            >
              {isStarting ? "Starting..." : "Start Chat"}
            </StartButton>
          </WelcomeForm>
        </WelcomeContainer>
      </WidgetContainer>
    );
  }

  // Chat interface
  return (
    <WidgetContainer>
      <Header>
        <HeaderIcon>
          <Bot size={24} />
        </HeaderIcon>
        <HeaderInfo>
          <HeaderTitle>BNF Support</HeaderTitle>
          <HeaderStatus>
            {sessionInfo?.isAuthenticated ? "Verified" : "AI Assistant"}
          </HeaderStatus>
        </HeaderInfo>
        {onClose && (
          <CloseButton onClick={onClose} aria-label="Close chat">
            <X size={20} />
          </CloseButton>
        )}
      </Header>

      <MessagesContainer>
        {isLoadingHistory && (
          <LoadingContainer>
            <LoadingSpinner />
          </LoadingContainer>
        )}

        {messages.length === 0 && !isLoadingHistory && (
          <MessageBubble $isCustomer={false}>
            <SenderName>AI Assistant</SenderName>
            <MessageContent>
              Hello {sessionInfo?.customerName || "there"}! I&apos;m your AI assistant.
              How can I help you today? You can ask about your loan status, EMI details,
              or register a complaint.
            </MessageContent>
          </MessageBubble>
        )}

        {groupedMessages.map((group) => (
          <div key={group.date}>
            <DateDivider>
              <DateLabel>{formatDateLabel(group.date)}</DateLabel>
            </DateDivider>
            {group.messages.map((message) => {
              const isCustomer = message.senderType === "CUSTOMER";
              // Handle both 'attachment' (from optimistic update) and 'attachments' array (from server)
              const attachment = message.attachment || (message.attachments && message.attachments[0]) || null;
              return (
                <MessageBubble
                  key={message.id}
                  $isCustomer={isCustomer}
                  $isTemp={message.isTemp}
                >
                  {!isCustomer && <SenderName>{getSenderName(message)}</SenderName>}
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
                        marginBottom: "4px",
                        background: isCustomer ? "rgba(255,255,255,0.15)" : "var(--Color-Background-Default, #fff)",
                        borderRadius: "6px",
                        textDecoration: "none",
                        color: "inherit",
                        fontSize: "13px",
                      }}
                    >
                      <FileText size={16} />
                      <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {attachment.originalName || attachment.fileName}
                      </span>
                      {attachment.sizeBytes && (
                        <span style={{ fontSize: "11px", opacity: 0.7 }}>
                          {formatFileSize(attachment.sizeBytes)}
                        </span>
                      )}
                    </a>
                  )}
                  {isCustomer ? (
                    <MessageContent>{message.content}</MessageContent>
                  ) : (
                    <MarkdownContent $isCustomer={false}>
                      <ReactMarkdown>{message.content}</ReactMarkdown>
                    </MarkdownContent>
                  )}
                  <MessageMeta>
                    {formatTime(message.timestamp || message.createdAt)}
                  </MessageMeta>
                </MessageBubble>
              );
            })}
          </div>
        ))}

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
      </MessagesContainer>

      {error && <ErrorMessage>{error}</ErrorMessage>}

      <InputContainer>
        {selectedFile && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 12px",
            background: "var(--Color-Background-Subtle, #f5f5f5)",
            borderBottom: "1px solid var(--Color-Border-Default, #e0e0e0)",
            fontSize: "14px",
          }}>
            <FileText size={16} style={{ color: "var(--Color-Action-Primary, #2563eb)" }} />
            <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {selectedFile.name}
            </span>
            <button
              onClick={handleRemoveFile}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "4px",
                color: "var(--Color-Text-Muted, #666)",
              }}
              aria-label="Remove file"
            >
              <X size={14} />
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
        <InputWrapper>
          <button
            onClick={handleAttachClick}
            disabled={isSending || !inputValue.trim()}
            style={{
              background: "#e0e0e0",
              border: "1px solid #999",
              borderRadius: "8px",
              cursor: isSending || !inputValue.trim() ? "not-allowed" : "pointer",
              padding: "10px",
              color: "#333",
              opacity: isSending || !inputValue.trim() ? 0.5 : 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            aria-label="Attach file"
            title={inputValue.trim() ? "Attach PDF (max 5MB)" : "Type a message first to attach a file"}
          >
            <Paperclip size={20} />
          </button>
          <MessageInput
            ref={inputRef}
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Type your message..."
            disabled={isSending}
            rows={1}
          />
          <SendButton
            onClick={handleSendMessage}
            disabled={(!inputValue.trim() && !selectedFile) || isSending}
            aria-label="Send message"
          >
            <Send size={20} />
          </SendButton>
        </InputWrapper>
      </InputContainer>
    </WidgetContainer>
  );
};

export default CustomerChatWidget;
