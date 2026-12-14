import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { useSocket } from "../../common/hooks/useSocket";
import { useCases } from "../../common/hooks/useCases";
import UserService from "../../services/user.service";
import TemplateService from "../../services/template.service";
import CaseList from "../AgentDashboard/CaseList";
import CaseDetail from "../AgentDashboard/CaseDetail";
import CustomerPanel from "../AgentDashboard/CustomerPanel";
import RegulatoryStats from "./RegulatoryStats";
import TeamStats from "./TeamStats";
import SLAMonitor from "./SLAMonitor";
import ComplaintPatterns from "./ComplaintPatterns";
import { DashboardContainer, Overlay } from "../AgentDashboard/styles";
import styled from "styled-components";

const GROContainer = styled.div`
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

export const GRODashboard = () => {
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [showCustomerPanel, setShowCustomerPanel] = useState(true);
  const [isMobileView, setIsMobileView] = useState(false);
  const [agents, setAgents] = useState([]);
  const [groUsers, setGroUsers] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [teamStats, setTeamStats] = useState(null);

  const sidebarCollapsed = useSelector((state) => state.ui.sidebarCollapsed);
  const { selectedCase, history, loadHistory, cases, setFilter, filters } = useCases();

  // Set GRO default filter to "mine" (My Queue) on mount
  useEffect(() => {
    if (filters.assignee !== "mine") {
      setFilter("assignee", "mine");
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const { joinCase, leaveCase } = useSocket();

  useEffect(() => {
    const loadData = async () => {
      try {
        const [agentsRes, groRes, templatesRes] = await Promise.allSettled([
          UserService.getAll({ role: "AGENT", status: "ACTIVE" }),
          UserService.getAll({ role: "GRO", status: "ACTIVE" }),
          TemplateService.getResponseTemplates(),
        ]);

        if (agentsRes.status === "fulfilled") {
          const agentList = agentsRes.value.data?.data || agentsRes.value.data || [];
          setAgents(agentList);
          setTeamStats({
            totalAgents: agentList.length,
            onlineAgents: agentList.filter(a => a.isOnline).length,
          });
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

  const escalatedCases = cases.filter(c => c.isEscalated);

  const rbiDaysRemaining = (deadline) => {
    if (!deadline) return null;
    const days = Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24));
    return days;
  };

  const nearingRbiDeadline = cases.filter(c => {
    const days = rbiDaysRemaining(c.slaDeadline);
    return days !== null && days <= 7 && days > 0;
  });

  const breachedRbiDeadline = cases.filter(c => {
    const days = rbiDaysRemaining(c.slaDeadline);
    return days !== null && days <= 0;
  });

  return (
    <GROContainer>
      <StatsRow>
        <TeamStats
          totalAgents={teamStats?.totalAgents || agents.length}
          onlineAgents={teamStats?.onlineAgents || 0}
          totalCases={cases.length}
          pendingCases={cases.filter(c => ["NEW", "ACKNOWLEDGED", "ASSIGNED"].includes(c.status)).length}
        />
      </StatsRow>
      <StatsRow>
        <RegulatoryStats
          escalatedCount={escalatedCases.length}
          nearingDeadlineCount={nearingRbiDeadline.length}
          breachedCount={breachedRbiDeadline.length}
          totalCases={cases.length}
          escalatedCases={escalatedCases.slice(0, 5)}
          nearingDeadlineCases={nearingRbiDeadline.slice(0, 5)}
          onCaseClick={handleCaseSelect}
        />
      </StatsRow>
      <StatsRow>
        <SLAMonitor
          atRiskCount={cases.filter(c => {
            if (!c.slaDeadline) return false;
            const h = (new Date(c.slaDeadline) - new Date()) / (1000 * 60 * 60);
            return h > 0 && h <= 4;
          }).length}
          breachedCount={cases.filter(c => c.slaDeadline && new Date() > new Date(c.slaDeadline)).length}
          atRiskCases={cases.filter(c => {
            if (!c.slaDeadline) return false;
            const h = (new Date(c.slaDeadline) - new Date()) / (1000 * 60 * 60);
            return h > 0 && h <= 4;
          }).slice(0, 5)}
          breachedCases={cases.filter(c => c.slaDeadline && new Date() > new Date(c.slaDeadline)).slice(0, 5)}
          onCaseClick={handleCaseSelect}
        />
      </StatsRow>

      <StatsRow>
        <ComplaintPatterns onCaseClick={handleCaseSelect} />
      </StatsRow>

      <MainContent>
        <DashboardWrapper $sidebarCollapsed={sidebarCollapsed}>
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
    </GROContainer>
  );
};

export default GRODashboard;
