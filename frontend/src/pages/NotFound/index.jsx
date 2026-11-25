import { useNavigate } from "react-router-dom";
import { Home, ArrowLeft } from "lucide-react";
import Button from "../../common/components/Button";
import {
  CenteredContainer,
  ErrorCode,
  ErrorTitle,
  ErrorDescription,
  ErrorActions,
} from "../../common/components/global-styled-components";

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <CenteredContainer fullHeight background="var(--Color-Background-Root)">
      <ErrorCode>404</ErrorCode>
      <ErrorTitle>Page Not Found</ErrorTitle>
      <ErrorDescription>
        The page you are looking for does not exist or has been moved to a different location.
      </ErrorDescription>
      <ErrorActions>
        <Button variant="secondary" leftIcon={<ArrowLeft size={18} />} onClick={() => navigate(-1)}>
          Go Back
        </Button>
        <Button leftIcon={<Home size={18} />} onClick={() => navigate("/")}>
          Go Home
        </Button>
      </ErrorActions>
    </CenteredContainer>
  );
};

export default NotFound;
