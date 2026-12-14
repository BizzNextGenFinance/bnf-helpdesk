import { useState, useEffect, useCallback } from "react";
import styled from "styled-components";
import {
  CheckCircle,
  XCircle,
  Clock,
  User,
  FileText,
  RefreshCw,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { CaseService } from "../../services/case.service";
import { formatDate } from "../../common/utils/helpers";
import Modal from "../../common/components/Modal";

const Container = styled.div`
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-XL);
  box-shadow: var(--Shadow-SM);
  overflow: hidden;
  margin-top: var(--Space-5);
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Space-4);
  background: linear-gradient(
    135deg,
    var(--Color-Status-Warning-Light) 0%,
    var(--Color-Background-Secondary) 100%
  );
  border-bottom: 1px solid var(--Color-Border-Light);
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
`;

const HeaderTitle = styled.h3`
  margin: 0;
  font-size: var(--Font-Size-MD);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Primary);
  display: flex;
  align-items: center;
  gap: var(--Space-2);
`;

const Badge = styled.span`
  padding: var(--Space-0-5) var(--Space-2);
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Semibold);
  border-radius: var(--Radius-Full);
  background: var(--Color-Status-Warning);
  color: white;
`;

const RefreshButton = styled.button`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
  padding: var(--Space-1) var(--Space-2);
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
  background: var(--Color-Background-Primary);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-SM);
  cursor: pointer;

  &:hover {
    background: var(--Color-Background-Secondary);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  svg.spinning {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
`;

const Content = styled.div`
  padding: var(--Space-4);
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--Space-2);
  padding: var(--Space-6);
  color: var(--Color-Text-Muted);
  text-align: center;

  svg {
    opacity: 0.5;
  }
`;

const ApprovalsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-3);
`;

const ApprovalCard = styled.div`
  background: var(--Color-Background-Secondary);
  border: 1px solid var(--Color-Border-Light);
  border-radius: var(--Radius-MD);
  overflow: hidden;
  transition: all 0.2s ease;

  &:hover {
    border-color: var(--Color-Status-Warning);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  }
`;

const CardHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: var(--Space-3);
  cursor: pointer;
`;

const CardInfo = styled.div`
  flex: 1;
`;

const CaseNumber = styled.div`
  font-weight: var(--Font-Weight-Semibold);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Primary);
  margin-bottom: var(--Space-1);
`;

const CaseMeta = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--Space-3);
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Muted);
`;

const MetaItem = styled.span`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
`;

const ExpandButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  background: transparent;
  border: none;
  color: var(--Color-Text-Muted);
  cursor: pointer;
  border-radius: var(--Radius-SM);

  &:hover {
    background: var(--Color-Background-Tertiary);
  }
`;

const CardDetails = styled.div`
  padding: 0 var(--Space-3) var(--Space-3);
  border-top: 1px solid var(--Color-Border-Light);
`;

const ResolutionSection = styled.div`
  margin-top: var(--Space-3);
`;

const SectionLabel = styled.div`
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Muted);
  text-transform: uppercase;
  margin-bottom: var(--Space-1);
`;

const ResolutionText = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Primary);
  line-height: 1.5;
  background: var(--Color-Background-Tertiary);
  padding: var(--Space-2);
  border-radius: var(--Radius-SM);
`;

const ActionButtons = styled.div`
  display: flex;
  gap: var(--Space-2);
  margin-top: var(--Space-3);
`;

const ActionButton = styled.button`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
  padding: var(--Space-2) var(--Space-3);
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  border: none;
  border-radius: var(--Radius-SM);
  cursor: pointer;
  transition: all 0.2s ease;

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &.approve {
    background: var(--Color-Status-Success);
    color: white;

    &:hover:not(:disabled) {
      opacity: 0.9;
    }
  }

  &.reject {
    background: var(--Color-Status-Error);
    color: white;

    &:hover:not(:disabled) {
      opacity: 0.9;
    }
  }

  &.view {
    background: var(--Color-Background-Primary);
    color: var(--Color-Text-Primary);
    border: 1px solid var(--Color-Border-Default);

    &:hover:not(:disabled) {
      background: var(--Color-Background-Secondary);
    }
  }
`;

const ModalContent = styled.div`
  padding: var(--Space-4);
`;

const ModalField = styled.div`
  margin-bottom: var(--Space-4);
`;

const ModalLabel = styled.label`
  display: block;
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Primary);
  margin-bottom: var(--Space-1);
`;

const ModalTextarea = styled.textarea`
  width: 100%;
  min-height: 100px;
  padding: var(--Space-2);
  font-size: var(--Font-Size-SM);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-SM);
  resize: vertical;

  &:focus {
    outline: none;
    border-color: var(--Color-Brand-Primary);
  }
`;

const ModalButtons = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: var(--Space-2);
  margin-top: var(--Space-4);
`;

const ApprovalItem = ({ caseData, onApprove, onReject, onViewCase }) => {
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleApprove = async () => {
    setLoading(true);
    await onApprove(caseData.id);
    setLoading(false);
  };

  const handleReject = () => {
    onReject(caseData);
  };

  return (
    <ApprovalCard>
      <CardHeader onClick={() => setExpanded(!expanded)}>
        <CardInfo>
          <CaseNumber>{caseData.caseNumber}</CaseNumber>
          <CaseMeta>
            <MetaItem>
              <User size={12} />
              {caseData.customerName}
            </MetaItem>
            <MetaItem>
              <FileText size={12} />
              {caseData.category?.name || "General"}
            </MetaItem>
            <MetaItem>
              <Clock size={12} />
              Submitted {formatDate(caseData.resolutionSubmittedAt, "relative")}
            </MetaItem>
            {caseData.resolutionSubmittedBy && (
              <MetaItem>
                By: {caseData.resolutionSubmittedBy.firstName} {caseData.resolutionSubmittedBy.lastName}
              </MetaItem>
            )}
          </CaseMeta>
        </CardInfo>
        <ExpandButton>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </ExpandButton>
      </CardHeader>

      {expanded && (
        <CardDetails>
          <ResolutionSection>
            <SectionLabel>Resolution Summary</SectionLabel>
            <ResolutionText>
              {caseData.resolutionSummary || "No resolution summary provided."}
            </ResolutionText>
          </ResolutionSection>

          {caseData.resolutionAction && (
            <ResolutionSection>
              <SectionLabel>Resolution Action</SectionLabel>
              <ResolutionText>{caseData.resolutionAction}</ResolutionText>
            </ResolutionSection>
          )}

          <ActionButtons>
            <ActionButton
              className="view"
              onClick={() => onViewCase(caseData.id)}
            >
              View Case
            </ActionButton>
            <ActionButton
              className="reject"
              onClick={handleReject}
              disabled={loading}
            >
              <XCircle size={14} />
              Reject
            </ActionButton>
            <ActionButton
              className="approve"
              onClick={handleApprove}
              disabled={loading}
            >
              <CheckCircle size={14} />
              {loading ? "Approving..." : "Approve"}
            </ActionButton>
          </ActionButtons>
        </CardDetails>
      )}
    </ApprovalCard>
  );
};

export const PendingApprovals = ({ onCaseClick }) => {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [rejectModal, setRejectModal] = useState({ open: false, caseData: null });
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejecting, setRejecting] = useState(false);

  const loadPendingApprovals = useCallback(async () => {
    try {
      const response = await CaseService.getPendingApprovals();
      setCases(response.data?.data || []);
    } catch (err) {
      console.error("Failed to load pending approvals:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPendingApprovals();
  }, [loadPendingApprovals]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadPendingApprovals();
  };

  const handleApprove = async (caseId) => {
    try {
      await CaseService.approveResolution(caseId);
      setCases((prev) => prev.filter((c) => c.id !== caseId));
    } catch (err) {
      console.error("Failed to approve resolution:", err);
      alert("Failed to approve resolution. Please try again.");
    }
  };

  const handleRejectClick = (caseData) => {
    setRejectModal({ open: true, caseData });
    setRejectionReason("");
  };

  const handleRejectConfirm = async () => {
    if (!rejectionReason.trim()) {
      alert("Please provide a rejection reason.");
      return;
    }

    setRejecting(true);
    try {
      await CaseService.rejectResolution(rejectModal.caseData.id, rejectionReason);
      setCases((prev) => prev.filter((c) => c.id !== rejectModal.caseData.id));
      setRejectModal({ open: false, caseData: null });
    } catch (err) {
      console.error("Failed to reject resolution:", err);
      alert("Failed to reject resolution. Please try again.");
    } finally {
      setRejecting(false);
    }
  };

  if (loading) {
    return (
      <Container>
        <Header>
          <HeaderLeft>
            <HeaderTitle>
              <Clock size={18} />
              Pending Resolution Approvals
            </HeaderTitle>
          </HeaderLeft>
        </Header>
        <Content>
          <EmptyState>Loading...</EmptyState>
        </Content>
      </Container>
    );
  }

  return (
    <>
      <Container>
        <Header>
          <HeaderLeft>
            <HeaderTitle>
              <Clock size={18} />
              Pending Resolution Approvals
              {cases.length > 0 && <Badge>{cases.length}</Badge>}
            </HeaderTitle>
          </HeaderLeft>
          <RefreshButton onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw size={14} className={refreshing ? "spinning" : ""} />
            Refresh
          </RefreshButton>
        </Header>

        <Content>
          {cases.length === 0 ? (
            <EmptyState>
              <CheckCircle size={32} />
              <div>No pending approvals</div>
              <span style={{ fontSize: "var(--Font-Size-XS)" }}>
                All resolutions have been reviewed
              </span>
            </EmptyState>
          ) : (
            <ApprovalsList>
              {cases.map((caseData) => (
                <ApprovalItem
                  key={caseData.id}
                  caseData={caseData}
                  onApprove={handleApprove}
                  onReject={handleRejectClick}
                  onViewCase={onCaseClick}
                />
              ))}
            </ApprovalsList>
          )}
        </Content>
      </Container>

      <Modal
        isOpen={rejectModal.open}
        onClose={() => setRejectModal({ open: false, caseData: null })}
        title="Reject Resolution"
      >
        <ModalContent>
          <p style={{ marginBottom: "var(--Space-4)", color: "var(--Color-Text-Secondary)" }}>
            You are rejecting the resolution for case{" "}
            <strong>{rejectModal.caseData?.caseNumber}</strong>. The case will be
            returned to the agent for further work.
          </p>

          <ModalField>
            <ModalLabel>Rejection Reason (required)</ModalLabel>
            <ModalTextarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Please provide a reason for rejection..."
            />
          </ModalField>

          <ModalButtons>
            <ActionButton
              className="view"
              onClick={() => setRejectModal({ open: false, caseData: null })}
            >
              Cancel
            </ActionButton>
            <ActionButton
              className="reject"
              onClick={handleRejectConfirm}
              disabled={rejecting || !rejectionReason.trim()}
            >
              {rejecting ? "Rejecting..." : "Reject Resolution"}
            </ActionButton>
          </ModalButtons>
        </ModalContent>
      </Modal>
    </>
  );
};

export default PendingApprovals;
