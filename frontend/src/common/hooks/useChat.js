import { useState, useEffect, useCallback, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import socketService from "../../services/socket.service";
import { messageReceived, sendMessage as sendCaseMessage, fetchMessages } from "../redux/actions/caseActions";

export const useChat = (caseId) => {
  const dispatch = useDispatch();
  const casesState = useSelector((state) => state.cases) || {};
  const messages = Array.isArray(casesState.messages) ? casesState.messages : [];
  const isLoadingMessages = casesState.isLoadingMessages || false;
  const [typingUsers, setTypingUsers] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  // Auto-fetch messages when caseId changes — prevents stale messages flashing on case switch
  useEffect(() => {
    if (caseId) {
      dispatch(fetchMessages(caseId));
    }
  }, [caseId, dispatch]);

  // Join/leave case room
  useEffect(() => {
    if (!caseId) return;

    socketService.joinCaseRoom(caseId);

    // Listen for new messages
    const unsubMessage = socketService.onNewMessage((data) => {
      if (data.caseId === caseId) {
        dispatch(messageReceived(data));
      }
    });

    // Listen for typing indicators
    const unsubTyping = socketService.onTyping((data) => {
      if (data.caseId === caseId) {
        setTypingUsers((prev) => {
          if (data.isTyping) {
            if (!prev.includes(data.userName)) {
              return [...prev, data.userName];
            }
          } else {
            return prev.filter((name) => name !== data.userName);
          }
          return prev;
        });
      }
    });

    return () => {
      socketService.leaveCaseRoom(caseId);
      unsubMessage();
      unsubTyping();
      setTypingUsers([]);
    };
  }, [caseId, dispatch]);

  // Send typing indicator
  const sendTyping = useCallback(() => {
    if (!caseId || isTypingRef.current) return;

    isTypingRef.current = true;
    socketService.sendTyping(caseId, true);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socketService.sendTyping(caseId, false);
      isTypingRef.current = false;
    }, 2000);
  }, [caseId]);

  // Stop typing indicator
  const stopTyping = useCallback(() => {
    if (!caseId) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    if (isTypingRef.current) {
      socketService.sendTyping(caseId, false);
      isTypingRef.current = false;
    }
  }, [caseId]);

  // Send message via API — re-throws so callers can react to failures
  const sendMessage = useCallback(
    async (content, isInternal = false, file = null) => {
      if (!caseId || !content.trim()) return;

      setIsSending(true);
      stopTyping();

      try {
        await dispatch(sendCaseMessage(caseId, content, isInternal, file));
      } catch (error) {
        console.error("Failed to send message:", error);
        throw error;
      } finally {
        if (isMountedRef.current) setIsSending(false);
      }
    },
    [caseId, dispatch, stopTyping]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  return {
    messages,
    typingUsers,
    isSending,
    isLoadingMessages,
    sendMessage,
    sendTyping,
    stopTyping,
  };
};

export default useChat;
