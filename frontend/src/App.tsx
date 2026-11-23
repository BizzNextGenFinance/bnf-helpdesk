import { Routes, Route } from 'react-router-dom';
import styled from 'styled-components';

function App() {
  return (
    <AppContainer>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppContainer>
  );
}

function HomePage() {
  return (
    <CenteredContainer>
      <div>
        <Title>BNF Helpdesk</Title>
        <Subtitle>AI-First Customer Service Platform</Subtitle>
        <PrimaryButton as="a" href="/login">
          Login
        </PrimaryButton>
      </div>
    </CenteredContainer>
  );
}

function LoginPage() {
  return (
    <CenteredContainer>
      <Card>
        <CardTitle>Login</CardTitle>
        <Form>
          <FormGroup>
            <Label>Email</Label>
            <Input type="email" placeholder="Enter your email" />
          </FormGroup>
          <FormGroup>
            <Label>Password</Label>
            <Input type="password" placeholder="Enter your password" />
          </FormGroup>
          <PrimaryButton type="submit" $fullWidth>
            Sign In
          </PrimaryButton>
        </Form>
      </Card>
    </CenteredContainer>
  );
}

function NotFoundPage() {
  return (
    <CenteredContainer>
      <div>
        <ErrorCode>404</ErrorCode>
        <Subtitle>Page not found</Subtitle>
        <PrimaryButton as="a" href="/">
          Go Home
        </PrimaryButton>
      </div>
    </CenteredContainer>
  );
}

const AppContainer = styled.div`
  min-height: 100vh;
  background: ${({ theme }) => theme.colors.background};
`;

const CenteredContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  text-align: center;
`;

const Title = styled.h1`
  font-size: ${({ theme }) => theme.fontSizes.xxl};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const Subtitle = styled.p`
  color: ${({ theme }) => theme.colors.textSecondary};
  margin-bottom: ${({ theme }) => theme.spacing.xl};
`;

const ErrorCode = styled.h1`
  font-size: 6rem;
  color: ${({ theme }) => theme.colors.border};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

const Card = styled.div`
  background: ${({ theme }) => theme.colors.surface};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  box-shadow: ${({ theme }) => theme.shadows.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  padding: ${({ theme }) => theme.spacing.xl};
  width: 100%;
  max-width: 400px;
`;

const CardTitle = styled.h2`
  font-size: ${({ theme }) => theme.fontSizes.xl};
  text-align: center;
  margin-bottom: ${({ theme }) => theme.spacing.lg};
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
`;

const FormGroup = styled.div`
  text-align: left;
`;

const Label = styled.label`
  display: block;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: 500;
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: ${({ theme }) => theme.spacing.xs};
`;

const Input = styled.input`
  display: block;
  width: 100%;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  font-size: ${({ theme }) => theme.fontSizes.md};

  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.colors.primary};
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  }
`;

const PrimaryButton = styled.button<{ $fullWidth?: boolean }>`
  display: inline-block;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.lg};
  background: ${({ theme }) => theme.colors.primary};
  color: white;
  font-weight: 500;
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  text-decoration: none;
  width: ${({ $fullWidth }) => ($fullWidth ? '100%' : 'auto')};

  &:hover {
    background: ${({ theme }) => theme.colors.primaryHover};
    text-decoration: none;
  }
`;

export default App;
