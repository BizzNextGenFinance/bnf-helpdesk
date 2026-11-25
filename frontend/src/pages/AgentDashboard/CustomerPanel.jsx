import { X, Phone, Mail, User, CreditCard, Calendar, Clock } from "lucide-react";
import Avatar from "../../common/components/Avatar";
import StatusBadge from "../../common/components/StatusBadge";
import PriorityBadge from "../../common/components/PriorityBadge";
import SLAIndicator from "../../common/components/SLAIndicator";
import { IconButton } from "../../common/components/global-styled-components";
import { formatDate } from "../../common/utils/helpers";
import {
  CustomerInfoPanel,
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
        <InfoLabel>Category</InfoLabel>
        <InfoValue>{caseData.category?.name || "-"}</InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Queue</InfoLabel>
        <InfoValue>{caseData.queue?.name || "-"}</InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Assigned To</InfoLabel>
        <InfoValue>{caseData.assignee?.name || "Unassigned"}</InfoValue>
      </InfoRow>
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
    </Section>
  );
};

const HistorySection = ({ history = [] }) => {
  if (!history || history.length === 0) return null;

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
        {history.slice(0, 5).map((item, index) => (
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
  if (cases.length === 0) return null;

  return (
    <Section>
      <SectionTitle>Previous Cases</SectionTitle>
      {cases.map((c) => (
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
  return (
    <CustomerInfoPanel $collapsed={collapsed}>
      <PanelHeader>
        <PanelTitle>Details</PanelTitle>
        <IconButton onClick={onClose}>
          <X size={18} />
        </IconButton>
      </PanelHeader>

      <CustomerInfo customer={customer} />
      <LoanInfo loan={loan} />
      <CaseInfo caseData={caseData} />
      <HistorySection history={history} />
      <PreviousCases cases={previousCases} onCaseClick={onPreviousCaseClick} />
    </CustomerInfoPanel>
  );
};

export default CustomerPanel;
