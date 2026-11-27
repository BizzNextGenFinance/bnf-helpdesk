import { useSelector } from "react-redux";
import styled from "styled-components";
import { PageTitle as GlobalPageTitle, PageSubtitle as GlobalPageSubtitle } from "../global-styled-components";

const Container = styled.div`
  display: flex;
  min-height: 100vh;
  background: var(--Color-Background-Subtle);
`;

const MainContent = styled.main`
  flex: 1;
  margin-left: ${({ $collapsed }) => $collapsed ? "var(--Sidebar-Width-Collapsed)" : "var(--Sidebar-Width)"};
  display: flex;
  flex-direction: column;
  transition: margin-left 0.2s ease;
`;

const ContentArea = styled.div`
  flex: 1;
  padding: var(--Space-6);
`;

const StyledPageHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--Space-6);
`;

const PageHeaderLeft = styled.div``;

const PageHeaderRight = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
`;

export const PageContainer = ({ children, sidebar }) => {
  const sidebarCollapsed = useSelector((state) => state.ui.sidebarCollapsed);

  return (
    <Container>
      {sidebar}
      <MainContent $collapsed={sidebarCollapsed}>
        <ContentArea>{children}</ContentArea>
      </MainContent>
    </Container>
  );
};

export const PageHeader = ({ title, subtitle, actions }) => {
  return (
    <StyledPageHeader>
      <PageHeaderLeft>
        <GlobalPageTitle>{title}</GlobalPageTitle>
        {subtitle && <GlobalPageSubtitle>{subtitle}</GlobalPageSubtitle>}
      </PageHeaderLeft>
      {actions && <PageHeaderRight>{actions}</PageHeaderRight>}
    </StyledPageHeader>
  );
};

export default PageContainer;
