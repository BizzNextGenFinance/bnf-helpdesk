import { useState, useEffect, useRef } from "react";
import styled from "styled-components";
import {
  CheckCircle,
  ArrowUpRight,
  UserPlus,
  RotateCcw,
  XCircle,
  MoreHorizontal,
  UserCheck,
  LogOut,
} from "lucide-react";
import Button from "../../common/components/Button";
import Modal from "../../common/components/Modal";
import Select from "../../common/components/Select";
import { Textarea, Label, FormField } from "../../common/components/global-styled-components";

const ActionsContainer = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
`;

const DropdownContainer = styled.div`
  position: relative;
`;

const DropdownMenu = styled.div`
  position: absolute;
  top: calc(100% + var(--Space-1));
  right: 0;
  min-width: 180px;
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-LG);
  box-shadow: var(--Shadow-LG);
  z-index: 10;
  overflow: hidden;
`;

const DropdownItem = styled.button`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  width: 100%;
  padding: var(--Space-3);
  font-size: var(--Font-Size-SM);
  color: ${({ $variant }) =>
    $variant === "danger" ? "var(--Color-Action-Danger)" : "var(--Color-Text-Default)"};
  background: transparent;
  border: none;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease;

  &:hover {
    background: ${({ $variant }) =>
      $variant === "danger"
        ? "var(--Color-Action-Danger-Light)"
        : "var(--Color-Background-Hover)"};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const ModalContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-4);
`;

export const CaseActions = ({
  caseData,
  agents = [],
  groUsers = [],
  onAssign,
  onEscalate,
  onResolve,
  onClose,
  onReopen,
  onTakeover,
  onLeaveHandover,
  disabled = false,
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [modalType, setModalType] = useState(null);
  const [formData, setFormData] = useState({
    assigneeId: "",
    escalateTo: "",
    reason: "",
    resolution: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };

    if (showDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showDropdown]);

  const status = caseData?.status;
  const isClosed = status === "CLOSED";
  const isResolved = status === "RESOLVED";

  const openModal = (type) => {
    setModalType(type);
    setShowDropdown(false);
    setFormData({ assigneeId: "", escalateTo: "", reason: "", resolution: "" });
  };

  const closeModal = () => {
    setModalType(null);
    setFormData({ assigneeId: "", escalateTo: "", reason: "", resolution: "" });
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      switch (modalType) {
        case "assign":
          await onAssign?.(caseData.id, formData.assigneeId);
          break;
        case "escalate":
          await onEscalate?.(caseData.id, formData.reason, formData.escalateTo);
          break;
        case "resolve":
          await onResolve?.(caseData.id, formData.resolution);
          break;
        case "close":
          await onClose?.(caseData.id, formData.reason);
          break;
        case "reopen":
          await onReopen?.(caseData.id, formData.reason);
          break;
      }
      closeModal();
    } finally {
      setIsSubmitting(false);
    }
  };

  const agentOptions = agents.map((agent) => ({
    value: agent.id,
    label: agent.name,
  }));

  const groOptions = groUsers.map((u) => ({
    value: u.id,
    label: u.name,
  }));

  const getModalConfig = () => {
    switch (modalType) {
      case "assign":
        return {
          title: "Assign Case",
          submitLabel: "Assign",
          content: (
            <FormField>
              <Label>Assign to</Label>
              <Select
                options={agentOptions}
                value={formData.assigneeId}
                onChange={(e) => setFormData({ ...formData, assigneeId: e.target.value })}
                placeholder="Select an agent"
              />
            </FormField>
          ),
          isValid: !!formData.assigneeId,
        };
      case "escalate":
        return {
          title: "Escalate Case",
          submitLabel: "Escalate",
          content: (
            <ModalContent>
              <FormField>
                <Label>Escalate to</Label>
                <Select
                  options={groOptions}
                  value={formData.escalateTo}
                  onChange={(e) => setFormData({ ...formData, escalateTo: e.target.value })}
                  placeholder="Select GRO"
                />
              </FormField>
              <FormField>
                <Label>Reason for escalation</Label>
                <Textarea
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Explain why this case needs escalation..."
                  minHeight="100px"
                />
              </FormField>
            </ModalContent>
          ),
          isValid: !!formData.escalateTo && !!formData.reason.trim(),
        };
      case "resolve":
        return {
          title: "Resolve Case",
          submitLabel: "Resolve",
          content: (
            <FormField>
              <Label>Resolution summary</Label>
              <Textarea
                value={formData.resolution}
                onChange={(e) => setFormData({ ...formData, resolution: e.target.value })}
                placeholder="Describe how the issue was resolved..."
                minHeight="120px"
              />
            </FormField>
          ),
          isValid: !!formData.resolution.trim(),
        };
      case "close":
        return {
          title: "Close Case",
          submitLabel: "Close",
          content: (
            <FormField>
              <Label>Closing remarks (optional)</Label>
              <Textarea
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                placeholder="Any additional notes..."
                minHeight="80px"
              />
            </FormField>
          ),
          isValid: true,
        };
      case "reopen":
        return {
          title: "Reopen Case",
          submitLabel: "Reopen",
          content: (
            <FormField>
              <Label>Reason for reopening</Label>
              <Textarea
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                placeholder="Why does this case need to be reopened?"
                minHeight="100px"
              />
            </FormField>
          ),
          isValid: !!formData.reason.trim(),
        };
      default:
        return null;
    }
  };

  const modalConfig = getModalConfig();

  return (
    <>
      <ActionsContainer>
        {!isClosed && !isResolved && (
          caseData?.humanHandover ? (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<LogOut size={16} />}
              onClick={() => onLeaveHandover?.(caseData.id)}
              disabled={disabled}
              title="Leave the conversation"
            >
              Leave Case
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<UserCheck size={16} />}
              onClick={() => onTakeover?.(caseData.id)}
              disabled={disabled}
              title="Take over this conversation from AI"
            >
              Take Over
            </Button>
          )
        )}

        {!isClosed && !isResolved && (
          <Button
            variant="primary"
            size="sm"
            leftIcon={<CheckCircle size={16} />}
            onClick={() => openModal("resolve")}
            disabled={disabled}
          >
            Resolve
          </Button>
        )}

        {(isClosed || isResolved) && (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RotateCcw size={16} />}
            onClick={() => openModal("reopen")}
            disabled={disabled}
          >
            Reopen
          </Button>
        )}

        <DropdownContainer ref={dropdownRef}>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowDropdown(!showDropdown)}
            disabled={disabled}
          >
            <MoreHorizontal size={16} />
          </Button>

          {showDropdown && (
            <DropdownMenu>
              {!isClosed && (
                <>
                  <DropdownItem onClick={() => openModal("assign")}>
                    <UserPlus size={16} />
                    Assign
                  </DropdownItem>
                  <DropdownItem onClick={() => openModal("escalate")}>
                    <ArrowUpRight size={16} />
                    Escalate
                  </DropdownItem>
                  {isResolved && (
                    <DropdownItem onClick={() => openModal("close")}>
                      <XCircle size={16} />
                      Close
                    </DropdownItem>
                  )}
                </>
              )}
            </DropdownMenu>
          )}
        </DropdownContainer>
      </ActionsContainer>

      {modalConfig && (
        <Modal
          isOpen={!!modalType}
          onClose={closeModal}
          title={modalConfig.title}
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleSubmit}
                disabled={!modalConfig.isValid || isSubmitting}
              >
                {isSubmitting ? "Processing..." : modalConfig.submitLabel}
              </Button>
            </>
          }
        >
          {modalConfig.content}
        </Modal>
      )}
    </>
  );
};

export default CaseActions;
