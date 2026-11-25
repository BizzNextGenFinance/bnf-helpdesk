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
  const [supervisors, setSupervisors] = useState([]);
  const [templates, setTemplates] = useState([]);

  const { user } = useSelector((state) => state.auth);
  const { selectedCase, history, loadHistory } = useCases();

  // Initialize socket connection
  const { joinCase, leaveCase } = useSocket();

  // Load agents, supervisors, and templates on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [agentsRes, supervisorsRes, groRes, templatesRes] = await Promise.allSettled([
          UserService.getAll({ role: "AGENT", status: "ACTIVE" }),
          UserService.getAll({ role: "SUPERVISOR", status: "ACTIVE" }),
          UserService.getAll({ role: "GRO", status: "ACTIVE" }),
          TemplateService.getAll({ isActive: true }),
        ]);

        if (agentsRes.status === "fulfilled") {
          setAgents(agentsRes.value.data?.data || agentsRes.value.data || []);
        }
        if (supervisorsRes.status === "fulfilled" || groRes.status === "fulfilled") {
          const sups = supervisorsRes.status === "fulfilled"
            ? (supervisorsRes.value.data?.data || supervisorsRes.value.data || [])
            : [];
          const gros = groRes.status === "fulfilled"
            ? (groRes.value.data?.data || groRes.value.data || [])
            : [];
          setSupervisors([...sups, ...gros]);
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
    <DashboardContainer>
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
        supervisors={supervisors}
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
            customer={selectedCase?.customer}
            loan={selectedCase?.loan}
            history={history}
            previousCases={selectedCase?.customer?.previousCases || []}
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
