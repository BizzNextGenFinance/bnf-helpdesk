import { useState, useEffect, useCallback } from "react";
import styled from "styled-components";
import {
  Search,
  FileText,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  Plus,
  ChevronDown,
  ChevronUp,
  Trash2,
  Edit2,
  DollarSign,
  Users,
  Link,
  Hash,
} from "lucide-react";
import CaseService from "../../services/case.service";
import { formatDate, formatCurrency } from "../../common/utils/helpers";
import Avatar from "../../common/components/Avatar";
import { Button } from "../../common/components/Button";
import { Input } from "../../common/components/Input";
import {
  EmptyState,
  EmptyTitle,
  EmptyDescription,
  LoadingContainer,
  Spinner,
  TabContentWrapper,
} from "./styles";

const FINDING_TYPES = [
  { value: "ROOT_CAUSE", label: "Root Cause", icon: Search, color: "var(--Color-Primary)" },
  { value: "EVIDENCE", label: "Evidence", icon: FileText, color: "var(--Color-Warning)" },
  { value: "ACTION_TAKEN", label: "Action Taken", icon: CheckCircle, color: "var(--Color-Success)" },
  { value: "INTERNAL_COORDINATION", label: "Internal Team", icon: Users, color: "var(--Color-Text-Muted)" },
  { value: "CUSTOMER_COMMUNICATION", label: "Customer Update", icon: FileText, color: "var(--Color-Primary)" },
  { value: "APPROVAL", label: "Approval", icon: CheckCircle, color: "var(--Color-Success)" },
  { value: "FOLLOW_UP", label: "Follow-up", icon: Clock, color: "var(--Color-Warning)" },
  { value: "GENERAL", label: "General Note", icon: FileText, color: "var(--Color-Text-Muted)" },
];

const Container = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Spacing-md);
  border-bottom: 1px solid var(--Color-Border-Primary);
  flex-shrink: 0;
`;

const SummaryBar = styled.div`
  display: flex;
  gap: var(--Spacing-sm);
  flex-wrap: wrap;
`;

const SummaryChip = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Spacing-xs);
  padding: var(--Spacing-xs) var(--Spacing-sm);
  background: ${(props) => (props.$active ? "var(--Color-Primary-Light)" : "var(--Color-Background-Secondary)")};
  border-radius: var(--Radius-md);
  font-size: var(--Font-Size-xs);
  color: ${(props) => (props.$active ? "var(--Color-Primary)" : "var(--Color-Text-Secondary)")};

  svg {
    width: 12px;
    height: 12px;
  }
`;

const NotesContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: var(--Spacing-md);
`;

const NoteCard = styled.div`
  background: var(--Color-Background-Primary);
  border: 1px solid var(--Color-Border-Primary);
  border-radius: var(--Radius-md);
  margin-bottom: var(--Spacing-md);
  overflow: hidden;

  ${(props) => props.$pending && `
    border-left: 3px solid var(--Color-Warning);
  `}
`;

const NoteHeader = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Spacing-sm);
  padding: var(--Spacing-sm) var(--Spacing-md);
  background: var(--Color-Background-Secondary);
  cursor: pointer;

  &:hover {
    background: var(--Color-Background-Tertiary);
  }
`;

const TypeBadge = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Spacing-xs);
  padding: var(--Spacing-xs) var(--Spacing-sm);
  background: ${(props) => props.$color}15;
  color: ${(props) => props.$color};
  border-radius: var(--Radius-sm);
  font-size: var(--Font-Size-xs);
  font-weight: var(--Font-Weight-Medium);

  svg {
    width: 12px;
    height: 12px;
  }
`;

const NoteTitle = styled.div`
  flex: 1;
  font-weight: var(--Font-Weight-Medium);
  font-size: var(--Font-Size-sm);
  color: var(--Color-Text-Primary);
`;

const NoteMeta = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Spacing-sm);
  font-size: var(--Font-Size-xs);
  color: var(--Color-Text-Muted);
`;

const ApprovalBadge = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Spacing-xs);
  padding: 2px var(--Spacing-xs);
  border-radius: var(--Radius-xs);
  font-size: var(--Font-Size-xs);
  font-weight: var(--Font-Weight-Medium);

  ${(props) => {
    switch (props.$status) {
      case "PENDING":
        return `background: var(--Color-Warning-Light); color: var(--Color-Warning);`;
      case "APPROVED":
        return `background: var(--Color-Success-Light); color: var(--Color-Success);`;
      case "REJECTED":
        return `background: var(--Color-Danger-Light); color: var(--Color-Danger);`;
      default:
        return "";
    }
  }}
`;

const NoteBody = styled.div`
  padding: var(--Spacing-md);
  display: ${(props) => (props.$expanded ? "block" : "none")};
`;

const NoteContent = styled.div`
  font-size: var(--Font-Size-sm);
  color: var(--Color-Text-Primary);
  line-height: 1.6;
  white-space: pre-wrap;
  margin-bottom: var(--Spacing-md);
`;

const MetaGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--Spacing-sm);
  margin-top: var(--Spacing-sm);
`;

const MetaItem = styled.div`
  display: flex;
  align-items: flex-start;
  gap: var(--Spacing-xs);
  padding: var(--Spacing-sm);
  background: var(--Color-Background-Secondary);
  border-radius: var(--Radius-sm);
  font-size: var(--Font-Size-xs);

  svg {
    width: 14px;
    height: 14px;
    color: var(--Color-Text-Muted);
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

const MetaLabel = styled.span`
  color: var(--Color-Text-Muted);
`;

const MetaValue = styled.span`
  color: var(--Color-Text-Primary);
  font-weight: var(--Font-Weight-Medium);
`;

const TagList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--Spacing-xs);
`;

const Tag = styled.span`
  padding: 2px var(--Spacing-xs);
  background: var(--Color-Primary-Light);
  color: var(--Color-Primary);
  border-radius: var(--Radius-xs);
  font-size: var(--Font-Size-xs);
  font-family: var(--Font-Family-Mono);
`;

const NoteActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: var(--Spacing-sm);
  padding-top: var(--Spacing-md);
  border-top: 1px solid var(--Color-Border-Primary);
  margin-top: var(--Spacing-md);
`;

const ActionButton = styled.button`
  display: flex;
  align-items: center;
  gap: var(--Spacing-xs);
  padding: var(--Spacing-xs) var(--Spacing-sm);
  border: none;
  background: transparent;
  color: var(--Color-Text-Secondary);
  font-size: var(--Font-Size-xs);
  cursor: pointer;
  border-radius: var(--Radius-sm);

  &:hover {
    background: var(--Color-Background-Secondary);
    color: var(--Color-Text-Primary);
  }

  &.danger:hover {
    background: var(--Color-Danger-Light);
    color: var(--Color-Danger);
  }

  &.success:hover {
    background: var(--Color-Success-Light);
    color: var(--Color-Success);
  }
`;

// Add Note Form
const FormOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
`;

const FormCard = styled.div`
  background: var(--Color-Background-Primary);
  border-radius: var(--Radius-lg);
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
  margin: var(--Spacing-md);
`;

const FormHeader = styled.div`
  padding: var(--Spacing-md) var(--Spacing-lg);
  border-bottom: 1px solid var(--Color-Border-Primary);
  font-weight: var(--Font-Weight-Semibold);
  font-size: var(--Font-Size-lg);
`;

const FormBody = styled.div`
  padding: var(--Spacing-lg);
  display: flex;
  flex-direction: column;
  gap: var(--Spacing-md);
`;

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Spacing-xs);
`;

const FormLabel = styled.label`
  font-size: var(--Font-Size-sm);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Secondary);
`;

const FormSelect = styled.select`
  padding: var(--Spacing-sm) var(--Spacing-md);
  border: 1px solid var(--Color-Border-Primary);
  border-radius: var(--Radius-md);
  font-size: var(--Font-Size-sm);
  background: var(--Color-Background-Primary);
  color: var(--Color-Text-Primary);

  &:focus {
    outline: none;
    border-color: var(--Color-Primary);
  }
`;

const FormTextarea = styled.textarea`
  padding: var(--Spacing-sm) var(--Spacing-md);
  border: 1px solid var(--Color-Border-Primary);
  border-radius: var(--Radius-md);
  font-size: var(--Font-Size-sm);
  min-height: 120px;
  resize: vertical;
  font-family: inherit;
  background: var(--Color-Background-Primary);
  color: var(--Color-Text-Primary);

  &:focus {
    outline: none;
    border-color: var(--Color-Primary);
  }
`;

const FormFooter = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: var(--Spacing-sm);
  padding: var(--Spacing-md) var(--Spacing-lg);
  border-top: 1px solid var(--Color-Border-Primary);
`;

const InvestigationNote = ({ note, onApprove, onDelete, canApprove }) => {
  const [expanded, setExpanded] = useState(false);
  const typeConfig = FINDING_TYPES.find((t) => t.value === note.findingType) || FINDING_TYPES[7];
  const TypeIcon = typeConfig.icon;

  return (
    <NoteCard $pending={note.approvalStatus === "PENDING"}>
      <NoteHeader onClick={() => setExpanded(!expanded)}>
        <TypeBadge $color={typeConfig.color}>
          <TypeIcon />
          {typeConfig.label}
        </TypeBadge>
        <NoteTitle>{note.title}</NoteTitle>
        <NoteMeta>
          {note.approvalStatus && (
            <ApprovalBadge $status={note.approvalStatus}>
              {note.approvalStatus === "PENDING" && <Clock size={10} />}
              {note.approvalStatus === "APPROVED" && <CheckCircle size={10} />}
              {note.approvalStatus === "REJECTED" && <XCircle size={10} />}
              {note.approvalStatus}
            </ApprovalBadge>
          )}
          <span>{formatDate(note.createdAt, "relative")}</span>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </NoteMeta>
      </NoteHeader>

      <NoteBody $expanded={expanded}>
        <NoteContent>{note.content}</NoteContent>

        <MetaGrid>
          {note.relatedAmount && (
            <MetaItem>
              <DollarSign />
              <div>
                <MetaLabel>Amount: </MetaLabel>
                <MetaValue>{formatCurrency(note.relatedAmount)}</MetaValue>
              </div>
            </MetaItem>
          )}

          {note.internalTeam && (
            <MetaItem>
              <Users />
              <div>
                <MetaLabel>Team: </MetaLabel>
                <MetaValue>{note.internalTeam}</MetaValue>
              </div>
            </MetaItem>
          )}

          {note.createdByUser && (
            <MetaItem>
              <Avatar name={`${note.createdByUser.firstName} ${note.createdByUser.lastName}`} size="xs" />
              <div>
                <MetaLabel>By: </MetaLabel>
                <MetaValue>{note.createdByUser.firstName} {note.createdByUser.lastName}</MetaValue>
              </div>
            </MetaItem>
          )}

          {note.approvedByUser && (
            <MetaItem>
              <CheckCircle />
              <div>
                <MetaLabel>Approved by: </MetaLabel>
                <MetaValue>{note.approvedByUser.firstName} {note.approvedByUser.lastName}</MetaValue>
              </div>
            </MetaItem>
          )}
        </MetaGrid>

        {note.relatedTransactionIds?.length > 0 && (
          <MetaItem style={{ marginTop: "var(--Spacing-sm)" }}>
            <Hash />
            <div>
              <MetaLabel>Transaction IDs: </MetaLabel>
              <TagList>
                {note.relatedTransactionIds.map((txn, i) => (
                  <Tag key={i}>{txn}</Tag>
                ))}
              </TagList>
            </div>
          </MetaItem>
        )}

        {note.evidenceLinks?.length > 0 && (
          <MetaItem style={{ marginTop: "var(--Spacing-sm)" }}>
            <Link />
            <div>
              <MetaLabel>Evidence: </MetaLabel>
              <TagList>
                {note.evidenceLinks.map((link, i) => (
                  <Tag key={i}>{link}</Tag>
                ))}
              </TagList>
            </div>
          </MetaItem>
        )}

        <NoteActions>
          {canApprove && note.approvalStatus === "PENDING" && (
            <>
              <ActionButton className="success" onClick={() => onApprove(note.id, "APPROVED")}>
                <CheckCircle size={14} />
                Approve
              </ActionButton>
              <ActionButton className="danger" onClick={() => onApprove(note.id, "REJECTED")}>
                <XCircle size={14} />
                Reject
              </ActionButton>
            </>
          )}
          <ActionButton className="danger" onClick={() => onDelete(note.id)}>
            <Trash2 size={14} />
            Delete
          </ActionButton>
        </NoteActions>
      </NoteBody>
    </NoteCard>
  );
};

const AddNoteForm = ({ caseId, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    findingType: "GENERAL",
    title: "",
    content: "",
    relatedAmount: "",
    internalTeam: "",
    relatedTransactionIds: "",
    evidenceLinks: "",
    requiresApproval: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const payload = {
        findingType: formData.findingType,
        title: formData.title || undefined,
        content: formData.content,
        relatedAmount: formData.relatedAmount ? parseFloat(formData.relatedAmount) : undefined,
        internalTeam: formData.internalTeam || undefined,
        relatedTransactionIds: formData.relatedTransactionIds
          ? formData.relatedTransactionIds.split(",").map((s) => s.trim()).filter(Boolean)
          : undefined,
        evidenceLinks: formData.evidenceLinks
          ? formData.evidenceLinks.split(",").map((s) => s.trim()).filter(Boolean)
          : undefined,
        requiresApproval: formData.requiresApproval,
      };

      await CaseService.addInvestigationNote(caseId, payload);
      onSuccess();
      onClose();
    } catch (error) {
      console.error("Failed to add investigation note:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FormOverlay onClick={onClose}>
      <FormCard onClick={(e) => e.stopPropagation()}>
        <FormHeader>Add Investigation Note</FormHeader>
        <form onSubmit={handleSubmit}>
          <FormBody>
            <FormGroup>
              <FormLabel>Finding Type *</FormLabel>
              <FormSelect
                value={formData.findingType}
                onChange={(e) => setFormData({ ...formData, findingType: e.target.value })}
              >
                {FINDING_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </FormSelect>
            </FormGroup>

            <FormGroup>
              <FormLabel>Title (optional)</FormLabel>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Brief title for this finding"
              />
            </FormGroup>

            <FormGroup>
              <FormLabel>Content *</FormLabel>
              <FormTextarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Detailed description of the finding..."
                required
              />
            </FormGroup>

            <FormGroup>
              <FormLabel>Related Amount (optional)</FormLabel>
              <Input
                type="number"
                step="0.01"
                value={formData.relatedAmount}
                onChange={(e) => setFormData({ ...formData, relatedAmount: e.target.value })}
                placeholder="e.g., 15000"
              />
            </FormGroup>

            <FormGroup>
              <FormLabel>Internal Team (optional)</FormLabel>
              <Input
                value={formData.internalTeam}
                onChange={(e) => setFormData({ ...formData, internalTeam: e.target.value })}
                placeholder="e.g., Operations, Finance"
              />
            </FormGroup>

            <FormGroup>
              <FormLabel>Transaction IDs (comma-separated)</FormLabel>
              <Input
                value={formData.relatedTransactionIds}
                onChange={(e) => setFormData({ ...formData, relatedTransactionIds: e.target.value })}
                placeholder="e.g., TXN123, TXN456"
              />
            </FormGroup>

            <FormGroup>
              <FormLabel>Evidence Links (comma-separated)</FormLabel>
              <Input
                value={formData.evidenceLinks}
                onChange={(e) => setFormData({ ...formData, evidenceLinks: e.target.value })}
                placeholder="e.g., Screenshot URL, Document link"
              />
            </FormGroup>

            <FormGroup>
              <label style={{ display: "flex", alignItems: "center", gap: "var(--Spacing-xs)", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={formData.requiresApproval}
                  onChange={(e) => setFormData({ ...formData, requiresApproval: e.target.checked })}
                />
                <span style={{ fontSize: "var(--Font-Size-sm)" }}>Requires supervisor approval</span>
              </label>
            </FormGroup>
          </FormBody>

          <FormFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !formData.content}>
              {isSubmitting ? "Adding..." : "Add Note"}
            </Button>
          </FormFooter>
        </form>
      </FormCard>
    </FormOverlay>
  );
};

export const InvestigationNotesTab = ({ caseId, userRole }) => {
  const [notes, setNotes] = useState([]);
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  const canApprove = userRole === "ADMIN" || userRole === "GRO";

  const loadNotes = useCallback(async () => {
    if (!caseId) return;
    setIsLoading(true);
    try {
      const [notesRes, summaryRes] = await Promise.all([
        CaseService.getInvestigationNotes(caseId),
        CaseService.getInvestigationNoteSummary(caseId),
      ]);
      setNotes(notesRes.data?.data || []);
      setSummary(summaryRes.data?.data || null);
    } catch (error) {
      console.error("Failed to load investigation notes:", error);
    } finally {
      setIsLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  const handleApprove = async (noteId, status) => {
    try {
      await CaseService.approveInvestigationNote(caseId, noteId, status);
      loadNotes();
    } catch (error) {
      console.error("Failed to approve note:", error);
    }
  };

  const handleDelete = async (noteId) => {
    if (!window.confirm("Are you sure you want to delete this note?")) return;
    try {
      await CaseService.deleteInvestigationNote(caseId, noteId);
      loadNotes();
    } catch (error) {
      console.error("Failed to delete note:", error);
    }
  };

  if (isLoading) {
    return (
      <LoadingContainer>
        <Spinner />
      </LoadingContainer>
    );
  }

  return (
    <Container>
      <Header>
        <SummaryBar>
          {summary && (
            <>
              <SummaryChip $active={summary.hasRootCause}>
                <Search />
                Root Cause {summary.hasRootCause ? "Found" : "Pending"}
              </SummaryChip>
              <SummaryChip $active={summary.hasEvidence}>
                <FileText />
                Evidence {summary.byType?.EVIDENCE || 0}
              </SummaryChip>
              {summary.pendingApprovals > 0 && (
                <SummaryChip>
                  <Clock />
                  {summary.pendingApprovals} Pending Approval
                </SummaryChip>
              )}
            </>
          )}
        </SummaryBar>
        <Button size="sm" onClick={() => setShowAddForm(true)}>
          <Plus size={14} />
          Add Note
        </Button>
      </Header>

      <NotesContainer>
        {notes.length === 0 ? (
          <EmptyState>
            <Search size={48} />
            <EmptyTitle>No investigation notes</EmptyTitle>
            <EmptyDescription>
              Add notes to document root cause, evidence, and actions taken
            </EmptyDescription>
          </EmptyState>
        ) : (
          notes.map((note) => (
            <InvestigationNote
              key={note.id}
              note={note}
              onApprove={handleApprove}
              onDelete={handleDelete}
              canApprove={canApprove}
            />
          ))
        )}
      </NotesContainer>

      {showAddForm && (
        <AddNoteForm
          caseId={caseId}
          onClose={() => setShowAddForm(false)}
          onSuccess={loadNotes}
        />
      )}
    </Container>
  );
};

export default InvestigationNotesTab;
