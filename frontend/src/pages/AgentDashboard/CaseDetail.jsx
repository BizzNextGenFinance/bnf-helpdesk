import { useState, useEffect, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import { ArrowLeft, MessageSquare, FileText, Paperclip, PanelRightClose, PanelRightOpen, AlertCircle, Download, AlertTriangle, Lock } from "lucide-react";
import { useCases } from "../../common/hooks/useCases";
import CaseService from "../../services/case.service";
import { IconButton } from "../../common/components/global-styled-components";
import Avatar from "../../common/components/Avatar";
import StatusBadge from "../../common/components/StatusBadge";
import ChatPanel from "./ChatPanel";
import CaseActions from "./CaseActions";
import {
  CaseDetailPanel,
  DetailHeader,
  DetailHeaderInfo,
  CaseNumber,
  CustomerName,
  DetailHeaderActions,
  TabsContainer,
  Tab,
  EmptyState,
  EmptyTitle,
  EmptyDescription,
  ErrorState,
  RetryButton,
  LoadingContainer,
  Spinner,
  TabContentWrapper,
  TabContentContainer,
  NoteCard,
  NoteLabel,
  NoteHeader,
  NoteAuthor,
  NoteTimestamp,
  NoteContent,
  AttachmentItem,
  AttachmentInfo,
  AttachmentName,
  AttachmentMeta,
  HiddenBackButton,
  HeaderStatusBadge,
  EscalationBanner,
  EscalationLabel,
  EscalationReason,
} from "./styles";
import { formatDate, formatFileSize } from "../../common/utils/helpers";

const TABS = [
  { key: "chat", label: "Chat", icon: MessageSquare },
  { key: "notes", label: "Notes", icon: FileText },
  { key: "attachments", label: "Files", icon: Paperclip },
];

const NotesTab = ({ messages = [] }) => {
  // Filter internal notes from messages
  const internalNotes = messages.filter((m) => m.isInternal || m.isInternalNote);

  if (internalNotes.length === 0) {
    return (
      <EmptyState>
        <FileText size={48} />
        <EmptyTitle>No notes yet</EmptyTitle>
        <EmptyDescription>
          Add private notes using the reply box
        </EmptyDescription>
      </EmptyState>
    );
  }

  return (
    <TabContentWrapper>
      {internalNotes.map((note, index) => (
        <NoteCard key={note.id || index}>
          <NoteLabel>
            <Lock size={12} />
            Private Note
          </NoteLabel>
          <NoteHeader>
            <Avatar name={note.sender?.name || "System"} size="xs" />
            <NoteAuthor>{note.sender?.name || "System"}</NoteAuthor>
            <NoteTimestamp>{formatDate(note.createdAt, "relative")}</NoteTimestamp>
          </NoteHeader>
          <NoteContent>
            <ReactMarkdown>{note.content}</ReactMarkdown>
          </NoteContent>
        </NoteCard>
      ))}
    </TabContentWrapper>
  );
};

const AttachmentsTab = ({ attachments = [], isLoading }) => {
  if (isLoading) {
    return (
      <EmptyState>
        <Paperclip size={48} />
        <EmptyTitle>Loading attachments...</EmptyTitle>
      </EmptyState>
    );
  }

  if (attachments.length === 0) {
    return (
      <EmptyState>
        <Paperclip size={48} />
        <EmptyTitle>No attachments</EmptyTitle>
        <EmptyDescription>
          Files shared in this case will appear here
        </EmptyDescription>
      </EmptyState>
    );
  }

  const handleDownload = (attachmentId, fileName) => {
    const url = CaseService.downloadAttachment(attachmentId);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <TabContentWrapper>
      {attachments.map((file) => (
        <AttachmentItem
          key={file.id}
          onClick={() => handleDownload(file.id, file.originalName)}
          style={{ cursor: "pointer" }}
        >
          <Paperclip size={16} />
          <AttachmentInfo>
            <AttachmentName>{file.originalName}</AttachmentName>
            <AttachmentMeta>
              {formatFileSize(file.sizeBytes)} - {formatDate(file.createdAt, "relative")}
              {file.uploadedBy && ` by ${file.uploadedBy.name}`}
            </AttachmentMeta>
          </AttachmentInfo>
          <Download size={16} style={{ color: "var(--Color-Text-Muted)", marginLeft: "auto" }} />
        </AttachmentItem>
      ))}
    </TabContentWrapper>
  );
};

export const CaseDetail = ({
  caseId,
  hidden,
  onBack,
  onTogglePanel,
  isPanelOpen,
  agents = [],
  groUsers = [],
  templates = [],
}) => {
  const [activeTab, setActiveTab] = useState("chat");
  const [attachments, setAttachments] = useState([]);
  const [isLoadingAttachments, setIsLoadingAttachments] = useState(false);
  const {
    selectedCase,
    messages,
    isLoadingCase,
    error,
    loadCase,
    assign,
    escalate,
    resolve,
    close,
    reopen,
    withdraw,
    takeover,
    leaveHandover,
  } = useCases();

  const loadAttachments = useCallback(async () => {
    if (!caseId) return;
    setIsLoadingAttachments(true);
    try {
      const response = await CaseService.getAttachments(caseId);
      setAttachments(response.data?.data || []);
    } catch (err) {
      console.error("Failed to load attachments:", err);
      setAttachments([]);
    } finally {
      setIsLoadingAttachments(false);
    }
  }, [caseId]);

  // Load case data when caseId changes — messages are fetched by useChat inside ChatPanel
  useEffect(() => {
    if (caseId) {
      loadCase(caseId);
      loadAttachments();
    }
  }, [caseId, loadCase, loadAttachments]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!caseId) return;

      // Escape to go back (mobile)
      if (e.key === "Escape") {
        onBack?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [caseId, onBack]);

  if (!caseId) {
    return (
      <CaseDetailPanel $hidden={hidden}>
        <EmptyState>
          <MessageSquare size={64} />
          <EmptyTitle>Select a case</EmptyTitle>
          <EmptyDescription>
            Choose a case from the list to view details and start chatting
          </EmptyDescription>
        </EmptyState>
      </CaseDetailPanel>
    );
  }

  if (isLoadingCase) {
    return (
      <CaseDetailPanel $hidden={hidden}>
        <LoadingContainer>
          <Spinner />
        </LoadingContainer>
      </CaseDetailPanel>
    );
  }

  if (error && !selectedCase) {
    return (
      <CaseDetailPanel $hidden={hidden}>
        <ErrorState>
          <AlertCircle size={48} />
          <EmptyTitle>Failed to load case</EmptyTitle>
          <EmptyDescription>{error}</EmptyDescription>
          <RetryButton onClick={() => loadCase(caseId)}>Try Again</RetryButton>
        </ErrorState>
      </CaseDetailPanel>
    );
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case "chat":
        return (
          <ChatPanel
            caseId={caseId}
            caseData={selectedCase}
            templates={templates}
            onAttachmentUploaded={loadAttachments}
          />
        );
      case "notes":
        return <NotesTab messages={messages} />;
      case "attachments":
        return <AttachmentsTab attachments={attachments} isLoading={isLoadingAttachments} />;
      default:
        return null;
    }
  };

  return (
    <CaseDetailPanel $hidden={hidden}>
      <DetailHeader>
        <HiddenBackButton>
          <IconButton onClick={onBack}>
            <ArrowLeft size={16} />
          </IconButton>
        </HiddenBackButton>

        <DetailHeaderInfo>
          <CaseNumber>
            {selectedCase?.caseNumber}
          </CaseNumber>
          <CustomerName>{selectedCase?.customerName || selectedCase?.customer?.name || "Customer"}</CustomerName>
          <HeaderStatusBadge>
            <StatusBadge status={selectedCase?.status} size="sm" />
          </HeaderStatusBadge>
        </DetailHeaderInfo>

        <DetailHeaderActions>
          <CaseActions
            caseData={selectedCase}
            agents={agents}
            groUsers={groUsers}
            onAssign={assign}
            onEscalate={escalate}
            onResolve={resolve}
            onClose={close}
            onReopen={reopen}
            onWithdraw={withdraw}
            onTakeover={takeover}
            onLeaveHandover={leaveHandover}
          />
          <IconButton onClick={onTogglePanel} title={isPanelOpen ? "Hide details" : "Show details"}>
            {isPanelOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
          </IconButton>
        </DetailHeaderActions>
      </DetailHeader>

      {selectedCase?.isEscalated && (
        <EscalationBanner>
          <AlertTriangle size={16} />
          <EscalationLabel>Escalated:</EscalationLabel>
          <EscalationReason>{selectedCase.escalationReason || "Case has been escalated"}</EscalationReason>
        </EscalationBanner>
      )}

      <TabsContainer>
        {TABS.map((tab) => (
          <Tab
            key={tab.key}
            $active={activeTab === tab.key}
            onClick={() => setActiveTab(tab.key)}
          >
            <tab.icon size={16} />
            {tab.label}
          </Tab>
        ))}
      </TabsContainer>

      <TabContentContainer>
        {renderTabContent()}
      </TabContentContainer>
    </CaseDetailPanel>
  );
};

export default CaseDetail;
