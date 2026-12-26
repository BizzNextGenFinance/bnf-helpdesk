import { useState, useCallback, useEffect, useRef } from "react";
import { X, Phone, Mail, CreditCard, Clock, MessageCircle, AlertTriangle, Shield } from "lucide-react";
import Avatar from "../../common/components/Avatar";
import StatusBadge from "../../common/components/StatusBadge";
import PriorityBadge from "../../common/components/PriorityBadge";
import SLAIndicator from "../../common/components/SLAIndicator";
import { IconButton } from "../../common/components/global-styled-components";
import { formatDate } from "../../common/utils/helpers";
import {
  CustomerInfoPanel,
  CustomerPanelContent,
  ResizeHandle,
  PanelHeader,
  PanelTitle,
  Section,
  SectionTitle,
  InfoRow,
  InfoLabel,
  InfoValue,
  PreviousCaseItem,
  PreviousCaseNumber,
  Timeline,
  TimelineItem,
  TimelineIcon,
  TimelineContent,
  TimelineTitle,
  TimelineTime,
  CustomerAvatarSection,
  CustomerDetails,
  CustomerDisplayName,
  CustomerId,
  InfoLabelWithIcon,
} from "./styles";

const MIN_WIDTH = 280;
const MAX_WIDTH = 500;
const DEFAULT_WIDTH = 320;

const CustomerInfo = ({ customer }) => {
  if (!customer) return null;

  return (
    <Section>
      <CustomerAvatarSection>
        <Avatar name={customer.name} size="lg" />
        <CustomerDetails>
          <CustomerDisplayName>{customer.name}</CustomerDisplayName>
          {customer.customerId && <CustomerId>ID: {customer.customerId}</CustomerId>}
        </CustomerDetails>
      </CustomerAvatarSection>

      <InfoRow>
        <InfoLabelWithIcon><Phone size={14} />Phone</InfoLabelWithIcon>
        <InfoValue>{customer.phone || "-"}</InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabelWithIcon><Mail size={14} />Email</InfoLabelWithIcon>
        <InfoValue>{customer.email || "-"}</InfoValue>
      </InfoRow>
    </Section>
  );
};

const LoanInfo = ({ loan }) => {
  if (!loan) return null;

  return (
    <Section>
      <SectionTitle>Loan Details</SectionTitle>
      <InfoRow>
        <InfoLabel>Loan Number</InfoLabel>
        <InfoValue>{loan.loanNumber || "-"}</InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Outstanding</InfoLabel>
        <InfoValue>
          {loan.outstandingAmount
            ? `₹${loan.outstandingAmount.toLocaleString("en-IN")}`
            : "-"}
        </InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>EMI Amount</InfoLabel>
        <InfoValue>
          {loan.emiAmount
            ? `₹${loan.emiAmount.toLocaleString("en-IN")}`
            : "-"}
        </InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Next EMI Date</InfoLabel>
        <InfoValue>{loan.nextEmiDate ? formatDate(loan.nextEmiDate) : "-"}</InfoValue>
      </InfoRow>
    </Section>
  );
};

const CaseInfo = ({ caseData }) => {
  if (!caseData) return null;

  const getAssigneeName = () => {
    if (caseData.assignedAgent) {
      return `${caseData.assignedAgent.firstName} ${caseData.assignedAgent.lastName}`;
    }
    if (caseData.assignee?.name) {
      return caseData.assignee.name;
    }
    return "Unassigned";
  };

  const formatChannel = (channel) => {
    const channelLabels = {
      WHATSAPP: "WhatsApp",
      WEB_CHAT: "Web Chat",
      EMAIL: "Email",
      PORTAL: "Portal",
    };
    return channelLabels[channel] || channel || "-";
  };

  return (
    <Section>
      <SectionTitle>Case Information</SectionTitle>
      <InfoRow>
        <InfoLabel>Status</InfoLabel>
        <InfoValue>
          <StatusBadge status={caseData.status} />
        </InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Priority</InfoLabel>
        <InfoValue>
          <PriorityBadge priority={caseData.priority} />
        </InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabelWithIcon><MessageCircle size={14} />Channel</InfoLabelWithIcon>
        <InfoValue>{formatChannel(caseData.channel)}</InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Category</InfoLabel>
        <InfoValue>{caseData.category?.name || "-"}</InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Queue</InfoLabel>
        <InfoValue>{caseData.assignedQueue?.name || caseData.queue?.name || "-"}</InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Assigned To</InfoLabel>
        <InfoValue>{getAssigneeName()}</InfoValue>
      </InfoRow>
      {caseData.isEscalated && (
        <InfoRow>
          <InfoLabelWithIcon style={{ color: "var(--Color-Status-Warning)" }}>
            <AlertTriangle size={14} />Escalated
          </InfoLabelWithIcon>
          <InfoValue style={{ color: "var(--Color-Status-Warning)" }}>
            {caseData.escalationReason || "Yes"}
          </InfoValue>
        </InfoRow>
      )}
      {caseData.isSensitive && (
        <InfoRow>
          <InfoLabelWithIcon style={{ color: "var(--Color-Status-Error)" }}>
            <Shield size={14} />Sensitive
          </InfoLabelWithIcon>
          <InfoValue style={{ color: "var(--Color-Status-Error)" }}>Yes</InfoValue>
        </InfoRow>
      )}
      <InfoRow>
        <InfoLabel>Created</InfoLabel>
        <InfoValue>{formatDate(caseData.createdAt, "long")}</InfoValue>
      </InfoRow>
      {caseData.slaDeadline && (
        <InfoRow>
          <InfoLabel>SLA</InfoLabel>
          <InfoValue>
            <SLAIndicator
              dueDate={caseData.slaDeadline}
              totalMinutes={caseData.slaTotalMinutes}
              showProgress
            />
          </InfoValue>
        </InfoRow>
      )}
      {caseData.loanAccountNumber && (
        <InfoRow>
          <InfoLabelWithIcon><CreditCard size={14} />Loan Account</InfoLabelWithIcon>
          <InfoValue>{caseData.loanAccountNumber}</InfoValue>
        </InfoRow>
      )}
    </Section>
  );
};

const HistorySection = ({ history = [] }) => {
  const safeHistory = Array.isArray(history) ? history : [];
  if (safeHistory.length === 0) return null;

  const getIconVariant = (item) => {
    const status = item.toStatus || item.action || "";
    if (status.includes("RESOLVE") || status.includes("CLOSE")) return "success";
    if (status.includes("ESCALATE")) return "warning";
    if (status.includes("BREACH")) return "error";
    return "default";
  };

  const getDescription = (item) => {
    if (item.description) return item.description;
    if (item.fromStatus && item.toStatus) {
      return `Status changed from ${item.fromStatus} to ${item.toStatus}`;
    }
    if (item.toStatus) return `Status: ${item.toStatus}`;
    return item.reason || "Activity recorded";
  };

  return (
    <Section>
      <SectionTitle>Recent Activity</SectionTitle>
      <Timeline>
        {safeHistory.slice(0, 5).map((item, index) => (
          <TimelineItem key={index}>
            <TimelineIcon $variant={getIconVariant(item)}>
              <Clock size={12} />
            </TimelineIcon>
            <TimelineContent>
              <TimelineTitle>{getDescription(item)}</TimelineTitle>
              <TimelineTime>{formatDate(item.createdAt, "relative")}</TimelineTime>
            </TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
    </Section>
  );
};

const PreviousCases = ({ cases = [], onCaseClick }) => {
  const safeCases = Array.isArray(cases) ? cases : [];
  if (safeCases.length === 0) return null;

  return (
    <Section>
      <SectionTitle>Previous Cases</SectionTitle>
      {safeCases.map((c) => (
        <PreviousCaseItem key={c.id} onClick={() => onCaseClick?.(c.id)}>
          <PreviousCaseNumber>{c.caseNumber}</PreviousCaseNumber>
          <StatusBadge status={c.status} size="sm" showDot={false} />
        </PreviousCaseItem>
      ))}
    </Section>
  );
};

export const CustomerPanel = ({
  caseData,
  customer,
  loan,
  history = [],
  previousCases = [],
  collapsed = false,
  onClose,
  onPreviousCaseClick,
}) => {
  const [width, setWidth] = useState(() => {
    const saved = localStorage.getItem("customerPanelWidth");
    return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
  });
  const [isResizing, setIsResizing] = useState(false);
  const panelRef = useRef(null);

  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const handleMouseMove = useCallback((e) => {
    if (!isResizing || !panelRef.current) return;

    const panelRect = panelRef.current.getBoundingClientRect();
    const newWidth = panelRect.right - e.clientX;
    const clampedWidth = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, newWidth));
    setWidth(clampedWidth);
  }, [isResizing]);

  const handleMouseUp = useCallback(() => {
    if (isResizing) {
      setIsResizing(false);
      localStorage.setItem("customerPanelWidth", width.toString());
    }
  }, [isResizing, width]);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  return (
    <CustomerInfoPanel $collapsed={collapsed} $width={width} ref={panelRef}>
      <ResizeHandle
        onMouseDown={handleMouseDown}
        className={isResizing ? "active" : ""}
      />
      <PanelHeader>
        <PanelTitle>Details</PanelTitle>
        <IconButton onClick={onClose}>
          <X size={18} />
        </IconButton>
      </PanelHeader>

      <CustomerPanelContent>
        <CustomerInfo customer={customer} />
        <LoanInfo loan={loan} />
        <CaseInfo caseData={caseData} />
        <HistorySection history={history} />
        <PreviousCases cases={previousCases} onCaseClick={onPreviousCaseClick} />
      </CustomerPanelContent>
    </CustomerInfoPanel>
  );
};

export default CustomerPanel;
