import styled from "styled-components";

const PageWrapper = styled.div`
  min-height: 100vh;
  background: var(--Color-Background-Root, #f8fafc);
  padding: var(--Space-6, 24px);
`;

const Container = styled.div`
  max-width: 800px;
  margin: 0 auto;
  background: var(--Color-Background-Default, #ffffff);
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  padding: var(--Space-8, 32px);
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: var(--Space-8, 32px);
  padding-bottom: var(--Space-6, 24px);
  border-bottom: 1px solid var(--Color-Border-Default, #e2e8f0);
`;

const LogoText = styled.h1`
  font-size: 24px;
  font-weight: 700;
  color: #d4a017;
  margin: 0 0 var(--Space-2, 8px) 0;
`;

const Title = styled.h2`
  font-size: 28px;
  font-weight: 700;
  color: var(--Color-Text-Default, #1e293b);
  margin: 0 0 var(--Space-2, 8px) 0;
`;

const LastUpdated = styled.p`
  font-size: 14px;
  color: var(--Color-Text-Subtle, #64748b);
  margin: 0;
`;

const Section = styled.section`
  margin-bottom: var(--Space-6, 24px);
`;

const SectionTitle = styled.h3`
  font-size: 18px;
  font-weight: 600;
  color: #d4a017;
  margin: 0 0 var(--Space-3, 12px) 0;
`;

const Paragraph = styled.p`
  font-size: 15px;
  line-height: 1.7;
  color: var(--Color-Text-Subtle, #475569);
  margin: 0 0 var(--Space-3, 12px) 0;
`;

const List = styled.ul`
  margin: var(--Space-3, 12px) 0;
  padding-left: var(--Space-6, 24px);
`;

const ListItem = styled.li`
  font-size: 15px;
  line-height: 1.7;
  color: var(--Color-Text-Subtle, #475569);
  margin-bottom: var(--Space-2, 8px);
`;

const SubList = styled.ul`
  margin: var(--Space-2, 8px) 0;
  padding-left: var(--Space-5, 20px);
  list-style-type: disc;
`;

const ContactInfo = styled.div`
  background: var(--Color-Background-Subtle, #f1f5f9);
  border-radius: 8px;
  padding: var(--Space-4, 16px);
  margin-top: var(--Space-4, 16px);
`;

const ContactText = styled.p`
  font-size: 14px;
  color: var(--Color-Text-Subtle, #475569);
  margin: 0;
  line-height: 1.8;
`;

const Footer = styled.div`
  text-align: center;
  margin-top: var(--Space-8, 32px);
  padding-top: var(--Space-6, 24px);
  border-top: 1px solid var(--Color-Border-Default, #e2e8f0);
`;

const FooterText = styled.p`
  font-size: 14px;
  color: var(--Color-Text-Subtle, #64748b);
  margin: 0;
`;

const Disclaimer = styled.p`
  font-size: 12px;
  font-style: italic;
  color: var(--Color-Text-Subtle, #64748b);
  margin-top: var(--Space-4, 16px);
  text-align: center;
`;

const PrivacyPolicy = () => {
  return (
    <PageWrapper>
      <Container>
        <Header>
          <LogoText>Business NextGen Finance Private Limited (BNF)</LogoText>
          <Title>Website Privacy Policy</Title>
          <LastUpdated>September 2025</LastUpdated>
        </Header>

        <Section>
          <SectionTitle>Introduction</SectionTitle>
          <Paragraph>
            Business NextGen Finance Private Limited ("BNF", "we", "our", "us") respects your trust and is committed to safeguarding your personal information. This Privacy Policy explains how we collect, use, store, and protect your information when you use our website, mobile application, or services.
          </Paragraph>
          <Paragraph>
            By accessing our website or using our services, you agree to this Privacy Policy. If you do not agree, please discontinue use.
          </Paragraph>
        </Section>

        <Section>
          <SectionTitle>Information We Collect</SectionTitle>
          <List>
            <ListItem>
              <strong>Personal Information you provide:</strong> Name, contact details, PAN, Aadhaar (if you choose to share for KYC), banking/financial data, or documents submitted during registration, loan application, or service use.
            </ListItem>
            <ListItem>
              <strong>Automatically collected data:</strong> IP address, device identifiers, browser type, cookies, and usage patterns when you access our website/app.
            </ListItem>
            <ListItem>
              <strong>From third parties:</strong> Credit bureau reports, account aggregators, or service partners, as required to deliver financial services.
            </ListItem>
          </List>
        </Section>

        <Section>
          <SectionTitle>How We Use Your Information</SectionTitle>
          <List>
            <ListItem>Verifying your identity (KYC, fraud prevention, regulatory compliance).</ListItem>
            <ListItem>Assessing your eligibility for financial products.</ListItem>
            <ListItem>Providing services, updates, and support.</ListItem>
            <ListItem>Improving our website, app, and user experience.</ListItem>
            <ListItem>Meeting legal and regulatory obligations under RBI and Indian privacy laws.</ListItem>
            <ListItem>BNF will not process your information for purposes other than those stated above unless fresh consent is obtained, wherever legally required.</ListItem>
          </List>
        </Section>

        <Section>
          <SectionTitle>Data Security</SectionTitle>
          <Paragraph>
            We maintain strong technical and organizational controls to protect your information against unauthorized access, loss, or misuse. Measures include:
          </Paragraph>
          <List>
            <ListItem>Access controls and authentication.</ListItem>
            <ListItem>Encryption of sensitive data in storage and transmission.</ListItem>
            <ListItem>Firewalls, antivirus protection, and monitoring against malware.</ListItem>
            <ListItem>Regular audits, reviews, and incident response procedures.</ListItem>
            <ListItem>BNF follow ISO 27001 or equivalent reasonable security practices as required under the SPDI Rules.</ListItem>
          </List>
          <Paragraph>
            Your information is accessed strictly on a need-to-know basis by authorized personnel only.
          </Paragraph>
        </Section>

        <Section>
          <SectionTitle>Sharing of Information</SectionTitle>
          <Paragraph>
            We do not sell your personal data. However, we may share it with:
          </Paragraph>
          <List>
            <ListItem>Regulatory bodies (e.g., RBI, credit bureaus) as required by law.</ListItem>
            <ListItem>Service providers and partners (account aggregators, IT vendors, collection partners) who support our services, subject to strict contractual obligations to maintain the same level of data protection as required under applicable law and the SPDI Rules.</ListItem>
            <ListItem>Legal or enforcement authorities, if mandated under applicable law.</ListItem>
          </List>
          <Paragraph>
            Sensitive personal information (such as financial data, Aadhaar, biometric data, passwords, etc.) is not shared with third parties without your prior consent, except where:
          </Paragraph>
          <List>
            <ListItem>(i) such disclosure is agreed under a valid contract;</ListItem>
            <ListItem>(ii) required under law; or</ListItem>
            <ListItem>(iii) made to a government agency based on a written request specifying purpose.</ListItem>
          </List>
        </Section>

        <Section>
          <SectionTitle>Data Retention</SectionTitle>
          <Paragraph>
            We retain your personal information only for as long as required:
          </Paragraph>
          <List>
            <ListItem>To fulfill the purpose, it was collected for.</ListItem>
            <ListItem>To comply with statutory and regulatory requirements.</ListItem>
            <ListItem>To resolve disputes and enforce agreements.</ListItem>
          </List>
          <Paragraph>
            Once retention periods expire, data is securely deleted or anonymized.
          </Paragraph>
        </Section>

        <Section>
          <SectionTitle>Your Rights</SectionTitle>
          <Paragraph>You have the right to:</Paragraph>
          <List>
            <ListItem>Access and review your personal information.</ListItem>
            <ListItem>Request corrections or updates to inaccurate data.</ListItem>
            <ListItem>Withdraw consent for processing (subject to legal or contractual restrictions).</ListItem>
            <ListItem>Raise concerns on misuse or breaches.</ListItem>
            <ListItem>If you choose not to provide certain information or withdraw consent, some services may become unavailable or discontinued as required under law.</ListItem>
          </List>
          <Paragraph>
            Requests can be raised with our Grievance Officer.
          </Paragraph>
        </Section>

        <Section>
          <SectionTitle>Cookies & Tracking</SectionTitle>
          <Paragraph>
            We use cookies and similar technologies to enhance user experience, analyze traffic, and personalize content. You can manage cookie preferences through your browser settings.
          </Paragraph>
        </Section>

        <Section>
          <SectionTitle>Third-Party Links</SectionTitle>
          <Paragraph>
            Our website/app may link to external sites. We are not responsible for the privacy practices or content of such third-party platforms.
          </Paragraph>
        </Section>

        <Section>
          <SectionTitle>User Obligations</SectionTitle>
          <Paragraph>
            You agree to provide accurate, complete, and lawful information and not submit any misleading or wrongful data.
          </Paragraph>
        </Section>

        <Section>
          <SectionTitle>Policy Updates</SectionTitle>
          <Paragraph>
            We may update this Privacy Policy from time to time. The latest version will always be available on our website with the "Effective Date."
          </Paragraph>
        </Section>

        <Section>
          <SectionTitle>Contact Us</SectionTitle>
          <Paragraph>
            For queries, complaints, or requests regarding this policy, please contact:
          </Paragraph>
          <ContactInfo>
            <ContactText>
              <strong>Grievance Officer</strong><br />
              Business NextGen Finance Private Limited (BNF)<br />
              305, Samarpan Complex, New Link Road,<br />
              Chakala, Andheri East, Mumbai – 40009<br /><br />
              <strong>Toll-Free Number:</strong> 1800 267 4888<br />
              <strong>Email ID:</strong> management.bnfl@bnfl.com
            </ContactText>
          </ContactInfo>
        </Section>

        <Footer>
          <FooterText>
            © {new Date().getFullYear()} Business NextGen Finance Private Limited. All rights reserved.
          </FooterText>
          <Disclaimer>
            Disclaimer: No part of this document may be reproduced, stored in a retrieval system, or transmitted in any form or by any means, electronic, mechanical, recording, photocopying or otherwise outside of Business NextGen Finance Pvt. Ltd. (BNF) without the prior permission of BNF.
          </Disclaimer>
        </Footer>
      </Container>
    </PageWrapper>
  );
};

export default PrivacyPolicy;
