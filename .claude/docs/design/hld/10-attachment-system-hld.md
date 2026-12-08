# High-Level Design: Multi-Channel Attachment System

## 1. Overview

This document defines the architecture for handling file attachments across all customer communication channels in BNF Helpdesk.

**Version:** 1.0  
**Status:** Draft  
**Last Updated:** 2026-12-02

---

## 2. Requirements Summary

### Functional Requirements
| Requirement | Specification |
|-------------|---------------|
| File Types | PDF only (MVP), extensible for future |
| Max File Size | 5 MB per file |
| Multiple Attachments | Yes, per message |
| Retention | Indefinite (future archival consideration) |
| Access Control | Assigned agent + GRO only |
| Security | File validation (virus scanning deferred to future) |

### Supported Channels
| Channel | Upload Method | Direction | MVP |
|---------|--------------|-----------|-----|
| Web Chat | Socket (`widget:attachment`) | Customer ↔ Agent | Yes |
| Agent Portal | Socket (`case:attachment:upload`) | Agent → Customer | Yes |
| Email Reply | Graph API Polling | Agent → Customer | Yes |
| WhatsApp | Webhook (media message) | Customer ↔ Agent | Future |

---

## 3. Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           INBOUND ATTACHMENT FLOW                            │
└─────────────────────────────────────────────────────────────────────────────┘

   ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
   │ Web Chat │     │  Email   │     │ WhatsApp │     │  Agent   │
   │ (Widget) │     │ (Graph)  │     │ (Future) │     │ (Portal) │
   └────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘
        │                │                │                │
        └───────────────┬┴────────────────┴────────────────┘
                        │
                        ▼
           ┌────────────────────────┐
           │  Attachment Ingestion  │
           │       Service          │
           │  (Channel-agnostic)    │
           └───────────┬────────────┘
                       │
        ┌──────────────┼──────────────┐
        │              │              │
        ▼              ▼              ▼
  ┌──────────┐  ┌──────────────┐  ┌──────────┐
  │Validation│  │  Magic Byte  │  │   Size   │
  │(PDF only)│  │   Check      │  │  Check   │
  └────┬─────┘  └──────┬───────┘  └────┬─────┘
       │               │               │
       └───────────────┼───────────────┘
                       │
                       ▼
           ┌────────────────────────┐
           │    Storage Service     │
           │   (S3 / Local Dev)     │
           └───────────┬────────────┘
                       │
        ┌──────────────┼──────────────┐
        │              │              │
        ▼              ▼              ▼
  ┌──────────┐  ┌──────────────┐  ┌──────────┐
  │   S3     │  │  Attachment  │  │ Message  │
  │  Bucket  │  │    Table     │  │  Link    │
  └──────────┘  └──────────────┘  └──────────┘


┌─────────────────────────────────────────────────────────────────────────────┐
│                           OUTBOUND ATTACHMENT FLOW                           │
└─────────────────────────────────────────────────────────────────────────────┘

   ┌──────────────────────────────────────────────────────────────────┐
   │                     Attachment Access Request                     │
   │   (Agent Portal / Customer Chat / Email Reply)                    │
   └───────────────────────────────┬──────────────────────────────────┘
                                   │
                                   ▼
                    ┌──────────────────────────┐
                    │   Access Control Check   │
                    │  (Assigned Agent / GRO)  │
                    └───────────────┬──────────┘
                                    │
                          ┌─────────┴─────────┐
                          │                   │
                          ▼                   ▼
                   ┌────────────┐      ┌────────────┐
                   │  Allowed   │      │  Denied    │
                   └──────┬─────┘      └────────────┘
                          │
                          ▼
           ┌────────────────────────────┐
           │  Generate Pre-signed URL   │
           │  (Time-limited, 15 min)    │
           └───────────────┬────────────┘
                           │
                           ▼
           ┌────────────────────────────┐
           │    Return Download URL     │
           └────────────────────────────┘
```

---

## 4. Component Design

### 4.1 Attachment Ingestion Service

Unified entry point for all attachment uploads, regardless of channel.

```typescript
interface AttachmentIngestionInput {
  file: Buffer;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  
  // Context
  channel: ChannelType;
  conversationId?: string;
  messageId?: string;
  caseId?: string;
  
  // Uploader
  uploadedByType: 'CUSTOMER' | 'AGENT' | 'SYSTEM';
  uploadedById?: string;  // User ID if agent
}

interface AttachmentIngestionResult {
  success: boolean;
  attachmentId?: string;
  error?: string;
  scanStatus?: 'CLEAN' | 'INFECTED' | 'PENDING';
}
```

**Responsibilities:**
1. Validate file type (PDF only for MVP)
2. Validate file size (5 MB max)
3. Trigger virus scan
4. Upload to S3 (or local in dev)
5. Create attachment record in database
6. Link to message/case if provided

### 4.2 Storage Service

Abstraction layer for file storage with environment-aware implementation.

```typescript
interface IStorageService {
  upload(key: string, buffer: Buffer, metadata: StorageMetadata): Promise<string>;
  download(key: string): Promise<Buffer>;
  getSignedUrl(key: string, expiresIn: number): Promise<string>;
  delete(key: string): Promise<void>;
}

// Implementations
class S3StorageService implements IStorageService { ... }
class LocalStorageService implements IStorageService { ... }  // Dev only
```

**S3 Configuration:**
```
Bucket: bnf-helpdesk-attachments-{env}
Key Pattern: {year}/{month}/{caseId}/{attachmentId}/{fileName}
Example: 2026/12/case-uuid/attachment-uuid/document.pdf
```

### 4.3 Virus Scan Service (Future)

> **Note:** Virus scanning is deferred to a future release. The interface is defined here for future implementation.

```typescript
interface IVirusScanService {
  scan(buffer: Buffer): Promise<ScanResult>;
}

interface ScanResult {
  status: 'CLEAN' | 'INFECTED' | 'ERROR';
  threatName?: string;
  scannedAt: Date;
}
```

**Future Implementation Options:**
1. **ClamAV** - Self-hosted, open source
2. **AWS S3 Malware Protection** - Managed service (preferred for production)

### 4.4 Access Control Middleware

```typescript
// Checks if user can access attachment
async function canAccessAttachment(userId: string, attachmentId: string): Promise<boolean> {
  const attachment = await attachmentRepository.findById(attachmentId);
  if (!attachment) return false;
  
  const caseData = await caseRepository.findById(attachment.caseId);
  if (!caseData) return false;
  
  const user = await userRepository.findById(userId);
  if (!user) return false;
  
  // GRO can access all attachments
  if (user.role === UserRole.GRO) return true;
  
  // Assigned agent can access
  if (caseData.assignedTo === userId) return true;
  
  // Supervisor of the queue can access (future)
  // if (await queueService.isQueueSupervisor(userId, caseData.assignedQueueId)) return true;
  
  return false;
}
```

---

## 5. Channel-Specific Integration

### 5.1 Web Chat (Customer Upload)

**New Socket Event: `widget:attachment`**

```typescript
// Customer sends attachment
socket.emit('widget:attachment', {
  file: base64EncodedFile,
  fileName: 'loan_statement.pdf',
  mimeType: 'application/pdf'
}, callback);

// Server response
callback({
  success: true,
  attachmentId: 'uuid',
  downloadUrl: '/api/v1/attachments/{id}/download'
});
```

**Frontend Widget Changes:**
- Add file input button
- File type filter (PDF only)
- Size validation (5 MB)
- Upload progress indicator
- Attachment preview in message

### 5.2 Email Reply with Attachments (Agent → Customer)

When agent replies to case notification email with attachments:

```
Agent's Email Client                    Server                           Customer
      │                                   │                                 │
      │── Reply to [BNF-2026-00001] ─────▶│                                 │
      │   + attachment.pdf                │                                 │
      │                                   │── Poll Graph API ───────────────│
      │                                   │── GET /messages/{id}/attachments│
      │                                   │                                 │
      │                                   │── For each PDF attachment: ─────│
      │                                   │   • Validate (5MB, PDF only)    │
      │                                   │   • Store in S3                 │
      │                                   │   • Create DB record            │
      │                                   │                                 │
      │                                   │── Route to customer channel ───▶│
      │                                   │   (WebSocket or WhatsApp)       │
      │                                   │   with attachments              │
```

**Graph API for Attachments:**
```typescript
const attachments = await client
  .api(`/users/${userEmail}/messages/${emailId}/attachments`)
  .get();

for (const att of attachments.value) {
  if (att['@odata.type'] === '#microsoft.graph.fileAttachment') {
    await attachmentIngestionService.ingest({
      file: Buffer.from(att.contentBytes, 'base64'),
      fileName: att.name,
      mimeType: att.contentType,
      sizeBytes: att.size,
      channel: 'EMAIL',
      caseId, messageId,
      uploadedByType: 'AGENT',
      uploadedById: assignedAgentId,
    });
  }
}
```

**Customer receives via WebSocket (real-time):**
```typescript
socket.emit('widget:message', {
  content: 'Agent reply text...',
  messageType: 'DOCUMENT',
  senderType: 'AGENT',
  attachments: [{ id, fileName, sizeBytes, downloadUrl }]
});
```

### 5.3 Agent Portal (Socket-Based)

**New Socket Event: `case:attachment:upload`**

```typescript
// Agent sends attachment via socket (real-time delivery to customer)
socket.emit('case:attachment:upload', {
  caseId: 'uuid',
  conversationId: 'uuid',
  file: base64EncodedFile,
  fileName: 'response.pdf',
  mimeType: 'application/pdf',
  message: 'Please find the document attached'  // Optional
}, callback);

// Server response (callback)
callback({
  success: true,
  attachmentId: 'uuid',
  messageId: 'uuid'
});
```

**Benefits of Socket over REST:**
- Real-time delivery to customer instantly
- No page refresh needed
- Consistent with chat flow

### 5.4 WhatsApp (Future)

**Webhook Payload with Media:**
```json
{
  "type": "document",
  "document": {
    "id": "whatsapp_media_id",
    "mime_type": "application/pdf",
    "filename": "statement.pdf"
  }
}
```

**Flow:**
1. Receive webhook with media reference
2. Download media from WhatsApp (GET /media/{media_id})
3. Process through ingestion service

---

## 6. Database Schema Changes

### 6.1 Enhanced Attachments Table

```sql
ALTER TABLE attachments ADD COLUMN IF NOT EXISTS source_channel VARCHAR(50);
ALTER TABLE attachments ADD COLUMN IF NOT EXISTS s3_bucket VARCHAR(100);
ALTER TABLE attachments ADD COLUMN IF NOT EXISTS s3_key VARCHAR(500);
ALTER TABLE attachments ADD COLUMN IF NOT EXISTS uploaded_by_type VARCHAR(20) DEFAULT 'AGENT';
ALTER TABLE attachments ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

-- Index for soft delete
CREATE INDEX IF NOT EXISTS idx_attachments_deleted 
  ON attachments(case_id) WHERE deleted_at IS NULL;
```

### 6.2 Updated Model

```typescript
interface AttachmentAttributes {
  id: string;
  caseId: string | null;
  messageId: string | null;
  
  // File info
  fileName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  
  // Storage (S3)
  s3Bucket: string | null;
  s3Key: string | null;
  storageUrl: string;  // Kept for backward compatibility / local dev
  
  // Source
  sourceChannel: ChannelType;
  uploadedByType: 'CUSTOMER' | 'AGENT' | 'SYSTEM';
  uploadedBy: string | null;
  
  // Timestamps
  createdAt: Date;
  deletedAt: Date | null;
}
```

---

## 7. API Contracts

> **Design Decision:** All uploads via WebSocket for real-time delivery. HTTP only for downloads and initial list.

### 7.1 WebSocket Events (Primary - Real-Time)

**Customer Upload (`/webchat` namespace):**
```typescript
// Customer → Server
socket.emit('widget:attachment', { file: base64, fileName, mimeType }, callback);

// Server → Customer (callback)
callback({ success: true, attachmentId, downloadUrl });

// Server → Agent (real-time broadcast)
agentSocket.emit('message:new', { messageType: 'DOCUMENT', attachments: [...] });
```

**Agent Upload (`/socket.io` namespace):**
```typescript
// Agent → Server
socket.emit('case:attachment:upload', { caseId, conversationId, file: base64, fileName, mimeType, message? }, callback);

// Server → Agent (callback)
callback({ success: true, attachmentId, messageId });

// Server → Customer (real-time broadcast)
customerSocket.emit('widget:message', { messageType: 'DOCUMENT', attachments: [...] });
```

### 7.2 Download Attachment (HTTP)

```
GET /api/v1/attachments/{attachmentId}/download
Response: 302 Redirect to pre-signed S3 URL (or 200 stream for local)
```

### 7.3 List Attachments (HTTP - Initial Load)

```
GET /api/v1/cases/{caseId}/attachments
Response: 200 OK { data: [...], total: n }
```

---

## 8. Security Considerations

### 8.1 File Validation
- Magic byte verification (PDF header check)
- File extension validation
- MIME type validation
- Size limit enforcement

> **Future:** Virus scanning with ClamAV or AWS S3 Malware Protection

### 8.2 Access Control
- Pre-signed URLs with 15-minute expiry
- Role-based access (assigned agent + GRO)
- Audit log for all downloads

### 8.3 Storage Security
- S3 bucket with:
  - Server-side encryption (SSE-S3)
  - Block public access
  - Bucket policy restricting access
  - VPC endpoint for private access

### 8.4 Input Validation
- File type validation (magic bytes, not just extension)
- Size limits enforced at multiple levels
- Filename sanitization

### 8.5 Rate Limiting
- Max 5 uploads per minute per customer session
- Max 10 MB total per conversation per day (customer)

---

## 9. Configuration

```typescript
// config.ts additions
attachments: {
  maxSizeBytes: 5 * 1024 * 1024,  // 5 MB
  allowedMimeTypes: ['application/pdf'],
  allowedExtensions: ['.pdf'],
  
  storage: {
    type: process.env.STORAGE_TYPE || 'local',  // 'local' | 's3'
    s3: {
      bucket: process.env.S3_ATTACHMENTS_BUCKET,
      region: process.env.AWS_REGION,
    },
    local: {
      path: './uploads',
    }
  },
  
  presignedUrl: {
    expiresIn: 15 * 60,  // 15 minutes
  },
  
  rateLimit: {
    customerUploadsPerMinute: 5,
    customerMaxBytesPerDay: 10 * 1024 * 1024,
  }
  
  // Future: Virus scanning configuration
  // virusScan: {
  //   enabled: false,
  //   provider: 'clamav',
  // }
}
```

---

## 10. Error Codes

| Code | Description |
|------|-------------|
| `AE-ATT001` | File size exceeds maximum (5 MB) |
| `AE-ATT002` | File type not allowed (PDF only) |
| `AE-ATT003` | Invalid MIME type |
| `AE-ATT004` | Attachment not found |
| `AE-ATT005` | File not found in storage |
| `AE-ATT006` | Access denied (not assigned agent/GRO) |
| `AE-ATT009` | Rate limit exceeded |
| `AE-ATT010` | Storage upload failed |
| `AE-ATT011` | Invalid base64 data |
| `AE-ATT012` | Multiple attachments limit exceeded |

**Future (Virus Scanning):**
| `AE-ATT007` | Virus detected, file rejected |
| `AE-ATT008` | Virus scan failed |

---

## 11. Implementation Phases

### Phase 1: Storage Infrastructure (Priority)
1. Add S3 storage service with local fallback
2. Update attachment model with new fields
3. Database migration
4. Update existing attachment service

### Phase 2: Web Chat Integration
1. `widget:attachment` socket event
2. Frontend file upload component
3. Attachment display in messages
4. Customer download flow

### Phase 3: Email Ingestion
1. Extract attachments from Graph API
2. Process through ingestion service
3. Link to case/message

### Phase 4: Access Control & Security
1. Access control middleware
2. Pre-signed URL generation
3. Rate limiting
4. Audit logging

### Future Phase: Virus Scanning
1. ClamAV integration (or S3 Malware Protection)
2. Scan status tracking
3. Quarantine flow
4. Alert on detection

---

## 12. Monitoring & Alerts

### Metrics
- Upload success/failure rate
- Average upload time
- Virus detection count
- Storage usage

### Alerts
- Virus detection → Security team
- High failure rate → Engineering
- Storage approaching limit → Ops

---

## 13. Future Considerations

1. **WhatsApp Integration** - Media message handling
2. **Image Support** - JPG/PNG for screenshots
3. **Document Preview** - In-app PDF viewer
4. **Compression** - Auto-compress large files
5. **Archival** - Move old attachments to Glacier
6. **OCR** - Extract text from documents for AI context

---

*Document Version: 1.0*  
*Author: Claude*  
*Review Status: Pending*
