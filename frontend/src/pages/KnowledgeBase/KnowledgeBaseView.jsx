/**
 * Knowledge Base View Component (Read-Only)
 *
 * For Agents and GRO to view and download knowledge base documents.
 * No upload, delete, or retry capabilities.
 */

import { useState, useEffect, useCallback } from "react";
import styled from "styled-components";
import { RefreshCw, Download, FileText, FolderOpen, ExternalLink } from "lucide-react";
import { useDispatch } from "react-redux";
import { showToast } from "../../common/redux/actions/uiActions";
import knowledgeService from "../../services/knowledge.service";
import DocumentStatusBadge from "./DocumentStatusBadge";
import Button from "../../common/components/Button";
import { H2, Body2 } from "../../common/components/global-styled-components";

const CATEGORIES = [
    { value: "", label: "All Categories" },
    { value: "FAQ", label: "FAQ" },
    { value: "Policy", label: "Policy" },
    { value: "Product", label: "Product" },
    { value: "Process", label: "Process" },
];

export function KnowledgeBaseView() {
    const dispatch = useDispatch();
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(null);
    const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
    const [filters, setFilters] = useState({ category: "" });

    const fetchDocuments = useCallback(async () => {
        setLoading(true);
        try {
            const result = await knowledgeService.getDocuments({
                ...filters,
                status: "COMPLETED", // Only show completed documents to agents
                page: pagination.page,
                limit: 10,
            });
            setDocuments(result.data || []);
            setPagination((prev) => ({
                ...prev,
                totalPages: result.pagination?.totalPages || 1,
                total: result.pagination?.total || 0,
            }));
        } catch (error) {
            dispatch(showToast("Failed to load documents", "error"));
        } finally {
            setLoading(false);
        }
    }, [filters, pagination.page, dispatch]);

    useEffect(() => {
        fetchDocuments();
    }, [fetchDocuments]);

    const handleDownload = async (doc) => {
        setDownloading(doc.id);
        try {
            const { url, filename } = await knowledgeService.getDownloadUrl(doc.id);

            // Open in new tab for PDFs, download for others
            if (doc.fileType === "PDF") {
                window.open(url, "_blank");
            } else {
                // Create a temporary link to trigger download
                const link = document.createElement("a");
                link.href = url;
                link.download = filename;
                link.target = "_blank";
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }
        } catch (error) {
            dispatch(showToast("Failed to download document", "error"));
        } finally {
            setDownloading(null);
        }
    };

    const handleFilterChange = (key, value) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        setPagination((prev) => ({ ...prev, page: 1 }));
    };

    return (
        <PageContainer>
            <PageHeader>
                <Title>Knowledge Base</Title>
                <Subtitle>
                    Reference documents for case resolution
                </Subtitle>
            </PageHeader>

            <Section>
                <Filters>
                    <FilterGroup>
                        <FilterLabel>Category:</FilterLabel>
                        <FilterSelect
                            value={filters.category}
                            onChange={(e) => handleFilterChange("category", e.target.value)}
                        >
                            {CATEGORIES.map((c) => (
                                <option key={c.value} value={c.value}>
                                    {c.label}
                                </option>
                            ))}
                        </FilterSelect>
                    </FilterGroup>

                    <RefreshButton onClick={fetchDocuments} disabled={loading}>
                        <RefreshCw size={16} />
                        Refresh
                    </RefreshButton>
                </Filters>

                {loading ? (
                    <LoadingState>Loading documents...</LoadingState>
                ) : documents.length === 0 ? (
                    <EmptyState>
                        <EmptyIcon>
                            <FolderOpen size={48} />
                        </EmptyIcon>
                        <EmptyText>No documents available</EmptyText>
                        <EmptyHint>
                            {filters.category
                                ? "Try selecting a different category"
                                : "Documents will appear here once uploaded by admin"
                            }
                        </EmptyHint>
                    </EmptyState>
                ) : (
                    <>
                        <DocumentGrid>
                            {documents.map((doc) => (
                                <DocumentCard key={doc.id}>
                                    <DocumentIcon>
                                        <FileText size={32} />
                                    </DocumentIcon>
                                    <DocumentInfo>
                                        <DocumentTitle>{doc.title}</DocumentTitle>
                                        <DocumentMeta>
                                            {doc.category && (
                                                <CategoryBadge>{doc.category}</CategoryBadge>
                                            )}
                                            <span>{doc.originalFilename}</span>
                                        </DocumentMeta>
                                        <DocumentDate>
                                            Added {new Date(doc.createdAt).toLocaleDateString()}
                                        </DocumentDate>
                                    </DocumentInfo>
                                    <DocumentActions>
                                        <ActionButton
                                            onClick={() => handleDownload(doc)}
                                            disabled={downloading === doc.id}
                                            title={doc.fileType === "PDF" ? "View PDF" : "Download"}
                                        >
                                            {downloading === doc.id ? (
                                                <Spinner />
                                            ) : doc.fileType === "PDF" ? (
                                                <ExternalLink size={18} />
                                            ) : (
                                                <Download size={18} />
                                            )}
                                            {doc.fileType === "PDF" ? "View" : "Download"}
                                        </ActionButton>
                                    </DocumentActions>
                                </DocumentCard>
                            ))}
                        </DocumentGrid>

                        <PaginationContainer>
                            <PaginationInfo>
                                Showing {documents.length} of {pagination.total} documents
                            </PaginationInfo>
                            <PaginationButtons>
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() =>
                                        setPagination((p) => ({ ...p, page: p.page - 1 }))
                                    }
                                    disabled={pagination.page <= 1}
                                >
                                    Previous
                                </Button>
                                <PageIndicator>
                                    Page {pagination.page} of {pagination.totalPages}
                                </PageIndicator>
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() =>
                                        setPagination((p) => ({ ...p, page: p.page + 1 }))
                                    }
                                    disabled={pagination.page >= pagination.totalPages}
                                >
                                    Next
                                </Button>
                            </PaginationButtons>
                        </PaginationContainer>
                    </>
                )}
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
`;

const Filters = styled.div`
    display: flex;
    gap: var(--Space-4);
    align-items: center;
    margin-bottom: var(--Space-4);
    padding: var(--Space-3) var(--Space-4);
    background: var(--Color-Background-Root);
    border-radius: var(--Radius-MD);
`;

const FilterGroup = styled.div`
    display: flex;
    align-items: center;
    gap: var(--Space-2);
`;

const FilterLabel = styled.span`
    font-size: var(--Font-Size-SM);
    color: var(--Color-Text-Subtle);
`;

const FilterSelect = styled.select`
    padding: var(--Space-2) var(--Space-3);
    border: 1px solid var(--Color-Border-Default);
    border-radius: var(--Radius-MD);
    font-size: var(--Font-Size-SM);
    background: var(--Color-Background-Default);
    color: var(--Color-Text-Default);
`;

const RefreshButton = styled.button`
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: var(--Space-2);
    padding: var(--Space-2) var(--Space-3);
    background: var(--Color-Background-Default);
    border: 1px solid var(--Color-Border-Default);
    border-radius: var(--Radius-MD);
    font-size: var(--Font-Size-SM);
    color: var(--Color-Text-Default);
    cursor: pointer;

    &:hover:not(:disabled) {
        background: var(--Color-Background-Root);
    }

    &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
`;

const LoadingState = styled.div`
    text-align: center;
    padding: var(--Space-10);
    color: var(--Color-Text-Subtle);
`;

const EmptyState = styled.div`
    text-align: center;
    padding: var(--Space-12) var(--Space-6);
    background: var(--Color-Background-Root);
    border-radius: var(--Radius-LG);
`;

const EmptyIcon = styled.div`
    color: var(--Color-Text-Subtle);
    margin-bottom: var(--Space-4);
`;

const EmptyText = styled.div`
    font-size: var(--Font-Size-MD);
    font-weight: var(--Font-Weight-Medium);
    color: var(--Color-Text-Default);
`;

const EmptyHint = styled.div`
    font-size: var(--Font-Size-SM);
    color: var(--Color-Text-Subtle);
    margin-top: var(--Space-1);
`;

const DocumentGrid = styled.div`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
    gap: var(--Space-4);
`;

const DocumentCard = styled.div`
    display: flex;
    align-items: center;
    gap: var(--Space-3);
    padding: var(--Space-4);
    background: var(--Color-Background-Root);
    border: 1px solid var(--Color-Border-Default);
    border-radius: var(--Radius-MD);
    transition: border-color 0.2s, box-shadow 0.2s;
    min-height: 80px;

    &:hover {
        border-color: var(--Color-Border-Hover);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
    }
`;

const DocumentIcon = styled.div`
    flex-shrink: 0;
    width: 48px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--Color-Action-Primary-Light);
    color: var(--Color-Action-Primary);
    border-radius: var(--Radius-MD);
`;

const DocumentInfo = styled.div`
    flex: 1;
    min-width: 0;
    overflow: hidden;
`;

const DocumentTitle = styled.div`
    font-weight: var(--Font-Weight-Medium);
    color: var(--Color-Text-Default);
    margin-bottom: var(--Space-1);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
`;

const DocumentMeta = styled.div`
    display: flex;
    align-items: center;
    gap: var(--Space-2);
    font-size: var(--Font-Size-XS);
    color: var(--Color-Text-Subtle);
    margin-bottom: var(--Space-1);

    span {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
`;

const CategoryBadge = styled.span`
    padding: var(--Space-1) var(--Space-2);
    background: var(--Color-Background-Default);
    border-radius: var(--Radius-SM);
    font-size: var(--Font-Size-XS);
    color: var(--Color-Text-Default);
    flex-shrink: 0;
`;

const DocumentDate = styled.div`
    font-size: var(--Font-Size-XS);
    color: var(--Color-Text-Subtle);
`;

const DocumentActions = styled.div`
    flex-shrink: 0;
    margin-left: auto;
`;

const ActionButton = styled.button`
    display: flex;
    align-items: center;
    gap: var(--Space-2);
    padding: var(--Space-2) var(--Space-4);
    background: var(--Color-Action-Primary);
    color: var(--Color-Text-Inverse);
    border: none;
    border-radius: var(--Radius-MD);
    font-size: var(--Font-Size-SM);
    font-weight: var(--Font-Weight-Medium);
    cursor: pointer;
    transition: background 0.2s;
    white-space: nowrap;

    &:hover:not(:disabled) {
        background: var(--Color-Action-Primary-Hover);
    }

    &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
    }
`;

const Spinner = styled.div`
    width: 18px;
    height: 18px;
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-top-color: white;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;

    @keyframes spin {
        to {
            transform: rotate(360deg);
        }
    }
`;

const PaginationContainer = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: var(--Space-4);
    padding-top: var(--Space-4);
    border-top: 1px solid var(--Color-Border-Default);
`;

const PaginationInfo = styled.span`
    font-size: var(--Font-Size-SM);
    color: var(--Color-Text-Subtle);
`;

const PaginationButtons = styled.div`
    display: flex;
    align-items: center;
    gap: var(--Space-3);
`;

const PageIndicator = styled.span`
    font-size: var(--Font-Size-SM);
    color: var(--Color-Text-Default);
`;

export default KnowledgeBaseView;
