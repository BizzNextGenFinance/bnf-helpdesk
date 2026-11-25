import { useState, useEffect, useCallback, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import socketService from "../../services/socket.service";
import { messageReceived, sendMessage as sendCaseMessage } from "../redux/actions/caseActions";

export const useChat = (caseId) => {
  const dispatch = useDispatch();
  const { messages, isLoadingMessages } = useSelector((state) => state.cases);
  const [typingUsers, setTypingUsers] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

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

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Stop typing after 2 seconds of inactivity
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

  // Send message via API
  const sendMessage = useCallback(
    async (content, isInternal = false) => {
      if (!caseId || !content.trim()) return;

      setIsSending(true);
      stopTyping();

      try {
        // Send via API - the MESSAGE_SEND_SUCCESS action adds it to state
        await dispatch(sendCaseMessage(caseId, content, isInternal));
      } catch (error) {
        console.error("Failed to send message:", error);
      } finally {
        setIsSending(false);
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
