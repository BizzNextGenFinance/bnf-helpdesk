import { useState, useRef, useEffect, useCallback } from "react";
import { MessageCircle, Send, X, Bot } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useCustomerChat } from "../../common/hooks/useCustomerChat";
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
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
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
    if (!inputValue.trim() || isSending) return;

    const content = inputValue.trim();
    setInputValue("");

    try {
      await sendMessage(content);
    } catch {
      // Error is handled by the hook
      setInputValue(content); // Restore input on error
    }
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
              return (
                <MessageBubble
                  key={message.id}
                  $isCustomer={isCustomer}
                  $isTemp={message.isTemp}
                >
                  {!isCustomer && <SenderName>{getSenderName(message)}</SenderName>}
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
        <InputWrapper>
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
            disabled={!inputValue.trim() || isSending}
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
