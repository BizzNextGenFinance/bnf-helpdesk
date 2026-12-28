/**
 * BNF Chat Widget - Standalone Entry Point
 *
 * This file is the entry point for the CDN-hosted chat widget bundle.
 * It auto-initializes when loaded and renders the chat bubble.
 *
 * Usage:
 * <script>
 *   window.BNF_CHAT_CONFIG = {
 *     apiUrl: "https://api.bnf.com",  // Required: Backend API URL
 *     wsUrl: "https://api.bnf.com",   // Optional: WebSocket URL (defaults to apiUrl)
 *     position: "bottom-right",        // Optional: "bottom-right" | "bottom-left"
 *     zIndex: 9999,                    // Optional: z-index for the widget
 *   };
 * </script>
 * <script src="https://cdn.example.com/bnf-chat-widget.js"></script>
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ChatBubbleLauncher } from "./pages/CustomerChat";

// Widget container ID
const CONTAINER_ID = "bnf-chat-widget-root";

// Inject CSS variables to match the main app's styling
const injectStyles = () => {
  const styleId = "bnf-chat-widget-styles";
  if (document.getElementById(styleId)) return;

  const style = document.createElement("style");
  style.id = styleId;
  style.textContent = `
    #${CONTAINER_ID}, #${CONTAINER_ID} * {
      /* Primary Color - BNF Brand Teal */
      --Color-Primary: #28444e;
      --Color-Primary-Hover: #1e353d;
      --Color-Primary-Active: #162830;
      --Color-Action-Primary: #28444e;
      --Color-Action-Primary-Hover: #1e353d;

      /* Neutral Colors */
      --Color-Neutral-0: #ffffff;
      --Color-Neutral-50: #f9fafb;
      --Color-Neutral-100: #f3f4f6;
      --Color-Neutral-200: #e5e7eb;
      --Color-Neutral-400: #9ca3af;
      --Color-Neutral-500: #6b7280;
      --Color-Neutral-800: #1f2937;
      --Color-Neutral-900: #111827;

      /* Background */
      --Color-Background-Default: #ffffff;
      --Color-Background-Subtle: #f9fafb;
      --Color-Background-Root: #f9fafb;

      /* Text */
      --Color-Text-Default: #111827;
      --Color-Text-Subtle: #6b7280;
      --Color-Text-Muted: #9ca3af;

      /* Border */
      --Color-Border-Default: #e5e7eb;
      --Color-Border-Subtle: #f3f4f6;

      /* Status */
      --Color-Status-Success: #059669;
      --Color-Status-Error: #dc2626;
      --Color-Status-Error-Light: rgba(220, 38, 38, 0.1);

      /* Typography */
      --Font-Family-Primary: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      --Font-Family-Sans: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      --Font-Size-XS: 10px;
      --Font-Size-SM: 12px;
      --Font-Size-Base: 14px;
      --Font-Size-MD: 16px;
      --Font-Size-LG: 18px;

      /* Spacing */
      --Space-1: 4px;
      --Space-2: 8px;
      --Space-3: 12px;
      --Space-4: 16px;
      --Space-5: 20px;
      --Space-6: 24px;

      /* Border Radius */
      --Radius-SM: 4px;
      --Radius-MD: 6px;
      --Radius-LG: 8px;
    }

    /* Load Inter font */
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
  `;
  document.head.appendChild(style);
};

// Get configuration from global variable
const getConfig = () => {
  const config = window.BNF_CHAT_CONFIG || {};
  return {
    apiUrl: config.apiUrl || "",
    wsUrl: config.wsUrl || config.apiUrl || "",
    position: config.position || "bottom-right",
    zIndex: config.zIndex || 9999,
  };
};

// Set environment variables for the socket service
const configureEnvironment = (config) => {
  // These will be read by customerSocket.service.js
  if (config.apiUrl) {
    window.__BNF_API_URL__ = config.apiUrl;
  }
  if (config.wsUrl) {
    window.__BNF_WS_URL__ = config.wsUrl;
  }
};

// Create container element
const createContainer = (config) => {
  // Check if container already exists
  let container = document.getElementById(CONTAINER_ID);
  if (container) {
    return container;
  }

  // Create new container
  container = document.createElement("div");
  container.id = CONTAINER_ID;
  container.style.cssText = `
    position: fixed;
    ${config.position === "bottom-left" ? "left: 0;" : "right: 0;"}
    bottom: 0;
    z-index: ${config.zIndex};
    pointer-events: none;
  `;

  // Add style to allow pointer events on children
  const style = document.createElement("style");
  style.textContent = `
    #${CONTAINER_ID} > * {
      pointer-events: auto;
    }
  `;
  document.head.appendChild(style);

  document.body.appendChild(container);
  return container;
};

// Initialize the widget
const initWidget = () => {
  const config = getConfig();

  // Validate required config
  if (!config.apiUrl) {
    console.error(
      "[BNF Chat Widget] Missing required configuration. Please set window.BNF_CHAT_CONFIG.apiUrl before loading the widget."
    );
    return;
  }

  // Inject CSS variables and fonts
  injectStyles();

  // Configure environment
  configureEnvironment(config);

  // Create container and render
  const container = createContainer(config);
  const root = createRoot(container);

  root.render(
    <StrictMode>
      <ChatBubbleLauncher />
    </StrictMode>
  );

  console.log("[BNF Chat Widget] Initialized successfully");
};

// Auto-initialize when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initWidget);
} else {
  initWidget();
}

// Expose API for manual control (optional)
window.BNFChatWidget = {
  init: initWidget,
  version: __WIDGET_VERSION__,
};
