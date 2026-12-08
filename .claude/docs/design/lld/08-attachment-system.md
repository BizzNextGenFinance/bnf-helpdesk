# Low-Level Design: Multi-Channel Attachment System

## Overview

This document provides the detailed low-level design for the multi-channel attachment system, covering database schema, API contracts, service interfaces, and implementation specifications.

**Version:** 1.0  
**Status:** Draft  
**Last Updated:** 2026-12-03  
**Related HLD:** `hld/10-attachment-system-hld.md`

**Scope:**
- Storage (S3/Local)
- Multi-channel upload (Web Chat, Email, Agent Portal)
- Access control

**Deferred to Future:**
- Virus scanning (ClamAV/S3 Malware Protection)

---

## 1. Database Schema

### 1.1 New Enums

```sql
-- Uploader type (extends beyond users table)
CREATE TYPE uploader_type AS ENUM (
    'CUSTOMER',
    'AGENT',
    'SYSTEM'
);

-- Note: Virus scan status enum deferred to future implementation
```

### 1.2 Enhanced Attachments Table

```sql
-- Migration: Add new columns to attachments table
ALTER TABLE attachments 
    ADD COLUMN IF NOT EXISTS source_channel VARCHAR(50) DEFAULT 'EMPLOYEE_PORTAL',
    ADD COLUMN IF NOT EXISTS s3_bucket VARCHAR(100),
    ADD COLUMN IF NOT EXISTS s3_key VARCHAR(500),
    ADD COLUMN IF NOT EXISTS uploaded_by_type VARCHAR(20) DEFAULT 'AGENT',
    ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

-- Add constraints
ALTER TABLE attachments 
    ADD CONSTRAINT chk_uploaded_by_type 
    CHECK (uploaded_by_type IN ('CUSTOMER', 'AGENT', 'SYSTEM'));

ALTER TABLE attachments 
    ADD CONSTRAINT chk_source_channel 
    CHECK (source_channel IN ('WEB_CHAT', 'WHATSAPP', 'EMAIL', 'EMPLOYEE_PORTAL'));

-- New indexes
CREATE INDEX IF NOT EXISTS idx_attachments_source_channel 
    ON attachments(source_channel);

CREATE INDEX IF NOT EXISTS idx_attachments_not_deleted 
    ON attachments(case_id) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_attachments_message 
    ON attachments(message_id) WHERE message_id IS NOT NULL;
```

### 1.3 Full Table Definition (Reference)

```sql
CREATE TABLE attachments (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id             UUID REFERENCES cases(id),
    message_id          UUID REFERENCES messages(id),
    
    -- File information
    file_name           VARCHAR(255) NOT NULL,      -- UUID-based stored name
    original_name       VARCHAR(255) NOT NULL,      -- User-provided name
    mime_type           VARCHAR(100) NOT NULL,
    size_bytes          INTEGER NOT NULL,
    
    -- Storage location (S3 or local)
    storage_url         VARCHAR(500) NOT NULL,      -- Full path or S3 URL
    s3_bucket           VARCHAR(100),               -- S3 bucket name (null for local)
    s3_key              VARCHAR(500),               -- S3 object key (null for local)
    
    -- Source and uploader
    source_channel      VARCHAR(50) NOT NULL DEFAULT 'EMPLOYEE_PORTAL',
    uploaded_by_type    VARCHAR(20) NOT NULL DEFAULT 'AGENT',
    uploaded_by         UUID REFERENCES users(id),  -- NULL if customer
    
    -- Timestamps
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMP WITH TIME ZONE,   -- Soft delete
    
    -- Constraints
    CONSTRAINT chk_file_size CHECK (size_bytes > 0 AND size_bytes <= 5242880),
    CONSTRAINT chk_has_storage CHECK (storage_url IS NOT NULL OR s3_key IS NOT NULL)
);
```

### 1.4 Sequelize Migration

```typescript
// migrations/YYYYMMDDHHMMSS-enhance-attachments-table.ts
import { QueryInterface, DataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
    // Add new columns
    await queryInterface.addColumn('attachments', 'source_channel', {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: 'EMPLOYEE_PORTAL',
    });

    await queryInterface.addColumn('attachments', 's3_bucket', {
        type: DataTypes.STRING(100),
        allowNull: true,
    });

    await queryInterface.addColumn('attachments', 's3_key', {
        type: DataTypes.STRING(500),
        allowNull: true,
    });

    await queryInterface.addColumn('attachments', 'uploaded_by_type', {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'AGENT',
    });

    await queryInterface.addColumn('attachments', 'deleted_at', {
        type: DataTypes.DATE,
        allowNull: true,
    });

    // Add indexes
    await queryInterface.addIndex('attachments', ['source_channel'], {
        name: 'idx_attachments_source_channel',
    });
}

export async function down(queryInterface: QueryInterface): Promise<void> {
    await queryInterface.removeColumn('attachments', 'source_channel');
    await queryInterface.removeColumn('attachments', 's3_bucket');
    await queryInterface.removeColumn('attachments', 's3_key');
    await queryInterface.removeColumn('attachments', 'uploaded_by_type');
    await queryInterface.removeColumn('attachments', 'deleted_at');
}
```

---

## 2. TypeScript Types & Interfaces

### 2.1 Enums

```typescript
// src/app/models/enums/attachment.ts

export enum UploaderType {
    CUSTOMER = 'CUSTOMER',
    AGENT = 'AGENT',
    SYSTEM = 'SYSTEM',
}

export enum AttachmentSourceChannel {
    WEB_CHAT = 'WEB_CHAT',
    WHATSAPP = 'WHATSAPP',
    EMAIL = 'EMAIL',
    EMPLOYEE_PORTAL = 'EMPLOYEE_PORTAL',
}
```

### 2.2 Model Attributes

```typescript
// src/app/models/Attachment.ts (updated)

export interface AttachmentAttributes {
    id: string;
    caseId: string | null;
    messageId: string | null;
    
    // File info
    fileName: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    
    // Storage
    storageUrl: string;
    s3Bucket: string | null;
    s3Key: string | null;
    
    // Source
    sourceChannel: AttachmentSourceChannel;
    uploadedByType: UploaderType;
    uploadedBy: string | null;
    
    // Timestamps
    createdAt: Date;
    deletedAt: Date | null;
}
```

### 2.3 DTOs

```typescript
// src/app/types/attachment.ts

// === INPUT DTOs ===

export interface AttachmentUploadInput {
    file: Buffer;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
}

export interface AttachmentIngestionInput extends AttachmentUploadInput {
    // Context
    channel: AttachmentSourceChannel;
    conversationId?: string;
    messageId?: string;
    caseId?: string;
    
    // Uploader
    uploadedByType: UploaderType;
    uploadedById?: string;
}

export interface CustomerAttachmentInput {
    file: string;       // Base64 encoded
    fileName: string;
    mimeType: string;
}

// === OUTPUT DTOs ===

export interface AttachmentResponse {
    id: string;
    fileName: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    downloadUrl: string;
    sourceChannel: AttachmentSourceChannel;
    uploadedBy: AttachmentUploaderInfo | null;
    createdAt: Date;
}

export interface AttachmentUploaderInfo {
    id: string | null;
    name: string;
    type: UploaderType;
}

export interface AttachmentListResponse {
    data: AttachmentResponse[];
    total: number;
}

// === INTERNAL DTOs ===

export interface StorageUploadResult {
    storageUrl: string;
    s3Bucket?: string;
    s3Key?: string;
}

export interface PreSignedUrlResult {
    url: string;
    expiresAt: Date;
}
```

---

## 3. Service Interfaces

### 3.1 IAttachmentIngestionService

Main entry point for all attachment uploads across channels.

```typescript
// src/app/services/interfaces/IAttachmentIngestionService.ts

export interface IAttachmentIngestionService {
    /**
     * Ingest attachment from any channel
     * Handles validation, virus scan, storage, and DB record creation
     */
    ingest(input: AttachmentIngestionInput): Promise<AttachmentIngestionResult>;
    
    /**
     * Ingest multiple attachments (e.g., from email with multiple attachments)
     */
    ingestBatch(inputs: AttachmentIngestionInput[]): Promise<AttachmentIngestionResult[]>;
}

export interface AttachmentIngestionResult {
    success: boolean;
    attachmentId?: string;
    downloadUrl?: string;
    error?: string;
    errorCode?: string;
}
```

### 3.2 IStorageService

Abstraction for file storage (S3 or local).

```typescript
// src/app/services/interfaces/IStorageService.ts

export interface IStorageService {
    /**
     * Upload file to storage
     * @returns Storage location details
     */
    upload(
        key: string,
        buffer: Buffer,
        metadata: StorageMetadata
    ): Promise<StorageUploadResult>;
    
    /**
     * Download file from storage
     */
    download(key: string): Promise<Buffer>;
    
    /**
     * Generate pre-signed URL for secure download
     * @param expiresIn Seconds until URL expires (default: 900 = 15 min)
     */
    getSignedUrl(key: string, expiresIn?: number): Promise<PreSignedUrlResult>;
    
    /**
     * Delete file from storage
     */
    delete(key: string): Promise<void>;
    
    /**
     * Check if file exists
     */
    exists(key: string): Promise<boolean>;
}

export interface StorageMetadata {
    contentType: string;
    originalName: string;
    caseId?: string;
    uploadedBy?: string;
}
```

### 3.3 IAttachmentAccessService

Access control for attachments.

```typescript
// src/app/services/interfaces/IAttachmentAccessService.ts

export interface IAttachmentAccessService {
    /**
     * Check if user can access (view/download) an attachment
     */
    canAccess(userId: string, attachmentId: string): Promise<boolean>;
    
    /**
     * Check if user can delete an attachment
     */
    canDelete(userId: string, attachmentId: string): Promise<boolean>;
    
    /**
     * Get download URL if user has access
     * @throws ForbiddenError if access denied
     */
    getDownloadUrl(userId: string, attachmentId: string): Promise<PreSignedUrlResult>;
}
```

### 3.4 Updated IAttachmentService

Enhanced existing service interface.

```typescript
// src/app/services/interfaces/IAttachmentService.ts

export interface IAttachmentService {
    // === Existing Methods (Enhanced) ===
    
    /**
     * Upload attachment to a case (from agent portal)
     */
    uploadToCase(
        caseId: string,
        file: AttachmentUploadInput,
        uploadedBy: string,
        messageId?: string
    ): Promise<AttachmentResponse>;
    
    /**
     * List attachments for a case
     */
    listByCase(caseId: string): Promise<AttachmentListResponse>;
    
    /**
     * Get file path/URL for download
     */
    getDownloadInfo(attachmentId: string): Promise<DownloadInfo>;
    
    /**
     * Delete attachment (soft delete)
     */
    delete(attachmentId: string, deletedBy: string): Promise<void>;
    
    // === New Methods ===
    
    /**
     * List attachments for a message
     */
    listByMessage(messageId: string): Promise<AttachmentListResponse>;
    
    /**
     * Link existing attachment to a message
     */
    linkToMessage(attachmentId: string, messageId: string): Promise<void>;
    
    /**
     * Get attachment by ID
     */
    getById(attachmentId: string): Promise<AttachmentResponse | null>;
}

export interface DownloadInfo {
    type: 'redirect' | 'stream';
    url?: string;           // For S3 pre-signed URL redirect
    filePath?: string;      // For local file streaming
    originalName: string;
    mimeType: string;
}
```

---

## 4. Repository Interface

```typescript
// src/app/repositories/interfaces/IAttachmentRepository.ts

export interface IAttachmentRepository {
    // === CRUD ===
    create(data: AttachmentCreationAttributes): Promise<Attachment>;
    findById(id: string): Promise<Attachment | null>;
    update(id: string, data: Partial<AttachmentAttributes>): Promise<Attachment>;
    softDelete(id: string): Promise<void>;
    hardDelete(id: string): Promise<void>;
    
    // === Queries ===
    findByCase(caseId: string): Promise<Attachment[]>;
    findByMessage(messageId: string): Promise<Attachment[]>;
    findByConversation(conversationId: string): Promise<Attachment[]>;
    
    // === Aggregations ===
    countByCase(caseId: string): Promise<number>;
    totalSizeByCase(caseId: string): Promise<number>;
    
    // === Exists ===
    existsById(id: string): Promise<boolean>;
}
```

---

## 5. API Contracts

> **Design Decision:** All uploads happen via WebSocket for real-time updates. Only download uses HTTP (binary streaming).

### 5.1 Download Attachment (HTTP)

**Endpoint:** `GET /api/v1/attachments/{attachmentId}/download`  
**Auth:** Required (Assigned Agent, GRO, or Customer with valid session)

**Response (302 Redirect or 200 Stream):**

For S3 storage:
```
HTTP/1.1 302 Found
Location: https://bnf-helpdesk-attachments.s3.amazonaws.com/2026/12/case-id/attachment-id/document.pdf?X-Amz-Signature=...&X-Amz-Expires=900
```

For local storage:
```
HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: attachment; filename*=UTF-8''loan_statement.pdf
Content-Length: 1024000

<binary data>
```

**Error Responses:**

| Status | Code | Description |
|--------|------|-------------|
| 404 | `AE-ATT004` | Attachment not found |
| 403 | `AE-ATT006` | Access denied |
| 404 | `AE-ATT005` | File not found in storage |

---

### 5.2 List Attachments by Case (HTTP)

**Endpoint:** `GET /api/v1/cases/{caseId}/attachments`  
**Auth:** Required (Assigned Agent, GRO)

**Response (200 OK):**
```json
{
    "success": true,
    "data": [
        {
            "id": "770e8400-e29b-41d4-a716-446655440002",
            "originalName": "loan_statement.pdf",
            "mimeType": "application/pdf",
            "sizeBytes": 1024000,
            "downloadUrl": "/api/v1/attachments/770e8400.../download",
            "sourceChannel": "WEB_CHAT",
            "uploadedBy": {
                "id": null,
                "name": "Customer",
                "type": "CUSTOMER"
            },
            "createdAt": "2026-12-03T09:30:00.000Z"
        }
    ],
    "total": 1,
    "meta": {
        "timestamp": "2026-12-03T10:30:00.000Z"
    }
}
```

---

## 6. WebSocket Events (Primary Communication)

> **All uploads happen via WebSocket** for real-time delivery to both parties.

### 6.1 Customer Upload (Web Chat Widget)

**Event:** `widget:attachment`  
**Direction:** Customer → Server  
**Namespace:** `/webchat`

**Payload:**
```typescript
interface WidgetAttachmentPayload {
    file: string;       // Base64 encoded
    fileName: string;   // e.g., "loan_statement.pdf"
    mimeType: string;   // e.g., "application/pdf"
}
```

**Callback Response (Success):**
```typescript
{
    success: true,
    attachmentId: "770e8400-e29b-41d4-a716-446655440002",
    downloadUrl: "/api/v1/attachments/770e8400.../download"
}
```

**Callback Response (Error):**
```typescript
{
    success: false,
    error: "File size exceeds maximum (5MB)",
    errorCode: "AE-ATT001"
}
```

**Server broadcasts to Agent (real-time):**
```typescript
// Emitted to agent's room: conversation:{conversationId}
socket.to(`conversation:${conversationId}`).emit('message:new', {
    id: messageId,
    content: 'Attachment: loan_statement.pdf',
    messageType: 'DOCUMENT',
    senderType: 'CUSTOMER',
    attachments: [{ id, fileName, sizeBytes, downloadUrl }],
    timestamp: new Date()
});
```

---

### 6.2 Agent Upload (Agent Portal)

**Event:** `case:attachment:upload`  
**Direction:** Agent → Server  
**Namespace:** `/socket.io` (default)

**Payload:**
```typescript
interface AgentAttachmentPayload {
    caseId: string;
    conversationId: string;
    file: string;           // Base64 encoded
    fileName: string;
    mimeType: string;
    message?: string;       // Optional message with attachment
}
```

**Callback Response (Success):**
```typescript
{
    success: true,
    attachmentId: "770e8400-e29b-41d4-a716-446655440002",
    messageId: "880e8400-e29b-41d4-a716-446655440003",
    downloadUrl: "/api/v1/attachments/770e8400.../download"
}
```

**Callback Response (Error):**
```typescript
{
    success: false,
    error: "File type not allowed. Only PDF files are accepted",
    errorCode: "AE-ATT002"
}
```

**Server broadcasts to Customer (real-time):**
```typescript
// Emitted to customer via /webchat namespace
webChatNamespace.to(`webchat:${conversationId}`).emit('widget:message', {
    id: messageId,
    content: message || 'Agent sent an attachment',
    messageType: 'DOCUMENT',
    senderType: 'AGENT',
    senderName: 'Support Agent',
    attachments: [{ id, fileName, sizeBytes, downloadUrl }],
    timestamp: new Date()
});
```

---

### 6.3 Message with Attachment (Server → Customer)

**Event:** `widget:message`  
**Direction:** Server → Customer  
**Namespace:** `/webchat`

**Payload:**
```typescript
interface WebChatMessageWithAttachment {
    id: string;
    content: string;
    messageType: 'TEXT' | 'DOCUMENT';
    senderType: 'CUSTOMER' | 'AGENT' | 'AI' | 'SYSTEM';
    senderName: string;
    timestamp: Date;
    isRead: boolean;
    attachments?: AttachmentPreview[];
}

interface AttachmentPreview {
    id: string;
    fileName: string;
    sizeBytes: number;
    mimeType: string;
    downloadUrl: string;
}
```

---

### 6.4 Message with Attachment (Server → Agent)

**Event:** `message:new`  
**Direction:** Server → Agent  
**Namespace:** `/socket.io` (default)

**Payload:**
```typescript
interface AgentMessageWithAttachment {
    id: string;
    conversationId: string;
    caseId: string;
    content: string;
    messageType: 'TEXT' | 'DOCUMENT';
    senderType: 'CUSTOMER' | 'AGENT' | 'AI' | 'SYSTEM';
    senderName: string;
    timestamp: Date;
    attachments?: AttachmentPreview[];
}
```

---

### 6.5 Attachment Upload Progress (Optional Enhancement)

**Event:** `attachment:progress`  
**Direction:** Server → Uploader (Customer or Agent)

```typescript
interface AttachmentProgressEvent {
    uploadId: string;       // Temporary ID for tracking
    progress: number;       // 0-100
    stage: 'uploading' | 'processing' | 'complete' | 'error';
}
```

---

### 6.6 Email Reply with Attachments (Agent → Customer)

When an agent replies to a case notification email with attachments, those attachments are extracted and forwarded to the customer.

**Event:** Internal (triggered by EmailIngestionService polling)  
**Direction:** Email → Server → Customer (via their original channel)

**Flow:**
```
┌─────────────────────────────────────────────────────────────────────────┐
│              AGENT REPLIES TO CASE EMAIL WITH ATTACHMENT                 │
└─────────────────────────────────────────────────────────────────────────┘

Agent Email Client          Server (Email Ingestion)              Customer
       │                              │                              │
       │── Reply with PDF ───────────▶│                              │
       │   to: support@bnfl.in        │                              │
       │   subject: Re: [BNF-2026-...]│                              │
       │                              │                              │
       │                              │── Poll inbox (Graph API) ────│
       │                              │                              │
       │                              │── Extract attachments ───────│
       │                              │   GET /messages/{id}/        │
       │                              │       attachments            │
       │                              │                              │
       │                              │── For each attachment: ──────│
       │                              │   1. Validate (PDF, 5MB)     │
       │                              │   2. Store in S3             │
       │                              │   3. Create DB record        │
       │                              │   4. Link to message         │
       │                              │                              │
       │                              │── Route to customer ────────▶│
       │                              │   (WebSocket/WhatsApp)       │
       │                              │   with attachments           │
       │                              │                              │
```

**Graph API Call for Attachments:**
```typescript
// In EmailIngestionService.processEmail()
const attachmentsResponse = await client
    .api(`/users/${userEmail}/messages/${emailId}/attachments`)
    .get();

const fileAttachments = attachmentsResponse.value.filter(
    (att: GraphAttachment) => att['@odata.type'] === '#microsoft.graph.fileAttachment'
);

// Process each attachment
const processedAttachments: AttachmentIngestionResult[] = [];
for (const att of fileAttachments) {
    const result = await attachmentIngestionService.ingest({
        file: Buffer.from(att.contentBytes, 'base64'),
        fileName: att.name,
        mimeType: att.contentType,
        sizeBytes: att.size,
        channel: AttachmentSourceChannel.EMAIL,
        caseId: caseData.id,
        messageId: message.id,
        uploadedByType: UploaderType.AGENT,
        uploadedById: caseData.assignedTo,
    });
    
    if (result.success) {
        processedAttachments.push(result);
    }
}
```

**Route to Customer with Attachments:**
```typescript
// After processing email content and attachments
await channelRouter.routeOutbound({
    channel: caseData.channel,  // WEB_CHAT or WHATSAPP
    conversationId: conversation.id,
    recipientIdentifier: caseData.customerMobile,
    content: extractedReplyContent,
    senderType: SenderType.AGENT,
    messageType: processedAttachments.length > 0 ? MessageType.DOCUMENT : MessageType.TEXT,
    metadata: {
        caseId: caseData.id,
        attachments: processedAttachments.map(a => ({
            id: a.attachmentId,
            downloadUrl: a.downloadUrl,
        })),
    },
});
```

**WebSocket Emission to Customer (if Web Chat):**
```typescript
// In WebChatAdapter.sendMessage()
webChatNamespace.to(`webchat:${conversationId}`).emit('widget:message', {
    id: messageId,
    content: replyContent,
    messageType: attachments.length > 0 ? 'DOCUMENT' : 'TEXT',
    senderType: 'AGENT',
    senderName: 'Support Agent',
    attachments: attachments.map(att => ({
        id: att.id,
        fileName: att.fileName,
        sizeBytes: att.sizeBytes,
        downloadUrl: att.downloadUrl,
    })),
    timestamp: new Date(),
});
```

---

### 6.7 Real-Time Flow Summary

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     CUSTOMER UPLOADS ATTACHMENT                          │
└─────────────────────────────────────────────────────────────────────────┘

Customer                    Server                         Agent
   │                          │                              │
   │──widget:attachment──────▶│                              │
   │   (base64 file)          │                              │
   │                          │── validate & store ──────────│
   │                          │                              │
   │◀──callback (success)─────│                              │
   │                          │                              │
   │                          │──message:new (with attach)──▶│
   │                          │   (real-time notification)   │
   │                          │                              │


┌─────────────────────────────────────────────────────────────────────────┐
│                      AGENT UPLOADS ATTACHMENT                            │
└─────────────────────────────────────────────────────────────────────────┘

Agent                       Server                         Customer
   │                          │                              │
   │──case:attachment:upload─▶│                              │
   │   (base64 file)          │                              │
   │                          │── validate & store ──────────│
   │                          │                              │
   │◀──callback (success)─────│                              │
   │                          │                              │
   │                          │──widget:message (with attach)▶│
   │                          │   (real-time to customer)    │
   │                          │                              │
```

---

## 7. Service Implementations

### 7.1 Storage Service Factory

```typescript
// src/app/services/storage/StorageServiceFactory.ts

import { env } from '../../common/config';
import { IStorageService } from './interfaces/IStorageService';
import { S3StorageService } from './S3StorageService';
import { LocalStorageService } from './LocalStorageService';

export function createStorageService(): IStorageService {
    if (env.attachments.storage.type === 's3') {
        return new S3StorageService({
            bucket: env.attachments.storage.s3.bucket,
            region: env.attachments.storage.s3.region,
        });
    }
    
    return new LocalStorageService({
        basePath: env.attachments.storage.local.path,
    });
}

export const storageService = createStorageService();
```

### 7.2 S3 Storage Service

```typescript
// src/app/services/storage/S3StorageService.ts

import {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    DeleteObjectCommand,
    HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { IStorageService, StorageMetadata, StorageUploadResult, PreSignedUrlResult } from './interfaces/IStorageService';
import logger from '../../common/logger';

interface S3Config {
    bucket: string;
    region: string;
}

export class S3StorageService implements IStorageService {
    private client: S3Client;
    private bucket: string;

    constructor(config: S3Config) {
        this.bucket = config.bucket;
        this.client = new S3Client({ region: config.region });
    }

    async upload(
        key: string,
        buffer: Buffer,
        metadata: StorageMetadata
    ): Promise<StorageUploadResult> {
        const command = new PutObjectCommand({
            Bucket: this.bucket,
            Key: key,
            Body: buffer,
            ContentType: metadata.contentType,
            Metadata: {
                'original-name': encodeURIComponent(metadata.originalName),
                'case-id': metadata.caseId || '',
                'uploaded-by': metadata.uploadedBy || '',
            },
        });

        await this.client.send(command);

        logger.info({ bucket: this.bucket, key }, 'File uploaded to S3');

        return {
            storageUrl: `s3://${this.bucket}/${key}`,
            s3Bucket: this.bucket,
            s3Key: key,
        };
    }

    async download(key: string): Promise<Buffer> {
        const command = new GetObjectCommand({
            Bucket: this.bucket,
            Key: key,
        });

        const response = await this.client.send(command);
        const stream = response.Body as NodeJS.ReadableStream;
        
        const chunks: Buffer[] = [];
        for await (const chunk of stream) {
            chunks.push(Buffer.from(chunk));
        }
        
        return Buffer.concat(chunks);
    }

    async getSignedUrl(key: string, expiresIn = 900): Promise<PreSignedUrlResult> {
        const command = new GetObjectCommand({
            Bucket: this.bucket,
            Key: key,
        });

        const url = await getSignedUrl(this.client, command, { expiresIn });
        const expiresAt = new Date(Date.now() + expiresIn * 1000);

        return { url, expiresAt };
    }

    async delete(key: string): Promise<void> {
        const command = new DeleteObjectCommand({
            Bucket: this.bucket,
            Key: key,
        });

        await this.client.send(command);
        logger.info({ bucket: this.bucket, key }, 'File deleted from S3');
    }

    async exists(key: string): Promise<boolean> {
        try {
            const command = new HeadObjectCommand({
                Bucket: this.bucket,
                Key: key,
            });
            await this.client.send(command);
            return true;
        } catch {
            return false;
        }
    }
}
```

### 7.3 Local Storage Service

```typescript
// src/app/services/storage/LocalStorageService.ts

import fs from 'fs';
import path from 'path';
import { IStorageService, StorageMetadata, StorageUploadResult, PreSignedUrlResult } from './interfaces/IStorageService';
import logger from '../../common/logger';

interface LocalConfig {
    basePath: string;
}

export class LocalStorageService implements IStorageService {
    private basePath: string;

    constructor(config: LocalConfig) {
        this.basePath = config.basePath;
        
        // Ensure directory exists
        if (!fs.existsSync(this.basePath)) {
            fs.mkdirSync(this.basePath, { recursive: true });
        }
    }

    async upload(
        key: string,
        buffer: Buffer,
        metadata: StorageMetadata
    ): Promise<StorageUploadResult> {
        const filePath = path.join(this.basePath, key);
        const dir = path.dirname(filePath);
        
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        fs.writeFileSync(filePath, buffer);

        // Store metadata in sidecar file
        const metadataPath = `${filePath}.meta.json`;
        fs.writeFileSync(metadataPath, JSON.stringify(metadata));

        logger.info({ path: filePath }, 'File saved to local storage');

        return {
            storageUrl: filePath,
            s3Bucket: null,
            s3Key: null,
        };
    }

    async download(key: string): Promise<Buffer> {
        const filePath = path.join(this.basePath, key);
        return fs.readFileSync(filePath);
    }

    async getSignedUrl(key: string, expiresIn = 900): Promise<PreSignedUrlResult> {
        // Local storage doesn't support pre-signed URLs
        // Return a direct download URL that the controller will handle
        const url = `/api/v1/attachments/download/${encodeURIComponent(key)}`;
        const expiresAt = new Date(Date.now() + expiresIn * 1000);
        
        return { url, expiresAt };
    }

    async delete(key: string): Promise<void> {
        const filePath = path.join(this.basePath, key);
        const metadataPath = `${filePath}.meta.json`;

        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
        if (fs.existsSync(metadataPath)) {
            fs.unlinkSync(metadataPath);
        }

        logger.info({ path: filePath }, 'File deleted from local storage');
    }

    async exists(key: string): Promise<boolean> {
        const filePath = path.join(this.basePath, key);
        return fs.existsSync(filePath);
    }
}
```

### 7.4 Attachment Ingestion Service

```typescript
// src/app/services/AttachmentIngestionService.ts

import { v4 as uuidv4 } from 'uuid';
import {
    IAttachmentIngestionService,
    AttachmentIngestionInput,
    AttachmentIngestionResult,
} from './interfaces/IAttachmentIngestionService';
import { IStorageService } from './interfaces/IStorageService';
import { attachmentRepository, conversationRepository } from '../repositories';
import { validateAttachmentFile } from '../common/utils/attachmentValidation';
import logger from '../common/logger';
import { BusinessError } from '../common/error';

export class AttachmentIngestionService implements IAttachmentIngestionService {
    constructor(private storageService: IStorageService) {}

    async ingest(input: AttachmentIngestionInput): Promise<AttachmentIngestionResult> {
        const correlationId = uuidv4();
        const serviceLogger = logger.child({ correlationId, fileName: input.fileName });

        try {
            // 1. Validate file
            serviceLogger.info('Step 1: Validating file');
            validateAttachmentFile({
                originalname: input.fileName,
                mimetype: input.mimeType,
                size: input.sizeBytes,
                buffer: input.file,
            });

            // 2. Resolve case ID if only conversation ID provided
            let caseId = input.caseId;
            if (!caseId && input.conversationId) {
                const conversation = await conversationRepository.findById(input.conversationId);
                caseId = conversation?.caseId || undefined;
            }

            // 3. Generate storage key
            const attachmentId = uuidv4();
            const ext = input.fileName.split('.').pop() || 'bin';
            const storedFileName = `${attachmentId}.${ext}`;
            const storageKey = this.generateStorageKey(caseId, attachmentId, storedFileName);

            // 4. Upload to storage
            serviceLogger.info('Step 2: Uploading to storage');
            const storageResult = await this.storageService.upload(storageKey, input.file, {
                contentType: input.mimeType,
                originalName: input.fileName,
                caseId,
                uploadedBy: input.uploadedById,
            });

            // 5. Create database record
            serviceLogger.info('Step 3: Creating database record');
            const attachment = await attachmentRepository.create({
                id: attachmentId,
                caseId: caseId || null,
                messageId: input.messageId || null,
                fileName: storedFileName,
                originalName: input.fileName,
                mimeType: input.mimeType,
                sizeBytes: input.sizeBytes,
                storageUrl: storageResult.storageUrl,
                s3Bucket: storageResult.s3Bucket || null,
                s3Key: storageResult.s3Key || null,
                sourceChannel: input.channel,
                uploadedByType: input.uploadedByType,
                uploadedBy: input.uploadedById || null,
            });

            serviceLogger.info({ attachmentId: attachment.id }, 'Attachment ingested successfully');

            return {
                success: true,
                attachmentId: attachment.id,
                downloadUrl: `/api/v1/attachments/${attachment.id}/download`,
            };

        } catch (error) {
            if (error instanceof BusinessError) {
                return {
                    success: false,
                    error: error.message,
                    errorCode: error.code,
                };
            }

            serviceLogger.error({ error }, 'Attachment ingestion failed');
            return {
                success: false,
                error: 'Failed to process attachment',
                errorCode: 'AE-ATT010',
            };
        }
    }

    async ingestBatch(inputs: AttachmentIngestionInput[]): Promise<AttachmentIngestionResult[]> {
        return Promise.all(inputs.map(input => this.ingest(input)));
    }

    private generateStorageKey(
        caseId: string | undefined,
        attachmentId: string,
        fileName: string
    ): string {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        
        if (caseId) {
            return `${year}/${month}/${caseId}/${attachmentId}/${fileName}`;
        }
        
        return `${year}/${month}/unlinked/${attachmentId}/${fileName}`;
    }
}
```

---

## 8. Configuration Schema

```typescript
// src/app/common/config.ts (additions)

attachments: {
    // File constraints
    maxSizeBytes: parseInt(process.env.ATTACHMENT_MAX_SIZE_BYTES || '5242880', 10), // 5 MB
    allowedMimeTypes: (process.env.ATTACHMENT_ALLOWED_MIME_TYPES || 'application/pdf').split(','),
    allowedExtensions: (process.env.ATTACHMENT_ALLOWED_EXTENSIONS || '.pdf').split(','),
    
    // Storage configuration
    storage: {
        type: process.env.STORAGE_TYPE as 'local' | 's3' || 'local',
        s3: {
            bucket: process.env.S3_ATTACHMENTS_BUCKET || '',
            region: process.env.AWS_REGION || 'ap-south-1',
        },
        local: {
            path: process.env.LOCAL_STORAGE_PATH || './uploads',
        },
    },
    
    // Pre-signed URL expiry
    presignedUrlExpirySeconds: parseInt(process.env.PRESIGNED_URL_EXPIRY || '900', 10), // 15 min
    
    // Rate limiting (customer uploads)
    rateLimit: {
        customerUploadsPerMinute: parseInt(process.env.CUSTOMER_UPLOADS_PER_MINUTE || '5', 10),
        customerMaxBytesPerDay: parseInt(process.env.CUSTOMER_MAX_BYTES_PER_DAY || '10485760', 10), // 10 MB
    },
},
```

---

## 9. Error Codes Reference

| Code | HTTP | Description | User Message |
|------|------|-------------|--------------|
| `AE-ATT001` | 400 | File size exceeds limit | File size exceeds maximum allowed (5MB) |
| `AE-ATT002` | 400 | File extension not allowed | File type not allowed. Only PDF files are accepted |
| `AE-ATT003` | 400 | MIME type mismatch | Invalid file type |
| `AE-ATT004` | 404 | Attachment not found | Attachment not found |
| `AE-ATT005` | 404 | File missing from storage | File not found in storage |
| `AE-ATT006` | 403 | Access denied | You don't have permission to access this attachment |
| `AE-ATT009` | 429 | Rate limit exceeded | Upload limit exceeded, please wait |
| `AE-ATT010` | 500 | Storage upload failed | Failed to upload file |
| `AE-ATT011` | 400 | Invalid base64 data | Invalid file data |
| `AE-ATT012` | 400 | Multiple attachments limit | Maximum 5 attachments per message |

**Future (Virus Scanning):**
| `AE-ATT007` | 422 | Virus detected | File contains malware and has been rejected |
| `AE-ATT008` | 500 | Virus scan failed | Virus scan failed, please try again |

---

## 10. File Structure

```
backend/src/app/
├── services/
│   ├── interfaces/
│   │   ├── IAttachmentIngestionService.ts
│   │   ├── IStorageService.ts
│   │   └── IAttachmentAccessService.ts
│   ├── storage/
│   │   ├── StorageServiceFactory.ts
│   │   ├── S3StorageService.ts
│   │   └── LocalStorageService.ts
│   ├── AttachmentIngestionService.ts
│   ├── AttachmentService.ts (enhanced)
│   └── AttachmentAccessService.ts
├── repositories/
│   ├── interfaces/
│   │   └── IAttachmentRepository.ts
│   └── AttachmentRepository.ts (enhanced)
├── api/
│   └── controllers/
│       └── AttachmentController.ts (enhanced)
├── websocket/
│   └── handlers/
│       └── webChatHandler.ts (add attachment handling)
├── common/
│   └── utils/
│       └── attachmentValidation.ts
├── models/
│   ├── enums/
│   │   └── attachment.ts
│   └── Attachment.ts (enhanced)
└── types/
    └── attachment.ts
```

---

## 11. Validation Utility

```typescript
// src/app/common/utils/attachmentValidation.ts

import path from 'path';
import { BusinessError } from '../error';
import { env } from '../config';

interface FileToValidate {
    originalname: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
}

export function validateAttachmentFile(file: FileToValidate): void {
    const { maxSizeBytes, allowedMimeTypes, allowedExtensions } = env.attachments;

    // Size check
    if (file.size > maxSizeBytes) {
        const maxMB = Math.round(maxSizeBytes / (1024 * 1024));
        throw new BusinessError(
            `File size exceeds maximum allowed (${maxMB}MB)`,
            'AE-ATT001'
        );
    }

    // Extension check
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
        throw new BusinessError(
            `File type not allowed. Allowed types: ${allowedExtensions.join(', ')}`,
            'AE-ATT002'
        );
    }

    // MIME type check
    if (!allowedMimeTypes.includes(file.mimetype)) {
        throw new BusinessError('Invalid file type', 'AE-ATT003');
    }

    // Magic bytes check for PDF
    if (file.mimetype === 'application/pdf') {
        const pdfMagic = file.buffer.slice(0, 4).toString();
        if (pdfMagic !== '%PDF') {
            throw new BusinessError('Invalid PDF file', 'AE-ATT003');
        }
    }
}

export function validateBase64File(base64: string, maxSizeBytes: number): Buffer {
    // Remove data URL prefix if present
    const base64Data = base64.replace(/^data:[^;]+;base64,/, '');
    
    try {
        const buffer = Buffer.from(base64Data, 'base64');
        
        if (buffer.length > maxSizeBytes) {
            const maxMB = Math.round(maxSizeBytes / (1024 * 1024));
            throw new BusinessError(
                `File size exceeds maximum allowed (${maxMB}MB)`,
                'AE-ATT001'
            );
        }
        
        return buffer;
    } catch (error) {
        if (error instanceof BusinessError) throw error;
        throw new BusinessError('Invalid file data', 'AE-ATT011');
    }
}
```

---

## 12. Environment Variables

```bash
# .env.example additions

# === Attachment Configuration ===
ATTACHMENT_MAX_SIZE_BYTES=5242880
ATTACHMENT_ALLOWED_MIME_TYPES=application/pdf
ATTACHMENT_ALLOWED_EXTENSIONS=.pdf

# === Storage Configuration ===
STORAGE_TYPE=local                        # 'local' or 's3'
LOCAL_STORAGE_PATH=./uploads

# S3 (production)
S3_ATTACHMENTS_BUCKET=bnf-helpdesk-attachments-prod
AWS_REGION=ap-south-1

# === Pre-signed URL ===
PRESIGNED_URL_EXPIRY=900                  # 15 minutes

# === Rate Limiting ===
CUSTOMER_UPLOADS_PER_MINUTE=5
CUSTOMER_MAX_BYTES_PER_DAY=10485760       # 10 MB

# === Future: Virus Scanning ===
# VIRUS_SCAN_ENABLED=false
# VIRUS_SCAN_PROVIDER=clamav
# CLAMAV_HOST=localhost
# CLAMAV_PORT=3310
```

---

*Document Version: 1.0*  
*Author: Claude*  
*Review Status: Pending*
