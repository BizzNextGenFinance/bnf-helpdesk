import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { useSocket } from "../../common/hooks/useSocket";
import { useCases } from "../../common/hooks/useCases";
import UserService from "../../services/user.service";
import TemplateService from "../../services/template.service";
import CaseList from "./CaseList";
import CaseDetail from "./CaseDetail";
import CustomerPanel from "./CustomerPanel";
import { DashboardContainer, Overlay } from "./styles";

export const AgentDashboard = () => {
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [showCustomerPanel, setShowCustomerPanel] = useState(true);
  const [isMobileView, setIsMobileView] = useState(false);
  const [agents, setAgents] = useState([]);
  const [groUsers, setGroUsers] = useState([]);
  const [templates, setTemplates] = useState([]);

  const sidebarCollapsed = useSelector((state) => state.ui.sidebarCollapsed);
  const { selectedCase, history, loadHistory } = useCases();

  // Initialize socket connection
  const { joinCase, leaveCase } = useSocket();

  // Load agents, GRO users, and templates on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [agentsRes, groRes, templatesRes] = await Promise.allSettled([
          UserService.getAll({ role: "AGENT", status: "ACTIVE" }),
          UserService.getAll({ role: "GRO", status: "ACTIVE" }),
          TemplateService.getResponseTemplates(),
        ]);

        if (agentsRes.status === "fulfilled") {
          setAgents(agentsRes.value.data?.data || agentsRes.value.data || []);
        }
        if (groRes.status === "fulfilled") {
          setGroUsers(groRes.value.data?.data || groRes.value.data || []);
        }
        if (templatesRes.status === "fulfilled") {
          setTemplates(templatesRes.value.data?.data || templatesRes.value.data || []);
        }
      } catch (err) {
        console.error("Failed to load dashboard data:", err);
      }
    };
    loadData();
  }, []);

  // Handle responsive layout
  useEffect(() => {
    const checkMobileView = () => {
      setIsMobileView(window.innerWidth < 768);
    };

    checkMobileView();
    window.addEventListener("resize", checkMobileView);
    return () => window.removeEventListener("resize", checkMobileView);
  }, []);

  // Join/leave case room for real-time updates
  useEffect(() => {
    if (selectedCaseId) {
      joinCase(selectedCaseId);
      return () => leaveCase(selectedCaseId);
    }
  }, [selectedCaseId, joinCase, leaveCase]);

  // Load history when case is selected
  useEffect(() => {
    if (selectedCaseId) {
      loadHistory(selectedCaseId);
    }
  }, [selectedCaseId, loadHistory]);

  const handleCaseSelect = (caseId) => {
    setSelectedCaseId(caseId);
  };

  const handleBack = () => {
    setSelectedCaseId(null);
  };

  const handleTogglePanel = () => {
    setShowCustomerPanel(!showCustomerPanel);
  };

  const handlePreviousCaseClick = (caseId) => {
    setSelectedCaseId(caseId);
  };

  return (
    <DashboardContainer $sidebarCollapsed={sidebarCollapsed}>
      <CaseList
        selectedCaseId={selectedCaseId}
        onCaseSelect={handleCaseSelect}
        hidden={isMobileView && selectedCaseId}
      />

      <CaseDetail
        caseId={selectedCaseId}
        hidden={isMobileView && !selectedCaseId}
        onBack={handleBack}
        onTogglePanel={handleTogglePanel}
        isPanelOpen={showCustomerPanel}
        agents={agents}
        groUsers={groUsers}
        templates={templates}
      />

      {selectedCaseId && (
        <>
          <Overlay
            $visible={showCustomerPanel && isMobileView}
            onClick={() => setShowCustomerPanel(false)}
          />
          <CustomerPanel
            caseData={selectedCase}
            customer={selectedCase ? {
              name: selectedCase.customerName,
              customerId: selectedCase.customerId,
              phone: selectedCase.customerMobile,
              email: selectedCase.customerEmail,
            } : null}
            loan={selectedCase?.loanAccountNumber ? {
              loanNumber: selectedCase.loanAccountNumber,
            } : null}
            history={history}
            previousCases={[]}
            collapsed={!showCustomerPanel}
            onClose={() => setShowCustomerPanel(false)}
            onPreviousCaseClick={handlePreviousCaseClick}
          />
        </>
      )}
    </DashboardContainer>
  );
};

export default AgentDashboard;
