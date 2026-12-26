import { useState, useEffect, useRef, useMemo } from "react";
import { useSelector } from "react-redux";
import { Search, Inbox, AlertCircle, Briefcase, Clock, AlertTriangle, CheckCircle } from "lucide-react";
import { useCases } from "../../common/hooks/useCases";
import { debounce } from "../../common/utils/helpers";
import CaseCard from "./CaseCard";
import {
  CaseListPanel,
  PanelHeader,
  PanelTitle,
  FilterTabs,
  FilterTab,
  SearchContainer,
  SearchWrapper,
  SearchInput,
  CaseListContainer,
  EmptyState,
  EmptyTitle,
  EmptyDescription,
  ErrorState,
  RetryButton,
  StatsContainer,
  StatsBar,
  MiniStatCard,
  MiniStatIcon,
  MiniStatContent,
  MiniStatValue,
  MiniStatLabel,
  CaseListCardWrapper,
  CaseCardSkeleton,
  SkeletonAvatar,
  SkeletonContent,
  SkeletonLine,
} from "./styles";

const AGENT_TABS = [
  { key: "mine", label: "My Cases" },
  { key: "all", label: "All Cases" },
];

const GRO_TABS = [
  { key: "mine", label: "My Queue" },
  { key: "unassigned", label: "Unassigned" },
  { key: "all", label: "All Cases" },
];

const LoadingSkeleton = () => (
  <>
    {[1, 2, 3, 4, 5].map((i) => (
      <CaseCardSkeleton key={i}>
        <SkeletonAvatar />
        <SkeletonContent>
          <SkeletonLine $width="70%" $height="14px" />
          <SkeletonLine $width="50%" $height="12px" />
          <SkeletonLine $width="40%" $height="10px" />
        </SkeletonContent>
      </CaseCardSkeleton>
    ))}
  </>
);

export const CaseList = ({ selectedCaseId, onCaseSelect, hidden }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const { user } = useSelector((state) => state.auth);
  const { cases, filters, isLoading, error, loadCases, setFilter } = useCases();

  // Only GRO and admins can see all-cases tabs
  const userRole = user?.role?.toUpperCase();
  const canSeeTabs = ["GRO", "ADMIN"].includes(userRole);

  // GRO gets escalated tab as first option
  const isGRO = userRole === "GRO";
  const CASE_TABS = isGRO ? GRO_TABS : AGENT_TABS;

  // Calculate stats from cases
  const stats = useMemo(() => {
    const allCases = cases || [];
    return {
      total: allCases.length,
      open: allCases.filter(c => c.status === "OPEN" || c.status === "NEW").length,
      pending: allCases.filter(c => c.status === "PENDING").length,
      escalated: allCases.filter(c => c.isEscalated).length,
    };
  }, [cases]);

  // Initial load
  useEffect(() => {
    loadCases();
  }, [filters.assignee, loadCases]);

  // Stable debounced search — useRef prevents a new debounced instance on every render
  const debouncedSearchRef = useRef(null);
  if (!debouncedSearchRef.current) {
    debouncedSearchRef.current = debounce((term, fn) => fn({ search: term }), 300);
  }
  const debouncedSearch = debouncedSearchRef.current;

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => debouncedSearch.cancel?.();
  }, [debouncedSearch]);

  const handleSearchChange = (e) => {
    const term = e.target.value;
    setSearchTerm(term);
    debouncedSearch(term, loadCases);
  };

  const handleTabChange = (tabKey) => {
    setFilter("assignee", tabKey);
  };

  const handleCaseClick = (caseId) => {
    onCaseSelect?.(caseId);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore if user is typing in an input/textarea
      const tagName = e.target.tagName.toLowerCase();
      if (tagName === "input" || tagName === "textarea" || e.target.isContentEditable) {
        return;
      }

      if (!cases.length) return;

      const currentIndex = cases.findIndex((c) => c.id === selectedCaseId);

      if (e.key === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        const nextIndex = currentIndex < cases.length - 1 ? currentIndex + 1 : 0;
        onCaseSelect?.(cases[nextIndex].id);
      }

      if (e.key === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : cases.length - 1;
        onCaseSelect?.(cases[prevIndex].id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cases, selectedCaseId, onCaseSelect]);

  // Focus search with Cmd+K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        document.getElementById("case-search")?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <CaseListPanel $hidden={hidden}>
      <PanelHeader>
        <PanelTitle>{canSeeTabs ? "Cases" : "My Cases"}</PanelTitle>
      </PanelHeader>

      {/* Stats Bar */}
      <StatsContainer>
        <StatsBar>
          <MiniStatCard>
            <MiniStatIcon $variant="primary">
              <Briefcase size={16} />
            </MiniStatIcon>
            <MiniStatContent>
              <MiniStatValue>{stats.total}</MiniStatValue>
              <MiniStatLabel>Total Cases</MiniStatLabel>
            </MiniStatContent>
          </MiniStatCard>

          <MiniStatCard>
            <MiniStatIcon $variant="success">
              <CheckCircle size={16} />
            </MiniStatIcon>
            <MiniStatContent>
              <MiniStatValue>{stats.open}</MiniStatValue>
              <MiniStatLabel>Open</MiniStatLabel>
            </MiniStatContent>
          </MiniStatCard>

          <MiniStatCard>
            <MiniStatIcon $variant="warning">
              <Clock size={16} />
            </MiniStatIcon>
            <MiniStatContent>
              <MiniStatValue>{stats.pending}</MiniStatValue>
              <MiniStatLabel>Pending</MiniStatLabel>
            </MiniStatContent>
          </MiniStatCard>

          <MiniStatCard>
            <MiniStatIcon $variant="danger">
              <AlertTriangle size={16} />
            </MiniStatIcon>
            <MiniStatContent>
              <MiniStatValue>{stats.escalated}</MiniStatValue>
              <MiniStatLabel>Escalated</MiniStatLabel>
            </MiniStatContent>
          </MiniStatCard>
        </StatsBar>
      </StatsContainer>

      {/* Case List Card */}
      <CaseListCardWrapper>
        {canSeeTabs && (
          <FilterTabs>
            {CASE_TABS.map((tab) => (
              <FilterTab
                key={tab.key}
                $active={filters.assignee === tab.key}
                onClick={() => handleTabChange(tab.key)}
              >
                {tab.label}
              </FilterTab>
            ))}
          </FilterTabs>
        )}

        <SearchContainer>
          <SearchWrapper>
            <Search size={16} />
            <SearchInput
              id="case-search"
              type="text"
              placeholder="Search cases... (Cmd+K)"
              value={searchTerm}
              onChange={handleSearchChange}
            />
          </SearchWrapper>
        </SearchContainer>

        <CaseListContainer>
          {isLoading ? (
            <LoadingSkeleton />
          ) : error ? (
            <ErrorState>
              <AlertCircle size={48} />
              <EmptyTitle>Failed to load cases</EmptyTitle>
              <EmptyDescription>{error}</EmptyDescription>
              <RetryButton onClick={() => loadCases()}>Try Again</RetryButton>
            </ErrorState>
          ) : cases.length === 0 ? (
            <EmptyState>
              <Inbox size={48} />
              <EmptyTitle>No cases found</EmptyTitle>
              <EmptyDescription>
                {filters.assignee === "mine"
                  ? "No cases in your queue"
                  : filters.assignee === "unassigned"
                  ? "No unassigned cases at the moment"
                  : "No cases match your search criteria"}
              </EmptyDescription>
            </EmptyState>
          ) : (
            cases.map((caseData) => (
              <CaseCard
                key={caseData.id}
                caseData={caseData}
                selected={selectedCaseId === caseData.id}
                onClick={handleCaseClick}
              />
            ))
          )}
        </CaseListContainer>
      </CaseListCardWrapper>
    </CaseListPanel>
  );
};

export default CaseList;
