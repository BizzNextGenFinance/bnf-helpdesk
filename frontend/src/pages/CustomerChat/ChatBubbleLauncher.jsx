import { useState, useEffect } from "react";
import styled, { keyframes } from "styled-components";
import { X } from "lucide-react";
import ChatWidget from "./ChatWidget";
import bnfLogo from "../../assets/bnf-logo.jpg";

// Animations
const slideUp = keyframes`
  from {
    opacity: 0;
    transform: translateY(20px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`;

const slideDown = keyframes`
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(20px) scale(0.95);
  }
`;

const pulse = keyframes`
  0%, 100% {
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  }
  50% {
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.25);
  }
`;

// Floating action button (bubble)
const FloatingBubble = styled.button`
  position: fixed;
  bottom: 24px;
  right: 24px;
  width: 60px;
  height: 60px;
  border-radius: 12px;
  background: #ffffff;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  transition: transform 0.2s, box-shadow 0.2s;
  z-index: 9998;
  animation: ${pulse} 2s ease-in-out infinite;
  overflow: hidden;
  padding: 8px;

  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  &:hover {
    transform: scale(1.08);
    box-shadow: 0 6px 24px rgba(0, 0, 0, 0.2);
    animation: none;
  }

  &:active {
    transform: scale(0.95);
  }

  @media (max-width: 480px) {
    bottom: 16px;
    right: 16px;
    width: 56px;
    height: 56px;
  }
`;

// Widget wrapper (positioned fixed at bottom right)
const WidgetWrapper = styled.div`
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 9999;
  width: 360px;
  height: 650px;
  animation: ${({ $isClosing }) => ($isClosing ? slideDown : slideUp)} 0.25s ease-out forwards;

  @media (max-width: 480px) {
    width: 100%;
    height: 100%;
    bottom: 0;
    right: 0;
    border-radius: 0;
  }
`;

// Backdrop for mobile (optional, can be used)
const Backdrop = styled.div`
  display: none;

  @media (max-width: 480px) {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.3);
    z-index: 9998;
  }
`;

/**
 * ChatBubbleLauncher
 *
 * Floating chat bubble that opens/closes the chat widget.
 * This component can be embedded on any page.
 */
export const ChatBubbleLauncher = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const handleOpen = () => {
    setIsOpen(true);
    setIsClosing(false);
  };

  const handleClose = () => {
    setIsClosing(true);
    // Wait for animation to complete before hiding
    setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
    }, 250);
  };

  // Handle escape key to close
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape" && isOpen && !isClosing) {
        handleClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, isClosing]);

  return (
    <>
      {isOpen ? (
        <>
          <Backdrop onClick={handleClose} />
          <WidgetWrapper $isClosing={isClosing}>
            <ChatWidget onClose={handleClose} />
          </WidgetWrapper>
        </>
      ) : (
        <FloatingBubble onClick={handleOpen} aria-label="Open chat">
          <img src={bnfLogo} alt="BNF Finance" />
        </FloatingBubble>
      )}
    </>
  );
};

export default ChatBubbleLauncher;
