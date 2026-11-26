import { io } from "socket.io-client";

const WS_URL = import.meta.env?.VITE_WS_URL || import.meta.env?.VITE_API_BASE_URL || "";

class SocketService {
  socket = null;
  currentToken = null;
  listeners = new Map();
  pendingEmits = [];

  connect(token = null) {
    // If socket exists but we're connecting with a different token (e.g., customer token),
    // disconnect and reconnect with the new token
    if (this.socket && token && this.currentToken !== token) {
      this.disconnect();
    }

    // Return existing socket if it already exists (connected, connecting, or reconnecting).
    // Prevents React Strict Mode from creating duplicate sockets on the double-effect run.
    if (this.socket) {
      return this.socket;
    }

    const opts = {
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    };

    if (token) {
      opts.auth = { token };
    }

    this.socket = io(WS_URL, opts);
    this.currentToken = token;

    this.socket.on("connect", () => {
      // Flush any events that were queued before the connection was established
      const queued = this.pendingEmits.splice(0);
      queued.forEach(({ event, data }) => this.socket?.emit(event, data));
    });

    this.socket.on("disconnect", () => {
      this.pendingEmits = [];
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.currentToken = null;
      this.listeners.clear();
    }
  }

  isConnected() {
    return this.socket?.connected || false;
  }

  // Generic event subscription
  on(event, callback) {
    if (!this.socket) return () => {};

    this.socket.on(event, callback);

    // Track listener for cleanup
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);

    // Return unsubscribe function
    return () => {
      this.socket?.off(event, callback);
      this.listeners.get(event)?.delete(callback);
    };
  }

  // Generic emit - only works when connected
  emit(event, data) {
    if (!this.socket?.connected) return;
    this.socket.emit(event, data);
  }

  // Safe emit: if connected emit immediately, otherwise queue until connected
  safeEmit(event, data) {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    } else {
      // Queue the event — flushed in the "connect" handler above
      this.pendingEmits.push({ event, data });
    }
  }

  // Case events
  onCaseCreated(callback) {
    return this.on("case:created", callback);
  }

  onCaseUpdated(callback) {
    return this.on("case:updated", callback);
  }

  onCaseAssigned(callback) {
    return this.on("case:assigned", callback);
  }

  onCaseEscalated(callback) {
    return this.on("case:escalated", callback);
  }

  onCaseResolved(callback) {
    return this.on("case:resolved", callback);
  }

  // Chat room management
  joinCaseRoom(caseId) {
    this.safeEmit("chat:join", { caseId });
  }

  leaveCaseRoom(caseId) {
    this.emit("chat:leave", { caseId });
  }

  // Chat events
  sendMessage(caseId, content, isInternal = false) {
    this.emit("chat:message", { caseId, content, isInternal });
  }

  onNewMessage(callback) {
    return this.on("chat:message", callback);
  }

  onMessageSent(callback) {
    return this.on("chat:message:sent", callback);
  }

  // Typing indicators
  sendTyping(caseId, isTyping = true) {
    this.emit("chat:typing", { caseId, isTyping });
  }

  onTyping(callback) {
    return this.on("chat:typing", callback);
  }

  // Presence
  updateStatus(status) {
    this.emit("presence:status", { status });
  }

  onPresenceUpdate(callback) {
    return this.on("presence:update", callback);
  }

  // Queue events
  joinQueue(queueId) {
    this.emit("queue:join", { queueId });
  }

  leaveQueue(queueId) {
    this.emit("queue:leave", { queueId });
  }

  onQueueUpdate(callback) {
    return this.on("queue:update", callback);
  }

  // Notifications
  onNotification(callback) {
    return this.on("notification", callback);
  }

  // SLA events
  onSLAWarning(callback) {
    return this.on("sla:warning", callback);
  }

  onSLABreach(callback) {
    return this.on("sla:breach", callback);
  }
}

export const socketService = new SocketService();
export default socketService;
