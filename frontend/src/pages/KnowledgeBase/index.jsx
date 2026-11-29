/**
 * Knowledge Base Admin Page
 *
 * Main page for managing knowledge base documents.
 */

import { useState } from "react";
import styled from "styled-components";
import { H2, Body2 } from "../../common/components/global-styled-components";
import DocumentUpload from "./DocumentUpload";
import DocumentList from "./DocumentList";

export function KnowledgeBase() {
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const handleUploadComplete = () => {
        setRefreshTrigger((prev) => prev + 1);
    };

    return (
        <PageContainer>
            <PageHeader>
                <Title>Knowledge Base</Title>
                <Subtitle>
                    Upload and manage documents for the AI assistant
                </Subtitle>
            </PageHeader>

            <Section>
                <SectionTitle>Upload Document</SectionTitle>
                <DocumentUpload onUploadComplete={handleUploadComplete} />
            </Section>

            <Section>
                <SectionTitle>Documents</SectionTitle>
                <DocumentList refreshTrigger={refreshTrigger} />
            </Section>
        </PageContainer>
    );
}

const PageContainer = styled.div`
    max-width: 1200px;
`;

const PageHeader = styled.div`
    margin-bottom: var(--Space-8);
`;

const Title = styled(H2)`
    margin: 0 0 var(--Space-2) 0;
`;

const Subtitle = styled(Body2)`
    color: var(--Color-Text-Subtle);
    margin: 0;
`;

const Section = styled.section`
    background: var(--Color-Background-Default);
    border: 1px solid var(--Color-Border-Default);
    border-radius: var(--Radius-LG);
    padding: var(--Space-6);
    margin-bottom: var(--Space-6);
`;

const SectionTitle = styled.h3`
    font-size: var(--Font-Size-MD);
    font-weight: var(--Font-Weight-Semibold);
    color: var(--Color-Text-Default);
    margin: 0 0 var(--Space-4) 0;
`;

export default KnowledgeBase;
