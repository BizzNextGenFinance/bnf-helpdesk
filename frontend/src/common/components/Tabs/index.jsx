import { useState } from "react";
import styled from "styled-components";
import { TabButton } from "../global-styled-components";

const TabsContainer = styled.div`
  width: 100%;
`;

const TabList = styled.div`
  display: flex;
  border-bottom: 1px solid var(--Color-Border-Default);
  gap: var(--Space-1);
`;

const TabContent = styled.div`
  padding: var(--Space-4) 0;
`;

export const Tabs = ({ tabs, defaultTab, activeTab: controlledActiveTab, onChange, children }) => {
  const [internalActiveTab, setInternalActiveTab] = useState(defaultTab || tabs?.[0]?.id);

  const isControlled = controlledActiveTab !== undefined;
  const activeTab = isControlled ? controlledActiveTab : internalActiveTab;

  const handleTabChange = (tabId) => {
    if (!isControlled) {
      setInternalActiveTab(tabId);
    }
    onChange?.(tabId);
  };

  const activeContent = tabs?.find((tab) => tab.id === activeTab)?.content;

  return (
    <TabsContainer>
      <TabList role="tablist">
        {tabs?.map((tab) => (
          <TabButton
            key={tab.id}
            role="tab"
            active={activeTab === tab.id}
            disabled={tab.disabled}
            onClick={() => !tab.disabled && handleTabChange(tab.id)}
            aria-selected={activeTab === tab.id}
          >
            {tab.icon}
            {tab.label}
          </TabButton>
        ))}
      </TabList>
      <TabContent role="tabpanel">
        {children || activeContent}
      </TabContent>
    </TabsContainer>
  );
};

export const TabPanel = ({ id, activeTab, children }) => {
  if (id !== activeTab) return null;
  return <div>{children}</div>;
};

export default Tabs;
