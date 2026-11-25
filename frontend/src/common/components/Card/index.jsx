import styled from "styled-components";
import { CardTitle } from "../global-styled-components";

const paddingMap = {
  none: "0",
  sm: "var(--Space-3)",
  md: "var(--Space-4)",
  lg: "var(--Space-6)",
};

const StyledCard = styled.div`
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-XL);
  box-shadow: var(--Shadow-SM);
  padding: ${({ padding }) => paddingMap[padding] || "0"};
`;

const StyledCardHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Space-4) var(--Space-5);
  border-bottom: 1px solid var(--Color-Border-Default);
`;

const StyledCardBody = styled.div`
  padding: var(--Space-4) var(--Space-5);
`;

const StyledCardFooter = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
  padding: var(--Space-4) var(--Space-5);
  border-top: 1px solid var(--Color-Border-Default);
`;

export const Card = ({ children, className, padding = "none" }) => {
  return (
    <StyledCard className={className} padding={padding}>
      {children}
    </StyledCard>
  );
};

export const CardHeader = ({ children, action }) => {
  return (
    <StyledCardHeader>
      <CardTitle>{children}</CardTitle>
      {action}
    </StyledCardHeader>
  );
};

export const CardBody = ({ children }) => {
  return <StyledCardBody>{children}</StyledCardBody>;
};

export const CardFooter = ({ children }) => {
  return <StyledCardFooter>{children}</StyledCardFooter>;
};

export default Card;
