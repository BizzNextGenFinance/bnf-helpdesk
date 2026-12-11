import styled from "styled-components";
import { LogOut, AlertTriangle } from "lucide-react";
import Modal from "../Modal";
import Button from "../Button";

const ModalContent = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: var(--Space-4) 0;
`;

const IconWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: var(--Radius-Full);
  background: var(--Color-Action-Danger-Light);
  color: var(--Color-Action-Danger);
  margin-bottom: var(--Space-5);
`;

const Title = styled.h3`
  font-size: var(--Font-Size-LG);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  margin: 0 0 var(--Space-3) 0;
`;

const Description = styled.p`
  font-size: var(--Font-Size-Base);
  color: var(--Color-Text-Subtle);
  margin: 0;
  max-width: 320px;
  line-height: 1.5;
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: var(--Space-3);
  width: 100%;
  justify-content: center;
`;

export const LogoutConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
}) => {
  const handleConfirm = () => {
    onConfirm();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      closeOnOverlayClick={!isLoading}
      closeOnEscape={!isLoading}
    >
      <ModalContent>
        <IconWrapper>
          <LogOut size={28} />
        </IconWrapper>
        <Title>Sign Out</Title>
        <Description>
          Are you sure you want to sign out? You will need to sign in again to
          access your account.
        </Description>
      </ModalContent>

      <ButtonGroup>
        <Button
          variant="ghost"
          onClick={onClose}
          disabled={isLoading}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={handleConfirm}
          isLoading={isLoading}
          leftIcon={<LogOut size={18} />}
        >
          Sign Out
        </Button>
      </ButtonGroup>
    </Modal>
  );
};

export default LogoutConfirmationModal;
