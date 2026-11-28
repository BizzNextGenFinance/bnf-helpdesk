# Knowledge Base Worker Architecture - Implementation Roadmap

## Overview

Worker-based architecture for processing knowledge base documents asynchronously.

```
Frontend (Admin) → Backend (Upload + S3 + Queue) → Redis Stream → AI-Engine Worker → pgvector
                                                                        ↓
                                                              Socket.io Status Update
```

---

## Architecture Summary

| Component | Technology | Responsibility |
|-----------|------------|----------------|
| Frontend | React + Admin Portal | Document upload UI |
| Backend | Node.js + Express | Upload API, S3 storage, job queue |
| Redis Stream | Redis | Cross-service job queue |
| AI-Engine Worker | Python + FastAPI | Document parsing, embedding, storage |
| Socket.io | Existing setup | Real-time status updates |

---

## Implementation Phases

### Phase 7.A: Backend - Document Upload Infrastructure

**Files to create/modify:**
```
backend/src/
├── modules/knowledge/
│   ├── knowledge.controller.js      # Upload endpoints
│   ├── knowledge.service.js         # Business logic
│   ├── knowledge.repository.js      # DB operations
│   ├── knowledge.routes.js          # Route definitions
│   └── knowledge.validator.js       # Request validation
├── services/
│   ├── s3.service.js               # AWS S3 operations
│   └── redis-stream.service.js     # Redis Stream publisher
└── database/
    └── migrations/
        └── XXXXXX-create-documents-table.js
```

**Database Schema:**
```sql
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    s3_key VARCHAR(500) NOT NULL,
    file_type VARCHAR(10) NOT NULL,  -- pdf, docx
    file_size INTEGER NOT NULL,
    category VARCHAR(50),            -- FAQ, Policy, Product, Process
    tags TEXT[],
    status VARCHAR(20) DEFAULT 'PENDING',  -- PENDING, PROCESSING, COMPLETED, FAILED
    error_message TEXT,
    chunk_count INTEGER,
    uploaded_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    processed_at TIMESTAMP
);

CREATE INDEX idx_documents_status ON documents(status);
CREATE INDEX idx_documents_category ON documents(category);
```

**API Endpoints:**
```
POST   /api/v1/knowledge/documents          # Upload document (multipart)
GET    /api/v1/knowledge/documents          # List documents
GET    /api/v1/knowledge/documents/:id      # Get single document
DELETE /api/v1/knowledge/documents/:id      # Delete document
POST   /api/v1/knowledge/documents/:id/retry  # Retry failed processing
```

**Deliverables:**
- [ ] Document model and migration
- [ ] S3 service for file upload/download
- [ ] Redis Stream publisher service
- [ ] Document upload controller with validation
- [ ] File size limit (10MB) and type validation (pdf, docx)
- [ ] Generate pre-signed URLs for AI-Engine access
- [ ] Push job to Redis Stream after upload

---

### Phase 7.B: AI-Engine - Embedding Worker

**Files to create/modify:**
```
ai-engine/app/
├── workers/
│   ├── __init__.py
│   ├── embedding_worker.py         # Main worker loop
│   ├── job_consumer.py             # Redis Stream consumer
│   └── document_processor.py       # Document parsing + embedding
├── services/
│   ├── document_parser.py          # PDF/DOCX text extraction
│   └── s3_client.py                # S3 download client
└── core/
    └── redis_client.py             # Redis connection
```

**Worker Flow:**
```
1. Connect to Redis Stream
2. Consumer group: "ai-engine-workers"
3. Pop job from stream (blocking)
4. Download document from S3 (pre-signed URL)
5. Parse document (PDF → text, DOCX → text)
6. Chunk text using existing chunker
7. Generate embeddings using existing embedding_service
8. Store in pgvector using existing knowledge_repository
9. Update document status (via Redis pub/sub → Backend)
10. ACK the job
11. Loop
```

**Job Schema:**
```python
class EmbeddingJob(BaseModel):
    job_id: str
    job_type: str           # PROCESS_DOCUMENT
    document_id: str
    s3_presigned_url: str   # Expires in 15 mins
    file_type: str          # pdf, docx
    title: str
    category: Optional[str]
    created_at: datetime
```

**Document Parsers:**
- PDF: `PyPDF2` or `pdfplumber`
- DOCX: `python-docx`

**Deliverables:**
- [ ] Redis Stream consumer (job_consumer.py)
- [ ] S3 client for downloading documents
- [ ] PDF parser service
- [ ] DOCX parser service
- [ ] Document processor (orchestrates parse → chunk → embed → store)
- [ ] Worker main loop with graceful shutdown
- [ ] Retry logic with exponential backoff
- [ ] Status publishing to Redis pub/sub

---

### Phase 7.C: Cross-Service Communication

**Redis Streams (Job Queue):**
```
Stream: knowledge:embedding:jobs
Consumer Group: ai-engine-workers

Backend XADD → AI-Engine XREADGROUP
```

**Redis Pub/Sub (Status Updates):**
```
Channel: knowledge:document:status:{document_id}

AI-Engine PUBLISH → Backend SUBSCRIBE → Socket.io EMIT
```

**Status Payload:**
```json
{
    "document_id": "uuid",
    "status": "COMPLETED",
    "chunk_count": 15,
    "processed_at": "2024-01-15T10:30:00Z",
    "error_message": null
}
```

**Deliverables:**
- [ ] Backend: Redis Stream publisher
- [ ] Backend: Redis pub/sub subscriber for status
- [ ] AI-Engine: Redis Stream consumer
- [ ] AI-Engine: Redis pub/sub publisher for status
- [ ] Backend: Update document table on status change
- [ ] Backend: Emit Socket.io event on status change

---

### Phase 7.D: Socket.io Integration

**Events:**
```javascript
// Frontend joins room after upload
socket.emit('join:document', { documentId });

// Backend emits status updates
io.to(`document:${documentId}`).emit('document:status', {
    documentId,
    status: 'COMPLETED',
    chunkCount: 15
});

// Frontend leaves room
socket.emit('leave:document', { documentId });
```

**Backend Listener (redis → socket):**
```javascript
// Subscribe to Redis channel
redisSub.psubscribe('knowledge:document:status:*');

redisSub.on('pmessage', (pattern, channel, message) => {
    const documentId = channel.split(':').pop();
    const data = JSON.parse(message);
    
    // Update DB
    await documentRepository.updateStatus(documentId, data);
    
    // Emit to socket room
    io.to(`document:${documentId}`).emit('document:status', data);
});
```

**Deliverables:**
- [ ] Socket.io room management for documents
- [ ] Redis pub/sub → Socket.io bridge
- [ ] Frontend hook for document status subscription
- [ ] Auto-cleanup of socket rooms

---

### Phase 7.E: Frontend - Admin Knowledge Upload UI

**Components:**
```
frontend/src/
├── pages/admin/
│   └── KnowledgeBase/
│       ├── KnowledgeBasePage.jsx      # Main page
│       ├── DocumentUpload.jsx          # Upload form
│       ├── DocumentList.jsx            # Document table
│       └── DocumentStatus.jsx          # Status indicator
├── hooks/
│   └── useDocumentStatus.js            # Socket subscription hook
└── services/
    └── knowledge.service.js            # API calls
```

**UI Features:**
- Drag & drop file upload
- File type validation (PDF, DOCX only)
- File size validation (max 10MB)
- Upload progress indicator
- Real-time processing status
- Document list with status badges
- Retry button for failed documents
- Delete document option

**Deliverables:**
- [ ] Document upload component with drag & drop
- [ ] Real-time status indicator using Socket.io
- [ ] Document list with filtering
- [ ] Error handling and retry UI

---

## Verification Checklist

### Phase 7.A Verification
```bash
# Backend tests
npm run test -- --grep "knowledge"

# Manual test
curl -X POST http://localhost:3000/api/v1/knowledge/documents \
  -H "Authorization: Bearer <token>" \
  -F "file=@test.pdf" \
  -F "title=Test Document" \
  -F "category=FAQ"

# Check S3 upload
aws s3 ls s3://bnf-helpdesk-documents/knowledge/

# Check Redis Stream
redis-cli XLEN knowledge:embedding:jobs
```

### Phase 7.B Verification
```bash
# Start worker
python -m app.workers.embedding_worker

# Check worker logs for job processing
# Check pgvector for stored embeddings
SELECT COUNT(*) FROM article_embeddings;

# Test search with new content
curl -X POST http://localhost:8000/api/v1/knowledge/search \
  -H "Content-Type: application/json" \
  -d '{"query": "test content from uploaded document"}'
```

### Phase 7.C Verification
```bash
# Monitor Redis pub/sub
redis-cli PSUBSCRIBE "knowledge:document:status:*"

# Upload document and watch status flow
```

### Phase 7.D Verification
```javascript
// Browser console - connect and watch events
const socket = io('http://localhost:3000');
socket.emit('join:document', { documentId: 'test-id' });
socket.on('document:status', console.log);
```

---

## Dependencies

### Backend (package.json)
```json
{
    "@aws-sdk/client-s3": "^3.x",
    "@aws-sdk/s3-request-presigner": "^3.x",
    "multer": "^1.4.x",
    "ioredis": "^5.x"  // already have
}
```

### AI-Engine (requirements.txt)
```
redis>=4.5.0
boto3>=1.28.0
PyPDF2>=3.0.0
python-docx>=0.8.11
```

---

## Error Handling

### Retry Strategy
```
Attempt 1: Immediate
Attempt 2: 5 seconds delay
Attempt 3: 30 seconds delay
Attempt 4: 2 minutes delay
Attempt 5: Move to FAILED status
```

### Error Codes
| Code | Description |
|------|-------------|
| `KB_001` | File upload failed |
| `KB_002` | Invalid file type |
| `KB_003` | File too large |
| `KB_004` | S3 upload failed |
| `KB_005` | Document not found |
| `KB_006` | Document parsing failed |
| `KB_007` | Embedding generation failed |
| `KB_008` | Vector storage failed |

---

## Production Considerations

### Scaling
```yaml
# docker-compose.prod.yml
services:
  ai-engine-worker:
    command: python -m app.workers.embedding_worker
    deploy:
      replicas: 3  # Scale workers independently
```

### Monitoring
- Worker health endpoint
- Job queue depth metrics
- Processing time metrics
- Failed job alerts

### Security
- S3 bucket policy (private, VPC access only)
- Pre-signed URLs expire in 15 minutes
- Document virus scanning (optional)
- File type validation server-side

---

## Implementation Order

1. **Phase 7.A** - Backend document upload (foundation)
2. **Phase 7.B** - AI-Engine worker (core processing)
3. **Phase 7.C** - Cross-service communication (connect them)
4. **Phase 7.D** - Socket.io integration (real-time updates)
5. **Phase 7.E** - Frontend UI (user interface)

Each phase builds on the previous. Complete verification before moving to next phase.
