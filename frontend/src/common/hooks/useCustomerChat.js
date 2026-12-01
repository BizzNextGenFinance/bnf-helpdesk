import { useState, useEffect, useCallback, useRef } from "react";
import customerSocketService from "../../services/customerSocket.service";

const SESSION_STORAGE_KEY = "bnf_chat_session";

/**
 * useCustomerChat Hook
 *
 * Manages customer chat state and socket connection for the chat widget.
 */
export const useCustomerChat = () => {
  const [messages, setMessages] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSessionReady, setIsSessionReady] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [sessionInfo, setSessionInfo] = useState(null);
  const [error, setError] = useState(null);

  const hasLoadedHistory = useRef(false);

  // Connect to socket on mount
  useEffect(() => {
    setIsConnecting(true);
    customerSocketService.connect();

    const checkConnection = setInterval(() => {
      if (customerSocketService.isConnected()) {
        setIsConnected(true);
        setIsConnecting(false);
        clearInterval(checkConnection);
      }
    }, 100);

    // Listen for incoming messages
    const unsubMessage = customerSocketService.onMessage((message) => {
      setMessages((prev) => [...prev, message]);
      setIsTyping(false);
    });

    // Listen for typing indicators
    const unsubTyping = customerSocketService.onTyping(({ isTyping: typing }) => {
      setIsTyping(typing);
    });

    // Listen for session updates
    const unsubSession = customerSocketService.onSessionUpdate((data) => {
      setSessionInfo((prev) => ({ ...prev, ...data }));
    });

    return () => {
      clearInterval(checkConnection);
      unsubMessage();
      unsubTyping();
      unsubSession();
      customerSocketService.disconnect();
    };
  }, []);

  /**
   * Initialize or resume chat session
   */
  const initSession = useCallback(async (customerMobile, customerName) => {
    try {
      setError(null);

      // Check for existing session
      const savedSession = sessionStorage.getItem(SESSION_STORAGE_KEY);
      let existingSessionId = null;

      if (savedSession) {
        try {
          const parsed = JSON.parse(savedSession);
          existingSessionId = parsed.sessionId;
        } catch {
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        }
      }

      const response = await customerSocketService.initSession(
        customerMobile,
        customerName,
        existingSessionId
      );

      // Save session to storage
      sessionStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({
          sessionId: response.sessionId,
          conversationId: response.conversationId,
        })
      );

      setSessionInfo({
        sessionId: response.sessionId,
        conversationId: response.conversationId,
        isAuthenticated: response.isAuthenticated || false,
        customerName,
        customerMobile,
      });

      setIsSessionReady(true);

      // Load history if not already loaded
      if (!hasLoadedHistory.current) {
        await loadHistory();
        hasLoadedHistory.current = true;
      }

      return response;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  /**
   * Send a message
   */
  const sendMessage = useCallback(async (content) => {
    if (!content.trim() || isSending) return;

    setIsSending(true);
    setError(null);

    // Optimistically add message to UI
    const tempMessage = {
      id: `temp_${Date.now()}`,
      content,
      senderType: "CUSTOMER",
      senderName: "You",
      timestamp: new Date().toISOString(),
      isTemp: true,
    };

    setMessages((prev) => [...prev, tempMessage]);

    try {
      const response = await customerSocketService.sendMessage(content);

      // Update temp message with real ID
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === tempMessage.id
            ? { ...msg, id: response.messageId, isTemp: false }
            : msg
        )
      );

      return response;
    } catch (err) {
      // Remove temp message on error
      setMessages((prev) => prev.filter((msg) => msg.id !== tempMessage.id));
      setError(err.message);
      throw err;
    } finally {
      setIsSending(false);
    }
  }, [isSending]);

  /**
   * Load conversation history
   */
  const loadHistory = useCallback(async (beforeId = null) => {
    setIsLoadingHistory(true);
    try {
      const response = await customerSocketService.getHistory(beforeId);

      if (beforeId) {
        // Prepend older messages
        setMessages((prev) => [...response.messages, ...prev]);
      } else {
        // Replace all messages
        setMessages(response.messages || []);
      }

      return response;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  /**
   * Send typing indicator
   */
  const sendTyping = useCallback((typing = true) => {
    customerSocketService.sendTyping(typing);
  }, []);

  /**
   * Clear session and start fresh
   */
  const clearSession = useCallback(() => {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setMessages([]);
    setSessionInfo(null);
    setIsSessionReady(false);
    hasLoadedHistory.current = false;
    customerSocketService.disconnect();
    customerSocketService.connect();
  }, []);

  return {
    // State
    messages,
    isConnected,
    isConnecting,
    isSessionReady,
    isSending,
    isLoadingHistory,
    isTyping,
    sessionInfo,
    error,
    // Actions
    initSession,
    sendMessage,
    loadHistory,
    sendTyping,
    clearSession,
  };
};

export default useCustomerChat;
