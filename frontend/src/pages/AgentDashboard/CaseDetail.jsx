import { useState, useEffect } from "react";
import { ArrowLeft, MessageSquare, FileText, Paperclip, PanelRightClose, PanelRightOpen, AlertCircle } from "lucide-react";
import { useCases } from "../../common/hooks/useCases";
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
  Section,
  TabContentWrapper,
  TabContentContainer,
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
} from "./styles";
import { formatDate } from "../../common/utils/helpers";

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
        <Section key={note.id || index}>
          <NoteHeader>
            <Avatar name={note.sender?.name} size="xs" />
            <NoteAuthor>{note.sender?.name || "Agent"}</NoteAuthor>
            <NoteTimestamp>{formatDate(note.createdAt, "relative")}</NoteTimestamp>
          </NoteHeader>
          <NoteContent>{note.content}</NoteContent>
        </Section>
      ))}
    </TabContentWrapper>
  );
};

const AttachmentsTab = ({ attachments = [] }) => {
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

  return (
    <TabContentWrapper>
      {attachments.map((file, index) => (
        <AttachmentItem key={index}>
          <Paperclip size={16} />
          <AttachmentInfo>
            <AttachmentName>{file.name}</AttachmentName>
            <AttachmentMeta>
              {file.size} - {formatDate(file.uploadedAt, "relative")}
            </AttachmentMeta>
          </AttachmentInfo>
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
  supervisors = [],
  templates = [],
}) => {
  const [activeTab, setActiveTab] = useState("chat");
  const {
    selectedCase,
    messages,
    isLoadingCase,
    error,
    loadCase,
    loadMessages,
    assign,
    escalate,
    resolve,
    close,
    reopen,
  } = useCases();

  // Load case data when caseId changes
  useEffect(() => {
    if (caseId) {
      loadCase(caseId);
      loadMessages(caseId);
    }
  }, [caseId, loadCase, loadMessages]);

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
          />
        );
      case "notes":
        return <NotesTab messages={messages} />;
      case "attachments":
        return <AttachmentsTab attachments={selectedCase?.attachments || []} />;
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
            supervisors={supervisors}
            onAssign={assign}
            onEscalate={escalate}
            onResolve={resolve}
            onClose={close}
            onReopen={reopen}
          />
          <IconButton onClick={onTogglePanel} title={isPanelOpen ? "Hide details" : "Show details"}>
            {isPanelOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
          </IconButton>
        </DetailHeaderActions>
      </DetailHeader>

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
