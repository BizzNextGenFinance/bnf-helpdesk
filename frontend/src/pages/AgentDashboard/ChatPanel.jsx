import { useEffect, useRef, useMemo, useCallback, useState } from "react";
import ChatMessage from "../../common/components/ChatMessage";
import ReplyBox from "../../common/components/ReplyBox";
import { useChat } from "../../common/hooks/useChat";
import { formatDate } from "../../common/utils/helpers";
import styled from "styled-components";
import {
  ChatContainer,
  MessagesContainer,
  DateDivider,
  DateLabel,
  LoadingContainer,
  Spinner,
  EmptyState,
  EmptyTitle,
  EmptyDescription,
} from "./styles";
import { MessageSquare, UserCheck } from "lucide-react";

const TakeoverBanner = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  padding: var(--Space-3) var(--Space-4);
  background: var(--Color-Background-Subtle, #f8f9fa);
  border-top: 1px solid var(--Color-Border-Default);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
`;

const groupMessagesByDate = (messages) => {
  const groups = [];
  let currentDate = null;
  let currentGroup = [];

  // Ensure messages is always an array
  const safeMessages = Array.isArray(messages) ? messages : [];

  safeMessages.forEach((message) => {
    const messageDate = new Date(message.createdAt).toDateString();

    if (messageDate !== currentDate) {
      if (currentGroup.length > 0) {
        groups.push({ date: currentDate, messages: currentGroup });
      }
      currentDate = messageDate;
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

const formatDateLabel = (dateString) => {
  const date = new Date(dateString);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return "Today";
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }
  return formatDate(date, "short");
};

export const ChatPanel = ({
  caseId,
  caseData,
  templates = [],
  disabled = false,
  onAttachmentUploaded,
}) => {
  const messagesEndRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const {
    messages,
    typingUsers,
    isSending,
    isLoadingMessages,
    sendMessage,
    sendTyping,
  } = useChat(caseId);

  // Auto scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Include all messages including internal notes (displayed centered in chat)
  // Internal notes are shown with a distinct style so agents see the full context
  const chatMessages = useMemo(() => messages, [messages]);

  // Group messages by date
  const groupedMessages = useMemo(() => groupMessagesByDate(chatMessages), [chatMessages]);

  const handleSend = useCallback(async ({ content, isInternal, file }) => {
    try {
      await sendMessage(content, isInternal, file);
      setSelectedFile(null);
      if (file) {
        onAttachmentUploaded?.();
      }
    } catch {
      // sendMessage already shows a toast — don't clear the file so the agent can retry
    }
  }, [sendMessage, onAttachmentUploaded]);

  const handleFileSelect = useCallback((file) => {
    setSelectedFile(file);
  }, []);

  const handleFileClear = useCallback(() => {
    setSelectedFile(null);
  }, []);

  const getMessageType = (message) => {
    // Check both isInternal and isInternalNote (backend may send either)
    if (message.isInternal || message.isInternalNote) return "internal";
    if (message.type === "system") return "system";
    if (message.senderType === "CUSTOMER") return "customer";
    return "agent";
  };

  if (!caseId) {
    return (
      <ChatContainer>
        <EmptyState>
          <MessageSquare size={48} />
          <EmptyTitle>Select a case</EmptyTitle>
          <EmptyDescription>
            Choose a case from the list to view the conversation
          </EmptyDescription>
        </EmptyState>
      </ChatContainer>
    );
  }

  return (
    <ChatContainer>
      <MessagesContainer>
        {isLoadingMessages ? (
          <LoadingContainer>
            <Spinner />
          </LoadingContainer>
        ) : messages.length === 0 ? (
          <EmptyState>
            <MessageSquare size={48} />
            <EmptyTitle>No messages yet</EmptyTitle>
            <EmptyDescription>
              Start the conversation by sending a message
            </EmptyDescription>
          </EmptyState>
        ) : (
          <>
            {groupedMessages.map((group) => (
              <div key={group.date}>
                <DateDivider>
                  <DateLabel>{formatDateLabel(group.date)}</DateLabel>
                </DateDivider>
                {group.messages.map((message) => (
                  <ChatMessage
                    key={message.id}
                    content={message.content}
                    type={getMessageType(message)}
                    contentType={message.messageType || "TEXT"}
                    mediaUrl={message.mediaUrl}
                    mediaMimeType={message.mediaMimeType}
                    mediaSizeBytes={message.mediaSizeBytes}
                    attachment={message.attachment}
                    sender={message.sender}
                    timestamp={message.createdAt}
                    isInternal={message.isInternal || message.isInternalNote}
                    isRead={message.isRead}
                    metadata={message.metadata}
                  />
                ))}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </MessagesContainer>

      {caseData?.status === "RESOLVED" || caseData?.status === "CLOSED" ? null : caseData?.humanHandover ? (
        <ReplyBox
          onSend={handleSend}
          selectedFile={selectedFile}
          onFileSelect={handleFileSelect}
          onFileClear={handleFileClear}
          templates={templates}
          disabled={disabled || isSending}
          typingUsers={typingUsers}
          onTyping={sendTyping}
          placeholder="Type your message..."
        />
      ) : (
        <TakeoverBanner>
          <UserCheck size={16} />
          Click &quot;Take Over&quot; in the header to start chatting with the customer
        </TakeoverBanner>
      )}
    </ChatContainer>
  );
};

export default ChatPanel;
