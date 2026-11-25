import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { useSocket } from "../../common/hooks/useSocket";
import { useCases } from "../../common/hooks/useCases";
import UserService from "../../services/user.service";
import TemplateService from "../../services/template.service";
import CaseList from "../AgentDashboard/CaseList";
import CaseDetail from "../AgentDashboard/CaseDetail";
import CustomerPanel from "../AgentDashboard/CustomerPanel";
import TeamStats from "./TeamStats";
import SLAMonitor from "./SLAMonitor";
import { DashboardContainer, Overlay } from "../AgentDashboard/styles";
import styled from "styled-components";

const SupervisorContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: var(--Space-4);
`;

const StatsRow = styled.div`
  display: flex;
  gap: var(--Space-4);
  flex-shrink: 0;
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  min-height: 0;
`;

const DashboardWrapper = styled(DashboardContainer)`
  flex: 1;
  height: auto;
  min-height: 0;
`;

export const SupervisorDashboard = () => {
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [showCustomerPanel, setShowCustomerPanel] = useState(true);
  const [isMobileView, setIsMobileView] = useState(false);
  const [agents, setAgents] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [teamStats, setTeamStats] = useState(null);

  const { user } = useSelector((state) => state.auth);
  const { selectedCase, history, loadHistory, cases } = useCases();

  const { joinCase, leaveCase } = useSocket();

  useEffect(() => {
    const loadData = async () => {
      try {
        const [agentsRes, supervisorsRes, groRes, templatesRes] = await Promise.allSettled([
          UserService.getAll({ role: "AGENT", status: "ACTIVE" }),
          UserService.getAll({ role: "SUPERVISOR", status: "ACTIVE" }),
          UserService.getAll({ role: "GRO", status: "ACTIVE" }),
          TemplateService.getResponseTemplates(),
        ]);

        if (agentsRes.status === "fulfilled") {
          const agentList = agentsRes.value.data?.data || agentsRes.value.data || [];
          setAgents(agentList);
          calculateTeamStats(agentList);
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

  const calculateTeamStats = (agentList) => {
    setTeamStats({
      totalAgents: agentList.length,
      onlineAgents: agentList.filter(a => a.isOnline).length,
      activeAgents: agentList.filter(a => a.status === "ACTIVE").length,
    });
  };

  useEffect(() => {
    const checkMobileView = () => {
      setIsMobileView(window.innerWidth < 768);
    };

    checkMobileView();
    window.addEventListener("resize", checkMobileView);
    return () => window.removeEventListener("resize", checkMobileView);
  }, []);

  useEffect(() => {
    if (selectedCaseId) {
      joinCase(selectedCaseId);
      return () => leaveCase(selectedCaseId);
    }
  }, [selectedCaseId, joinCase, leaveCase]);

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

  const atRiskCases = cases.filter(c => {
    if (!c.slaDeadline) return false;
    const deadline = new Date(c.slaDeadline);
    const now = new Date();
    const hoursRemaining = (deadline - now) / (1000 * 60 * 60);
    return hoursRemaining > 0 && hoursRemaining <= 4;
  });

  const breachedCases = cases.filter(c => {
    if (!c.slaDeadline) return false;
    const deadline = new Date(c.slaDeadline);
    return new Date() > deadline;
  });

  return (
    <SupervisorContainer>
      <StatsRow>
        <TeamStats
          totalAgents={teamStats?.totalAgents || agents.length}
          onlineAgents={teamStats?.onlineAgents || 0}
          totalCases={cases.length}
          pendingCases={cases.filter(c => ["NEW", "ACKNOWLEDGED", "ASSIGNED"].includes(c.status)).length}
        />
        <SLAMonitor
          atRiskCount={atRiskCases.length}
          breachedCount={breachedCases.length}
          atRiskCases={atRiskCases.slice(0, 5)}
          breachedCases={breachedCases.slice(0, 5)}
          onCaseClick={handleCaseSelect}
        />
      </StatsRow>

      <MainContent>
        <DashboardWrapper>
          <CaseList
            selectedCaseId={selectedCaseId}
            onCaseSelect={handleCaseSelect}
            hidden={isMobileView && selectedCaseId}
            showAllTeamCases={true}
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
        </DashboardWrapper>
      </MainContent>
    </SupervisorContainer>
  );
};

export default SupervisorDashboard;
