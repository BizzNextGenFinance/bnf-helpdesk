/**
 * Document Upload Component
 *
 * Drag & drop zone for uploading PDF/DOCX files.
 */

import { useState, useCallback, useRef } from "react";
import styled from "styled-components";
import { Upload, FileText, X } from "lucide-react";
import { useDispatch } from "react-redux";
import { showToast } from "../../common/redux/actions/uiActions";
import knowledgeService from "../../services/knowledge.service";
import Button from "../../common/components/Button";

const ALLOWED_TYPES = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const ALLOWED_EXTENSIONS = [".pdf", ".docx"];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const CATEGORIES = [
    { value: "", label: "Select category (optional)" },
    { value: "FAQ", label: "FAQ" },
    { value: "Policy", label: "Policy" },
    { value: "Product", label: "Product" },
    { value: "Process", label: "Process" },
];

export function DocumentUpload({ onUploadComplete }) {
    const dispatch = useDispatch();
    const [isDragging, setIsDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const fileInputRef = useRef(null);

    const validateFile = (file) => {
        if (!ALLOWED_TYPES.includes(file.type)) {
            const ext = file.name.split(".").pop()?.toLowerCase();
            if (!ALLOWED_EXTENSIONS.includes(`.${ext}`)) {
                dispatch(showToast("Invalid file type. Only PDF and DOCX allowed.", "error"));
                return false;
            }
        }

        if (file.size > MAX_FILE_SIZE) {
            dispatch(showToast("File too large. Maximum 10MB allowed.", "error"));
            return false;
        }

        return true;
    };

    const handleFileSelect = (file) => {
        if (!validateFile(file)) return;

        setSelectedFile(file);
        const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
        setTitle(nameWithoutExt);
    };

    const handleDragOver = useCallback((e) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        setIsDragging(false);

        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFileSelect(files[0]);
        }
    }, []);

    const handleInputChange = (e) => {
        const files = e.target.files;
        if (files.length > 0) {
            handleFileSelect(files[0]);
        }
    };

    const handleUpload = async () => {
        if (!selectedFile || !title.trim()) {
            dispatch(showToast("Please select a file and enter a title.", "error"));
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);

        try {
            const document = await knowledgeService.uploadDocument(
                selectedFile,
                { title: title.trim(), category: category || undefined },
                setUploadProgress
            );

            dispatch(showToast("Document uploaded! Processing started.", "success"));

            setSelectedFile(null);
            setTitle("");
            setCategory("");
            setUploadProgress(0);
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }

            onUploadComplete?.(document);
        } catch (error) {
            const message = error.message || "Upload failed. Please try again.";
            dispatch(showToast(message, "error"));
        } finally {
            setIsUploading(false);
        }
    };

    const handleCancel = () => {
        setSelectedFile(null);
        setTitle("");
        setCategory("");
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    return (
        <UploadContainer>
            {!selectedFile ? (
                <DropZone
                    $isDragging={isDragging}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                >
                    <DropIcon>
                        <Upload size={48} />
                    </DropIcon>
                    <DropText>Drag & drop PDF or DOCX files here</DropText>
                    <DropSubtext>or click to browse</DropSubtext>
                    <BrowseButton>Browse Files</BrowseButton>
                    <FileHint>Max 10MB per file</FileHint>
                    <HiddenInput
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.docx"
                        onChange={handleInputChange}
                    />
                </DropZone>
            ) : (
                <FileForm>
                    <FilePreview>
                        <FileIcon>
                            <FileText size={32} />
                        </FileIcon>
                        <FileInfo>
                            <FileName>{selectedFile.name}</FileName>
                            <FileSize>{formatFileSize(selectedFile.size)}</FileSize>
                        </FileInfo>
                        {!isUploading && (
                            <RemoveButton onClick={handleCancel}>
                                <X size={18} />
                            </RemoveButton>
                        )}
                    </FilePreview>

                    <FormField>
                        <Label>Title *</Label>
                        <Input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Document title"
                            disabled={isUploading}
                            maxLength={255}
                        />
                    </FormField>

                    <FormField>
                        <Label>Category</Label>
                        <Select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            disabled={isUploading}
                        >
                            {CATEGORIES.map((cat) => (
                                <option key={cat.value} value={cat.value}>
                                    {cat.label}
                                </option>
                            ))}
                        </Select>
                    </FormField>

                    {isUploading && (
                        <ProgressContainer>
                            <ProgressBar $progress={uploadProgress} />
                            <ProgressText>{uploadProgress}% uploading...</ProgressText>
                        </ProgressContainer>
                    )}

                    <ButtonRow>
                        <Button
                            variant="secondary"
                            onClick={handleCancel}
                            disabled={isUploading}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleUpload}
                            disabled={isUploading || !title.trim()}
                        >
                            {isUploading ? "Uploading..." : "Upload Document"}
                        </Button>
                    </ButtonRow>
                </FileForm>
            )}
        </UploadContainer>
    );
}

function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const UploadContainer = styled.div`
    margin-bottom: var(--Space-6);
`;

const DropZone = styled.div`
    border: 2px dashed ${({ $isDragging }) => ($isDragging ? "var(--Color-Action-Primary)" : "var(--Color-Border-Default)")};
    border-radius: var(--Radius-LG);
    padding: var(--Space-10);
    text-align: center;
    cursor: pointer;
    transition: all 0.2s;
    background: ${({ $isDragging }) => ($isDragging ? "var(--Color-Background-Root)" : "var(--Color-Background-Default)")};

    &:hover {
        border-color: var(--Color-Action-Primary);
        background: var(--Color-Background-Root);
    }
`;

const DropIcon = styled.div`
    color: var(--Color-Text-Subtle);
    margin-bottom: var(--Space-4);
`;

const DropText = styled.div`
    font-size: var(--Font-Size-MD);
    font-weight: var(--Font-Weight-Medium);
    color: var(--Color-Text-Default);
    margin-bottom: var(--Space-1);
`;

const DropSubtext = styled.div`
    font-size: var(--Font-Size-SM);
    color: var(--Color-Text-Subtle);
    margin-bottom: var(--Space-4);
`;

const BrowseButton = styled.button`
    padding: var(--Space-2) var(--Space-4);
    background: var(--Color-Action-Primary);
    color: var(--Color-Text-Inverse);
    border: none;
    border-radius: var(--Radius-MD);
    cursor: pointer;
    font-size: var(--Font-Size-SM);
    font-weight: var(--Font-Weight-Medium);

    &:hover {
        background: var(--Color-Action-Primary-Hover);
    }
`;

const FileHint = styled.div`
    margin-top: var(--Space-4);
    font-size: var(--Font-Size-XS);
    color: var(--Color-Text-Subtle);
`;

const HiddenInput = styled.input`
    display: none;
`;

const FileForm = styled.div`
    border: 1px solid var(--Color-Border-Default);
    border-radius: var(--Radius-LG);
    padding: var(--Space-5);
    background: var(--Color-Background-Default);
`;

const FilePreview = styled.div`
    display: flex;
    align-items: center;
    gap: var(--Space-3);
    padding: var(--Space-3);
    background: var(--Color-Background-Root);
    border-radius: var(--Radius-MD);
    margin-bottom: var(--Space-4);
`;

const FileIcon = styled.div`
    color: var(--Color-Action-Primary);
`;

const FileInfo = styled.div`
    flex: 1;
`;

const FileName = styled.div`
    font-weight: var(--Font-Weight-Medium);
    color: var(--Color-Text-Default);
`;

const FileSize = styled.div`
    font-size: var(--Font-Size-XS);
    color: var(--Color-Text-Subtle);
`;

const RemoveButton = styled.button`
    background: none;
    border: none;
    color: var(--Color-Text-Subtle);
    cursor: pointer;
    padding: var(--Space-1);
    border-radius: var(--Radius-SM);

    &:hover {
        color: var(--Color-Status-Error);
        background: var(--Color-Status-Error-Light);
    }
`;

const FormField = styled.div`
    margin-bottom: var(--Space-4);
`;

const Label = styled.label`
    display: block;
    font-size: var(--Font-Size-SM);
    font-weight: var(--Font-Weight-Medium);
    color: var(--Color-Text-Default);
    margin-bottom: var(--Space-2);
`;

const Input = styled.input`
    width: 100%;
    padding: var(--Space-3);
    border: 1px solid var(--Color-Border-Default);
    border-radius: var(--Radius-MD);
    font-size: var(--Font-Size-SM);
    background: var(--Color-Background-Default);
    color: var(--Color-Text-Default);

    &:focus {
        outline: none;
        border-color: var(--Color-Action-Primary);
        box-shadow: 0 0 0 3px var(--Color-Action-Primary-Light);
    }

    &:disabled {
        background: var(--Color-Background-Root);
        cursor: not-allowed;
    }
`;

const Select = styled.select`
    width: 100%;
    padding: var(--Space-3);
    border: 1px solid var(--Color-Border-Default);
    border-radius: var(--Radius-MD);
    font-size: var(--Font-Size-SM);
    background: var(--Color-Background-Default);
    color: var(--Color-Text-Default);

    &:focus {
        outline: none;
        border-color: var(--Color-Action-Primary);
    }

    &:disabled {
        background: var(--Color-Background-Root);
        cursor: not-allowed;
    }
`;

const ProgressContainer = styled.div`
    margin-bottom: var(--Space-4);
`;

const ProgressBar = styled.div`
    height: 8px;
    background: var(--Color-Border-Default);
    border-radius: var(--Radius-Full);
    overflow: hidden;
    margin-bottom: var(--Space-1);

    &::after {
        content: "";
        display: block;
        height: 100%;
        width: ${({ $progress }) => $progress}%;
        background: var(--Color-Action-Primary);
        transition: width 0.3s ease;
    }
`;

const ProgressText = styled.div`
    font-size: var(--Font-Size-XS);
    color: var(--Color-Text-Subtle);
    text-align: center;
`;

const ButtonRow = styled.div`
    display: flex;
    gap: var(--Space-3);
    justify-content: flex-end;
`;

export default DocumentUpload;
