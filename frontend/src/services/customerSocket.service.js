import { io } from "socket.io-client";

const WS_URL = import.meta.env?.VITE_WS_URL || import.meta.env?.VITE_API_BASE_URL || "";

/**
 * CustomerSocketService
 *
 * Socket service for customer-facing chat widget.
 * Connects to /webchat namespace for AI-powered conversations.
 */
class CustomerSocketService {
  socket = null;
  sessionId = null;
  conversationId = null;
  listeners = new Map();
  pendingEmits = [];
  isAuthenticated = false;

  /**
   * Connect to WebChat namespace
   */
  connect() {
    if (this.socket) {
      return this.socket;
    }

    this.socket = io(`${WS_URL}/webchat`, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      timeout: 20000,
    });

    this.socket.on("connect", () => {
      console.log("[CustomerSocket] Connected to /webchat, id:", this.socket?.id);
      // Flush pending events
      const queued = this.pendingEmits.splice(0);
      queued.forEach(({ event, data, callback }) => {
        this.socket?.emit(event, data, callback);
      });
    });

    this.socket.on("disconnect", (reason) => {
      console.log("[CustomerSocket] Disconnected:", reason);
    });

    this.socket.on("connect_error", (error) => {
      console.warn("[CustomerSocket] Connection error:", error.message);
    });

    // Listen for connection confirmation
    this.socket.on("widget:connected", (data) => {
      console.log("[CustomerSocket] Session confirmed:", data);
      this.sessionId = data.sessionId;
      this.conversationId = data.conversationId;
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.sessionId = null;
      this.conversationId = null;
      this.isAuthenticated = false;
      this.listeners.clear();
    }
  }

  isConnected() {
    return this.socket?.connected || false;
  }

  /**
   * Initialize chat session
   * Mobile and name are optional for anonymous sessions
   */
  initSession(customerMobile = "", customerName = "Guest", existingSessionId = null) {
    return new Promise((resolve, reject) => {
      const payload = {
        customerMobile: customerMobile || "",
        customerName: customerName || "Guest",
        sessionId: existingSessionId,
      };

      const handleResponse = (response) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          this.sessionId = response.sessionId;
          this.conversationId = response.conversationId;
          this.isAuthenticated = response.isAuthenticated || false;
          resolve(response);
        }
      };

      if (this.socket?.connected) {
        this.socket.emit("widget:init", payload, handleResponse);
      } else {
        this.pendingEmits.push({
          event: "widget:init",
          data: payload,
          callback: handleResponse,
        });
      }
    });
  }

  /**
   * Send a message to the AI/agent
   */
  sendMessage(content, messageType = "TEXT") {
    return new Promise((resolve, reject) => {
      if (!this.sessionId) {
        reject(new Error("Session not initialized"));
        return;
      }

      const handleResponse = (response) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      };

      if (this.socket?.connected) {
        this.socket.emit("widget:message", { content, messageType }, handleResponse);
      } else {
        reject(new Error("Not connected"));
      }
    });
  }

  /**
   * Send typing indicator
   */
  sendTyping(isTyping = true) {
    if (this.socket?.connected) {
      this.socket.emit("widget:typing", { isTyping });
    }
  }

  /**
   * Mark message as read
   */
  markRead(messageId) {
    if (this.socket?.connected) {
      this.socket.emit("widget:read", { messageId });
    }
  }

  /**
   * Get conversation history
   */
  getHistory(beforeId = null, limit = 50) {
    return new Promise((resolve, reject) => {
      const handleResponse = (response) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      };

      if (this.socket?.connected) {
        this.socket.emit("widget:history", { beforeId, limit }, handleResponse);
      } else {
        reject(new Error("Not connected"));
      }
    });
  }

  // Event listeners
  on(event, callback) {
    if (!this.socket) return () => {};

    this.socket.on(event, callback);

    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);

    return () => {
      this.socket?.off(event, callback);
      this.listeners.get(event)?.delete(callback);
    };
  }

  /**
   * Listen for new messages from AI/agent
   */
  onMessage(callback) {
    return this.on("widget:message", callback);
  }

  /**
   * Listen for typing indicators
   */
  onTyping(callback) {
    return this.on("widget:typing", callback);
  }

  /**
   * Listen for read receipts
   */
  onRead(callback) {
    return this.on("widget:read", callback);
  }

  /**
   * Listen for session updates (auth state changes, case creation)
   */
  onSessionUpdate(callback) {
    return this.on("widget:session:update", callback);
  }

  /**
   * Listen for handover to agent
   */
  onHandover(callback) {
    return this.on("widget:handover", callback);
  }

  getSessionId() {
    return this.sessionId;
  }

  getConversationId() {
    return this.conversationId;
  }
}

export const customerSocketService = new CustomerSocketService();
export default customerSocketService;
