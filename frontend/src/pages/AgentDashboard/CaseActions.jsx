import { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import styled from "styled-components";
import {
  CheckCircle,
  ArrowUpRight,
  UserPlus,
  RotateCcw,
  XCircle,
  MoreVertical,
  UserCheck,
  LogOut,
  Search,
  FileText,
  DollarSign,
  Users,
  Hash,
  Sparkles,
  Loader2,
  Check,
  RefreshCw,
  Ban,
} from "lucide-react";
import Button from "../../common/components/Button";
import Modal from "../../common/components/Modal";
import Select from "../../common/components/Select";
import { Input } from "../../common/components/Input";
import { Textarea, Label, FormField } from "../../common/components/global-styled-components";
import CaseService from "../../services/case.service";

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

const MenuButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: var(--Color-Background-Default);
  border: none;
  border-radius: var(--Radius-MD);
  cursor: pointer;
  color: var(--Color-Text-Subtle);
  transition: background 0.15s ease, color 0.15s ease;

  &:hover:not(:disabled) {
    background: var(--Color-Background-Hover);
    color: var(--Color-Text-Default);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const ModalContent = styled.div`
  display: flex;
  flex-direction: column;
`;

const ResolveSection = styled.div`
  background: var(--Color-Background-Primary);
  border: 1px solid var(--Color-Border-Primary);
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 20px;

  &:last-child {
    margin-bottom: 0;
  }
`;

const ResolveSectionHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  background: var(--Color-Background-Secondary);
  border-bottom: 1px solid var(--Color-Border-Primary);
  font-weight: 600;
  font-size: 14px;
  color: var(--Color-Text-Primary);

  svg {
    width: 18px;
    height: 18px;
    color: var(--Color-Primary);
    flex-shrink: 0;
  }
`;

const ResolveSectionBody = styled.div`
  padding: 20px 16px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  background: var(--Color-Background-Primary);
`;

const ResolveFormRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const ResolveFormLabel = styled.label`
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: var(--Color-Text-Secondary);
  margin-bottom: 8px;
`;

const RequiredStar = styled.span`
  color: var(--Color-Danger);
  margin-left: 2px;
`;

// AI Suggestions Styles
const AISuggestionsSection = styled.div`
  background: linear-gradient(135deg, #f0f7ff 0%, #e8f4ff 100%);
  border: 1px solid #bcd4f5;
  border-radius: 8px;
  margin-bottom: 20px;
  overflow: hidden;
`;

const AISuggestionsHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 16px;
  background: linear-gradient(135deg, #e3effa 0%, #d0e3f5 100%);
  border-bottom: 1px solid #bcd4f5;

  .header-left {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .title {
    font-weight: 600;
    font-size: 14px;
    color: #1a56db;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .confidence {
    font-size: 12px;
    color: #4b5563;
    background: white;
    padding: 2px 8px;
    border-radius: 12px;
    border: 1px solid #d1d5db;
  }

  svg {
    width: 18px;
    height: 18px;
    color: #1a56db;
  }
`;

const AISuggestionsBody = styled.div`
  padding: 16px;
`;

const SuggestionItem = styled.div`
  margin-bottom: 12px;

  &:last-child {
    margin-bottom: 0;
  }

  .label {
    font-size: 11px;
    font-weight: 600;
    color: #6b7280;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 4px;
  }

  .value {
    font-size: 13px;
    color: #1f2937;
    line-height: 1.5;
    background: white;
    padding: 8px 12px;
    border-radius: 6px;
    border: 1px solid #e5e7eb;
  }
`;

const SuggestionActions = styled.div`
  display: flex;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #d1dbe8;
`;

const ApplyButton = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 500;
  color: white;
  background: #1a56db;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;

  &:hover {
    background: #1e40af;
  }

  svg {
    width: 14px;
    height: 14px;
  }
`;

const RefreshButton = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  font-size: 13px;
  font-weight: 500;
  color: #4b5563;
  background: white;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    background: #f3f4f6;
    border-color: #9ca3af;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  svg {
    width: 14px;
    height: 14px;
  }
`;

const LoadingState = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 24px;
  color: #1a56db;
  font-size: 14px;

  svg {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
`;

const SimilarCaseRef = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #6b7280;
  background: #f3f4f6;
  padding: 4px 8px;
  border-radius: 4px;
  margin-top: 8px;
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
  onWithdraw,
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
    // Investigation fields for resolve
    rootCause: "",
    actionTaken: "",
    relatedAmount: "",
    internalTeam: "",
    transactionIds: "",
    evidenceLinks: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const dropdownRef = useRef(null);

  const user = useSelector((state) => state.auth.user);
  const userRole = user?.role?.toUpperCase();

  // Fetch AI suggestions when resolve modal opens
  useEffect(() => {
    if (modalType === "resolve" && caseData?.id) {
      fetchAISuggestions();
    }
  }, [modalType, caseData?.id]);

  const fetchAISuggestions = async () => {
    if (!caseData?.id) return;

    setSuggestionsLoading(true);
    setAiSuggestions(null);

    try {
      const response = await CaseService.getResolutionSuggestions(caseData.id);
      if (response?.data) {
        setAiSuggestions(response.data);
      }
    } catch (error) {
      console.error("Failed to fetch AI suggestions:", error);
    } finally {
      setSuggestionsLoading(false);
    }
  };

  const applyAISuggestions = () => {
    if (!aiSuggestions?.suggestions) return;

    const { suggestions } = aiSuggestions;
    setFormData((prev) => ({
      ...prev,
      rootCause: suggestions.suggestedRootCause || prev.rootCause,
      actionTaken: suggestions.suggestedAction || prev.actionTaken,
      resolution: suggestions.suggestedResolution || prev.resolution,
    }));
  };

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

  const resetFormData = () => ({
    assigneeId: "",
    escalateTo: "",
    reason: "",
    resolution: "",
    rootCause: "",
    actionTaken: "",
    relatedAmount: "",
    internalTeam: "",
    transactionIds: "",
    evidenceLinks: "",
  });

  const openModal = (type) => {
    setModalType(type);
    setShowDropdown(false);
    setFormData(resetFormData());
  };

  const closeModal = () => {
    setModalType(null);
    setFormData(resetFormData());
    setAiSuggestions(null);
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
        case "resolve": {
          // Save investigation notes before resolving
          const investigationPromises = [];

          // Root Cause (required)
          if (formData.rootCause.trim()) {
            investigationPromises.push(
              CaseService.addInvestigationNote(caseData.id, {
                findingType: "ROOT_CAUSE",
                title: "Root Cause Analysis",
                content: formData.rootCause,
                relatedAmount: formData.relatedAmount ? parseFloat(formData.relatedAmount) : undefined,
                internalTeam: formData.internalTeam || undefined,
                relatedTransactionIds: formData.transactionIds
                  ? formData.transactionIds.split(",").map(s => s.trim()).filter(Boolean)
                  : undefined,
                evidenceLinks: formData.evidenceLinks
                  ? formData.evidenceLinks.split(",").map(s => s.trim()).filter(Boolean)
                  : undefined,
              })
            );
          }

          // Action Taken
          if (formData.actionTaken.trim()) {
            investigationPromises.push(
              CaseService.addInvestigationNote(caseData.id, {
                findingType: "ACTION_TAKEN",
                title: "Action Taken",
                content: formData.actionTaken,
                relatedAmount: formData.relatedAmount ? parseFloat(formData.relatedAmount) : undefined,
              })
            );
          }

          // Wait for all investigation notes to be saved
          await Promise.all(investigationPromises);

          // Now resolve the case
          await onResolve?.(caseData.id, formData.resolution);
          break;
        }
        case "close":
          await onClose?.(caseData.id, formData.reason);
          break;
        case "reopen":
          await onReopen?.(caseData.id, formData.reason);
          break;
        case "withdraw":
          await onWithdraw?.(caseData.id, formData.reason);
          break;
      }
      closeModal();
    } finally {
      setIsSubmitting(false);
    }
  };

  const safeAgents = Array.isArray(agents) ? agents : [];
  const agentOptions = safeAgents.map((agent) => ({
    value: agent.id,
    label: agent.name || `${agent.firstName || ""} ${agent.lastName || ""}`.trim() || "Unknown",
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
          title: "Escalate to GRO",
          submitLabel: "Escalate",
          content: (
            <FormField>
              <Label>Reason for escalation</Label>
              <Textarea
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                placeholder="Explain why this case needs escalation to GRO..."
                minHeight="120px"
              />
            </FormField>
          ),
          isValid: !!formData.reason.trim(),
        };
      case "resolve":
        return {
          title: "Resolve Case - Investigation Details",
          submitLabel: "Resolve Case",
          size: "lg",
          content: (
            <ModalContent>
              {/* AI Suggestions Section */}
              <AISuggestionsSection>
                <AISuggestionsHeader>
                  <div className="header-left">
                    <div className="title">
                      <Sparkles />
                      AI Resolution Assistant
                    </div>
                    {aiSuggestions?.suggestions?.rootCauseConfidence > 0 && (
                      <span className="confidence">
                        {Math.round(aiSuggestions.suggestions.rootCauseConfidence * 100)}% confidence
                      </span>
                    )}
                  </div>
                </AISuggestionsHeader>
                <AISuggestionsBody>
                  {suggestionsLoading ? (
                    <LoadingState>
                      <Loader2 />
                      Analyzing case and finding similar resolutions...
                    </LoadingState>
                  ) : aiSuggestions?.suggestions ? (
                    <>
                      <SuggestionItem>
                        <div className="label">Suggested Root Cause</div>
                        <div className="value">{aiSuggestions.suggestions.suggestedRootCause}</div>
                      </SuggestionItem>
                      <SuggestionItem>
                        <div className="label">Suggested Action</div>
                        <div className="value">{aiSuggestions.suggestions.suggestedAction}</div>
                      </SuggestionItem>
                      <SuggestionItem>
                        <div className="label">Suggested Resolution</div>
                        <div className="value">{aiSuggestions.suggestions.suggestedResolution}</div>
                      </SuggestionItem>
                      {aiSuggestions.suggestions.similarCaseReference && (
                        <SimilarCaseRef>
                          Based on: {aiSuggestions.suggestions.similarCaseReference}
                        </SimilarCaseRef>
                      )}
                      <SuggestionActions>
                        <ApplyButton onClick={applyAISuggestions}>
                          <Check />
                          Apply Suggestions
                        </ApplyButton>
                        <RefreshButton onClick={fetchAISuggestions} disabled={suggestionsLoading}>
                          <RefreshCw />
                          Refresh
                        </RefreshButton>
                      </SuggestionActions>
                    </>
                  ) : (
                    <LoadingState style={{ color: "#6b7280" }}>
                      No suggestions available. Fill in details manually.
                    </LoadingState>
                  )}
                </AISuggestionsBody>
              </AISuggestionsSection>

              {/* Root Cause Section */}
              <ResolveSection>
                <ResolveSectionHeader>
                  <Search />
                  Root Cause Analysis
                </ResolveSectionHeader>
                <ResolveSectionBody>
                  <div>
                    <ResolveFormLabel>
                      What caused this issue?<RequiredStar>*</RequiredStar>
                    </ResolveFormLabel>
                    <Textarea
                      value={formData.rootCause}
                      onChange={(e) => setFormData({ ...formData, rootCause: e.target.value })}
                      placeholder="e.g., NACH returned on 5th, re-presented on 7th, both debited due to bank reconciliation delay"
                      minHeight="80px"
                    />
                  </div>
                  <ResolveFormRow>
                    <div>
                      <ResolveFormLabel>Internal Team Involved</ResolveFormLabel>
                      <Input
                        value={formData.internalTeam}
                        onChange={(e) => setFormData({ ...formData, internalTeam: e.target.value })}
                        placeholder="e.g., Operations, Finance"
                      />
                    </div>
                    <div>
                      <ResolveFormLabel>Related Amount</ResolveFormLabel>
                      <Input
                        type="number"
                        value={formData.relatedAmount}
                        onChange={(e) => setFormData({ ...formData, relatedAmount: e.target.value })}
                        placeholder="e.g., 15000"
                      />
                    </div>
                  </ResolveFormRow>
                </ResolveSectionBody>
              </ResolveSection>

              {/* Evidence Section */}
              <ResolveSection>
                <ResolveSectionHeader>
                  <FileText />
                  Evidence & References
                </ResolveSectionHeader>
                <ResolveSectionBody>
                  <ResolveFormRow>
                    <div>
                      <ResolveFormLabel>Transaction IDs (comma-separated)</ResolveFormLabel>
                      <Input
                        value={formData.transactionIds}
                        onChange={(e) => setFormData({ ...formData, transactionIds: e.target.value })}
                        placeholder="e.g., TXN123, TXN456"
                      />
                    </div>
                    <div>
                      <ResolveFormLabel>Evidence Links (comma-separated)</ResolveFormLabel>
                      <Input
                        value={formData.evidenceLinks}
                        onChange={(e) => setFormData({ ...formData, evidenceLinks: e.target.value })}
                        placeholder="e.g., Screenshot URL, Document link"
                      />
                    </div>
                  </ResolveFormRow>
                </ResolveSectionBody>
              </ResolveSection>

              {/* Action & Resolution Section */}
              <ResolveSection>
                <ResolveSectionHeader>
                  <CheckCircle />
                  Action & Resolution
                </ResolveSectionHeader>
                <ResolveSectionBody>
                  <div>
                    <ResolveFormLabel>
                      What action was taken?<RequiredStar>*</RequiredStar>
                    </ResolveFormLabel>
                    <Textarea
                      value={formData.actionTaken}
                      onChange={(e) => setFormData({ ...formData, actionTaken: e.target.value })}
                      placeholder="e.g., Refund initiated for TXN456, amount Rs. 15,000 will reflect in 3-5 days"
                      minHeight="60px"
                    />
                  </div>
                  <div>
                    <ResolveFormLabel>
                      Resolution Summary (for customer)<RequiredStar>*</RequiredStar>
                    </ResolveFormLabel>
                    <Textarea
                      value={formData.resolution}
                      onChange={(e) => setFormData({ ...formData, resolution: e.target.value })}
                      placeholder="Brief summary of the resolution that will be shared with customer..."
                      minHeight="60px"
                    />
                  </div>
                </ResolveSectionBody>
              </ResolveSection>
            </ModalContent>
          ),
          isValid: !!formData.rootCause.trim() && !!formData.actionTaken.trim() && !!formData.resolution.trim(),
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
      case "withdraw":
        return {
          title: "Withdraw Case",
          submitLabel: "Withdraw",
          content: (
            <FormField>
              <Label>Withdrawal reason</Label>
              <Textarea
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                placeholder="Why is this complaint being withdrawn? (e.g., Customer requested withdrawal, duplicate case, etc.)"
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
          <MenuButton
            onClick={() => setShowDropdown(!showDropdown)}
            disabled={disabled}
            title="More actions"
          >
            <MoreVertical size={18} />
          </MenuButton>

          {showDropdown && (
            <DropdownMenu>
              {!isClosed && (
                <>
                  {/* Assign: Show for GRO, Supervisor, Admin (not for Agent) */}
                  {userRole !== "AGENT" && (
                    <DropdownItem onClick={() => openModal("assign")}>
                      <UserPlus size={16} />
                      Assign
                    </DropdownItem>
                  )}
                  {/* Escalate: Show for Agent, Supervisor, Admin (not for GRO - they're the top) */}
                  {userRole !== "GRO" && (
                    <DropdownItem onClick={() => openModal("escalate")}>
                      <ArrowUpRight size={16} />
                      Escalate
                    </DropdownItem>
                  )}
                  {!isResolved && (
                    <DropdownItem onClick={() => openModal("resolve")}>
                      <CheckCircle size={16} />
                      Resolve
                    </DropdownItem>
                  )}
                  {isResolved && (
                    <DropdownItem onClick={() => openModal("close")}>
                      <XCircle size={16} />
                      Close
                    </DropdownItem>
                  )}
                  {!isResolved && (
                    <DropdownItem onClick={() => openModal("withdraw")}>
                      <Ban size={16} />
                      Withdraw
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
          size={modalConfig.size || "md"}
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
