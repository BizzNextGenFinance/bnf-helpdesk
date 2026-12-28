/**
 * CustomerChat Module
 *
 * Embeddable chat widget for customer-facing AI support.
 *
 * Components:
 * - ChatWidget: The chat interface (auto-connects, anonymous session)
 * - ChatBubbleLauncher: Floating bubble that opens/closes the widget
 *
 * Usage:
 *
 * 1. Full-page standalone (for testing):
 *    import { ChatWidget } from "./pages/CustomerChat";
 *    <ChatWidget />
 *
 * 2. Embeddable bubble launcher (for integration):
 *    import { ChatBubbleLauncher } from "./pages/CustomerChat";
 *    <ChatBubbleLauncher />
 */

export { ChatWidget } from "./ChatWidget";
export { ChatBubbleLauncher } from "./ChatBubbleLauncher";

// Default export is the bubble launcher (most common use case)
export { ChatBubbleLauncher as default } from "./ChatBubbleLauncher";
