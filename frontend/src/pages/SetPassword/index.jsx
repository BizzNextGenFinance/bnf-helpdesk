import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import styled from "styled-components";
import { Lock, CheckCircle, AlertCircle } from "lucide-react";
import Button from "../../common/components/Button";
import Input from "../../common/components/Input";
import ApiService from "../../services/api.service";
import URLS from "../../common/utils/apiUrls";

const Container = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--Color-Background-Root);
  padding: var(--Space-4);
`;

const Card = styled.div`
  width: 100%;
  max-width: 400px;
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-XL);
  padding: var(--Space-8);
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: var(--Space-6);
`;

const Logo = styled.div`
  font-size: var(--Font-Size-2XL);
  font-weight: var(--Font-Weight-Bold);
  color: var(--Color-Action-Primary);
  margin-bottom: var(--Space-2);
`;

const Title = styled.h1`
  font-size: var(--Font-Size-XL);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  margin: 0 0 var(--Space-2) 0;
`;

const Subtitle = styled.p`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  margin: 0;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: var(--Space-4);
`;

const PasswordRequirements = styled.ul`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  margin: 0;
  padding-left: var(--Space-4);

  li {
    margin-bottom: var(--Space-1);
  }
`;

const SuccessState = styled.div`
  text-align: center;

  svg {
    color: var(--Color-Status-Success);
    margin-bottom: var(--Space-4);
  }
`;

const ErrorState = styled.div`
  text-align: center;

  svg {
    color: var(--Color-Status-Error);
    margin-bottom: var(--Space-4);
  }
`;

const Message = styled.p`
  font-size: var(--Font-Size-MD);
  color: var(--Color-Text-Default);
  margin: 0 0 var(--Space-4) 0;
`;

const SetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    if (!token) {
      setError("Invalid invitation link. Please check your email for the correct link.");
    }
  }, [token]);

  const validatePassword = (pwd) => {
    const errors = [];
    if (pwd.length < 8) errors.push("At least 8 characters");
    if (!/[A-Z]/.test(pwd)) errors.push("One uppercase letter");
    if (!/[a-z]/.test(pwd)) errors.push("One lowercase letter");
    if (!/\d/.test(pwd)) errors.push("One number");
    if (!/[@$!%*?&]/.test(pwd)) errors.push("One special character (@$!%*?&)");
    return errors;
  };

  const validate = () => {
    const errors = {};
    const passwordErrors = validatePassword(password);

    if (!password) {
      errors.password = "Password is required";
    } else if (passwordErrors.length > 0) {
      errors.password = "Password does not meet requirements";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your password";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setError("");

    try {
      await ApiService.post(URLS.userAcceptInvitation, {
        data: { token, password },
      });
      setIsSuccess(true);
    } catch (err) {
      const message = err.response?.data?.error?.message || err.message || "Failed to set password";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!token) {
    return (
      <Container>
        <Card>
          <ErrorState>
            <AlertCircle size={64} />
            <Title>Invalid Link</Title>
            <Message>
              This invitation link is invalid or has expired. Please contact your administrator for a new invitation.
            </Message>
            <Button onClick={() => navigate("/login")}>Go to Login</Button>
          </ErrorState>
        </Card>
      </Container>
    );
  }

  if (isSuccess) {
    return (
      <Container>
        <Card>
          <SuccessState>
            <CheckCircle size={64} />
            <Title>Password Set Successfully!</Title>
            <Message>
              Your account is now active. You can log in with your email and the password you just created.
            </Message>
            <Button onClick={() => navigate("/login")}>Go to Login</Button>
          </SuccessState>
        </Card>
      </Container>
    );
  }

  return (
    <Container>
      <Card>
        <Header>
          <Logo>BNF Helpdesk</Logo>
          <Title>Set Your Password</Title>
          <Subtitle>Create a secure password for your account</Subtitle>
        </Header>

        {error && (
          <ErrorState style={{ marginBottom: "var(--Space-4)" }}>
            <Message style={{ color: "var(--Color-Status-Error)" }}>{error}</Message>
          </ErrorState>
        )}

        <Form onSubmit={handleSubmit}>
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={formErrors.password}
            leftIcon={<Lock size={18} />}
            placeholder="Enter your password"
          />

          <PasswordRequirements>
            <li>At least 8 characters</li>
            <li>One uppercase letter</li>
            <li>One lowercase letter</li>
            <li>One number</li>
            <li>One special character (@$!%*?&)</li>
          </PasswordRequirements>

          <Input
            label="Confirm Password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={formErrors.confirmPassword}
            leftIcon={<Lock size={18} />}
            placeholder="Confirm your password"
          />

          <Button
            type="submit"
            isLoading={isSubmitting}
            disabled={isSubmitting}
            fullWidth
          >
            Set Password
          </Button>
        </Form>
      </Card>
    </Container>
  );
};

export default SetPassword;
