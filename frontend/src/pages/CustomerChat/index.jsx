import { useState } from "react";
import styled from "styled-components";
import { MessageCircle, X } from "lucide-react";
import CustomerChatWidget from "./CustomerChatWidget";

// Floating action button
const FloatingButton = styled.button`
  position: fixed;
  bottom: 24px;
  right: 24px;
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: var(--Color-Primary-Default, #2563eb);
  color: white;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.4);
  transition: transform 0.2s, box-shadow 0.2s;
  z-index: 999;

  &:hover {
    transform: scale(1.05);
    box-shadow: 0 6px 16px rgba(37, 99, 235, 0.5);
  }

  &:active {
    transform: scale(0.95);
  }
`;

// Widget wrapper (positioned fixed at bottom right)
const WidgetWrapper = styled.div`
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 1000;
  width: 380px;
  height: 580px;
  animation: slideUp 0.3s ease-out;

  @keyframes slideUp {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (max-width: 480px) {
    width: 100%;
    height: 100%;
    bottom: 0;
    right: 0;
    border-radius: 0;
  }
`;

// Full page container for standalone page
const PageContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: var(--Color-Background-Subtle, #f1f5f9);
  padding: var(--Space-4, 16px);
`;

/**
 * CustomerChatPage
 *
 * Standalone page for customer chat.
 * Can be used for testing or as a dedicated chat page.
 */
export const CustomerChatPage = () => {
  return (
    <PageContainer>
      <CustomerChatWidget />
    </PageContainer>
  );
};

/**
 * CustomerChatLauncher
 *
 * Floating chat button that opens the chat widget.
 * This component can be embedded on any page.
 */
export const CustomerChatLauncher = () => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleChat = () => {
    setIsOpen((prev) => !prev);
  };

  return (
    <>
      {isOpen ? (
        <WidgetWrapper>
          <CustomerChatWidget onClose={toggleChat} />
        </WidgetWrapper>
      ) : (
        <FloatingButton onClick={toggleChat} aria-label="Open chat">
          <MessageCircle size={28} />
        </FloatingButton>
      )}
    </>
  );
};

export { CustomerChatWidget };
export default CustomerChatPage;
