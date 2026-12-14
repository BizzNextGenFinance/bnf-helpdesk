import { useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { X } from "lucide-react";
import { IconButton, ModalTitle } from "../global-styled-components";

const sizeMap = {
  sm: "400px",
  md: "500px",
  lg: "700px",
  xl: "900px",
};

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  background: var(--Color-Overlay);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: var(--Space-4);
  opacity: ${({ isOpen }) => (isOpen ? 1 : 0)};
  visibility: ${({ isOpen }) => (isOpen ? "visible" : "hidden")};
  transition: opacity 0.2s ease, visibility 0.2s ease;
`;

const ModalContainer = styled.div`
  background: var(--Color-Background-Default);
  border-radius: var(--Radius-XL);
  box-shadow: var(--Shadow-XL);
  width: 100%;
  max-width: ${({ size }) => sizeMap[size] || sizeMap.md};
  max-height: calc(100vh - var(--Space-8));
  display: flex;
  flex-direction: column;
  transform: ${({ isOpen }) => (isOpen ? "scale(1)" : "scale(0.95)")};
  transition: transform 0.2s ease;
`;

const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Space-4) var(--Space-5);
  border-bottom: 1px solid var(--Color-Border-Default);
`;

const ModalBody = styled.div`
  padding: var(--Space-5);
  overflow-y: auto;
  flex: 1;

  /* Hide scrollbar but keep functionality */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE/Edge */

  &::-webkit-scrollbar {
    display: none; /* Chrome, Safari, Opera */
  }
`;

const ModalFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--Space-3);
  padding: var(--Space-4) var(--Space-5);
  border-top: 1px solid var(--Color-Border-Default);
`;

export const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = "md",
  closeOnOverlayClick = true,
  closeOnEscape = true,
}) => {
  const handleEscape = useCallback(
    (e) => {
      if (e.key === "Escape" && closeOnEscape) {
        onClose();
      }
    },
    [onClose, closeOnEscape]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, handleEscape]);

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget && closeOnOverlayClick) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <Overlay isOpen={isOpen} onClick={handleOverlayClick}>
      <ModalContainer size={size} isOpen={isOpen}>
        {title && (
          <ModalHeader>
            <ModalTitle>{title}</ModalTitle>
            <IconButton onClick={onClose} size="sm">
              <X size={18} />
            </IconButton>
          </ModalHeader>
        )}
        <ModalBody>{children}</ModalBody>
        {footer && <ModalFooter>{footer}</ModalFooter>}
      </ModalContainer>
    </Overlay>,
    document.body
  );
};

export default Modal;
