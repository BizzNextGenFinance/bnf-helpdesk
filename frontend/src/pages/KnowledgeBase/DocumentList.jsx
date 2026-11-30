/**
 * Document List Component
 *
 * Displays list of documents with status, actions, and filtering.
 */

import { useState, useEffect, useCallback } from "react";
import styled from "styled-components";
import { RefreshCw, Trash2, RotateCcw, FolderOpen } from "lucide-react";
import { useDispatch } from "react-redux";
import { showToast } from "../../common/redux/actions/uiActions";
import knowledgeService from "../../services/knowledge.service";
import DocumentStatusBadge from "./DocumentStatusBadge";
import Button from "../../common/components/Button";

const CATEGORIES = [
    { value: "", label: "All Categories" },
    { value: "FAQ", label: "FAQ" },
    { value: "Policy", label: "Policy" },
    { value: "Product", label: "Product" },
    { value: "Process", label: "Process" },
];

const STATUSES = [
    { value: "", label: "All Statuses" },
    { value: "PENDING", label: "Pending" },
    { value: "PROCESSING", label: "Processing" },
    { value: "COMPLETED", label: "Completed" },
    { value: "FAILED", label: "Failed" },
];

export function DocumentList({ refreshTrigger }) {
    const dispatch = useDispatch();
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
    const [filters, setFilters] = useState({ status: "", category: "" });

    const fetchDocuments = useCallback(async () => {
        setLoading(true);
        try {
            const result = await knowledgeService.getDocuments({
                ...filters,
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
    }, [fetchDocuments, refreshTrigger]);

    const handleDelete = async (id, title) => {
        if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) {
            return;
        }

        try {
            await knowledgeService.deleteDocument(id);
            dispatch(showToast("Document deleted", "success"));
            fetchDocuments();
        } catch (error) {
            dispatch(showToast("Failed to delete document", "error"));
        }
    };

    const handleRetry = async (id) => {
        try {
            await knowledgeService.retryDocument(id);
            dispatch(showToast("Retry initiated", "success"));
            fetchDocuments();
        } catch (error) {
            dispatch(showToast("Failed to retry document", "error"));
        }
    };

    const handleStatusChange = (documentId, newStatus) => {
        setDocuments((prev) =>
            prev.map((doc) =>
                doc.id === documentId
                    ? { ...doc, status: newStatus.status, chunkCount: newStatus.chunkCount }
                    : doc
            )
        );
    };

    const handleFilterChange = (key, value) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        setPagination((prev) => ({ ...prev, page: 1 }));
    };

    return (
        <Container>
            <Filters>
                <FilterGroup>
                    <FilterLabel>Status:</FilterLabel>
                    <FilterSelect
                        value={filters.status}
                        onChange={(e) => handleFilterChange("status", e.target.value)}
                    >
                        {STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                                {s.label}
                            </option>
                        ))}
                    </FilterSelect>
                </FilterGroup>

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
                    <EmptyText>No documents found</EmptyText>
                    <EmptyHint>Upload your first document above</EmptyHint>
                </EmptyState>
            ) : (
                <>
                    <Table>
                        <thead>
                            <tr>
                                <Th>Title</Th>
                                <Th>Category</Th>
                                <Th>Status</Th>
                                <Th>Chunks</Th>
                                <Th>Uploaded</Th>
                                <Th>Actions</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {documents.map((doc) => (
                                <Tr key={doc.id}>
                                    <Td>
                                        <DocTitle>{doc.title}</DocTitle>
                                        <DocFilename>{doc.originalFilename}</DocFilename>
                                    </Td>
                                    <Td>
                                        {doc.category ? (
                                            <CategoryBadge>{doc.category}</CategoryBadge>
                                        ) : (
                                            <NoCategory>-</NoCategory>
                                        )}
                                    </Td>
                                    <Td>
                                        <DocumentStatusBadge
                                            documentId={doc.id}
                                            initialStatus={doc.status}
                                            onStatusChange={(status) =>
                                                handleStatusChange(doc.id, status)
                                            }
                                        />
                                    </Td>
                                    <Td>
                                        {doc.chunkCount != null ? doc.chunkCount : "-"}
                                    </Td>
                                    <Td>
                                        <DateText>
                                            {new Date(doc.createdAt).toLocaleDateString()}
                                        </DateText>
                                    </Td>
                                    <Td>
                                        <Actions>
                                            {doc.status === "FAILED" && (
                                                <ActionButton
                                                    onClick={() => handleRetry(doc.id)}
                                                    title="Retry"
                                                >
                                                    <RotateCcw size={16} />
                                                </ActionButton>
                                            )}
                                            <ActionButton
                                                onClick={() => handleDelete(doc.id, doc.title)}
                                                title="Delete"
                                                $danger
                                            >
                                                <Trash2 size={16} />
                                            </ActionButton>
                                        </Actions>
                                    </Td>
                                </Tr>
                            ))}
                        </tbody>
                    </Table>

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
        </Container>
    );
}

const Container = styled.div``;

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

const Table = styled.table`
    width: 100%;
    border-collapse: collapse;
`;

const Th = styled.th`
    text-align: left;
    padding: var(--Space-3);
    font-size: var(--Font-Size-XS);
    font-weight: var(--Font-Weight-Semibold);
    color: var(--Color-Text-Subtle);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    border-bottom: 2px solid var(--Color-Border-Default);
`;

const Tr = styled.tr`
    &:hover {
        background: var(--Color-Background-Root);
    }
`;

const Td = styled.td`
    padding: var(--Space-3);
    border-bottom: 1px solid var(--Color-Border-Default);
    vertical-align: middle;
`;

const DocTitle = styled.div`
    font-weight: var(--Font-Weight-Medium);
    color: var(--Color-Text-Default);
`;

const DocFilename = styled.div`
    font-size: var(--Font-Size-XS);
    color: var(--Color-Text-Subtle);
    margin-top: var(--Space-1);
`;

const CategoryBadge = styled.span`
    padding: var(--Space-1) var(--Space-2);
    background: var(--Color-Background-Root);
    border-radius: var(--Radius-SM);
    font-size: var(--Font-Size-XS);
    color: var(--Color-Text-Default);
`;

const NoCategory = styled.span`
    color: var(--Color-Text-Subtle);
`;

const DateText = styled.span`
    font-size: var(--Font-Size-SM);
    color: var(--Color-Text-Subtle);
`;

const Actions = styled.div`
    display: flex;
    gap: var(--Space-2);
`;

const ActionButton = styled.button`
    padding: var(--Space-2);
    background: ${({ $danger }) =>
        $danger ? "var(--Color-Status-Error-Light)" : "var(--Color-Background-Root)"};
    border: none;
    border-radius: var(--Radius-SM);
    cursor: pointer;
    color: ${({ $danger }) =>
        $danger ? "var(--Color-Status-Error)" : "var(--Color-Text-Subtle)"};

    &:hover {
        background: ${({ $danger }) =>
            $danger ? "var(--Color-Status-Error)" : "var(--Color-Border-Default)"};
        color: ${({ $danger }) =>
            $danger ? "var(--Color-Text-Inverse)" : "var(--Color-Text-Default)"};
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

export default DocumentList;
