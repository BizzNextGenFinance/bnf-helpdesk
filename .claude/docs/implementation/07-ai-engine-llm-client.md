# AI Engine - Module 7.1: LLM Client Workflow

## Overview

The LLM Client is the core component that connects the AI Engine to AWS Bedrock (Claude). It's designed for production use with thousands of concurrent users.

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              AI Engine Service                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────┐    ┌──────────────────────────────────────────────────┐   │
│  │   FastAPI   │    │              BedrockLLMClient                     │   │
│  │   Routes    │───▶│  ┌────────────┐  ┌────────────┐  ┌────────────┐  │   │
│  │             │    │  │ Semaphore  │  │  Circuit   │  │  Thread    │  │   │
│  │ /api/v1/    │    │  │ (10 max)   │  │  Breaker   │  │  Pool (15) │  │   │
│  │  - health   │    │  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘  │   │
│  │  - chat     │    │        │               │               │         │   │
│  │  - metrics  │    │        └───────────────┼───────────────┘         │   │
│  └─────────────┘    │                        ▼                         │   │
│                     │              ┌──────────────────┐                │   │
│                     │              │  Retry Handler   │                │   │
│                     │              │  (3 attempts +   │                │   │
│                     │              │   exp backoff)   │                │   │
│                     │              └────────┬─────────┘                │   │
│                     │                       │                          │   │
│                     │              ┌────────▼─────────┐                │   │
│                     │              │ ChatBedrockConverse              │   │
│                     │              │   (LangChain)    │                │   │
│                     │              └────────┬─────────┘                │   │
│                     └──────────────────────┼───────────────────────────┘   │
│                                            │                               │
└────────────────────────────────────────────┼───────────────────────────────┘
                                             │
                                             ▼
                                   ┌──────────────────┐
                                   │   AWS Bedrock    │
                                   │  (Claude Haiku)  │
                                   │   ap-south-1     │
                                   └──────────────────┘
```

## Request Flow

```
User Request
     │
     ▼
┌─────────────────────────────────────────────────────────────────┐
│ 1. RECEIVE REQUEST                                              │
│    - Generate request_id for tracing                            │
│    - Convert messages to LangChain format                       │
│    - Log: "[req_123] Chat request: 3 messages, max_tokens=100"  │
└─────────────────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────────────┐
│ 2. CONCURRENCY CONTROL (Semaphore)                              │
│    - If slots available → proceed                               │
│    - If all 10 slots busy → wait in queue                       │
│    - Prevents overwhelming AWS Bedrock                          │
└─────────────────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────────────┐
│ 3. CIRCUIT BREAKER CHECK                                        │
│    ┌──────────┐     ┌──────────┐     ┌──────────┐              │
│    │  CLOSED  │────▶│   OPEN   │────▶│HALF-OPEN │              │
│    │ (normal) │     │(5 fails) │     │(30s wait)│              │
│    └──────────┘     └──────────┘     └──────────┘              │
│         ▲                                  │                    │
│         └──────────(2 successes)───────────┘                    │
│                                                                 │
│    If OPEN → Fail fast with "Circuit breaker open" error        │
└─────────────────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────────────┐
│ 4. RETRY LOOP (max 3 attempts)                                  │
│                                                                 │
│    for attempt in [1, 2, 3]:                                    │
│        try:                                                     │
│            response = call_bedrock()  ──────────────────────┐   │
│            return response                                  │   │
│        except ThrottlingError:                              │   │
│            record_rate_limit()                              │   │
│            backoff = random(0, 2^attempt)  # Full jitter    │   │
│            sleep(backoff)                                   │   │
│        except AuthError:                                    │   │
│            raise immediately (no retry)                     │   │
│        except TimeoutError:                                 │   │
│            record_circuit_failure()                         │   │
│            backoff and retry                                │   │
└─────────────────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────────────┐
│ 5. EXECUTE IN THREAD POOL                                       │
│    - LangChain client is synchronous                            │
│    - Run in dedicated thread pool (15 workers)                  │
│    - Wrap with asyncio timeout (30s default)                    │
│    - Prevents blocking the async event loop                     │
└─────────────────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────────────┐
│ 6. PROCESS RESPONSE                                             │
│    - Extract content, tokens, stop_reason                       │
│    - Record metrics (latency, tokens, success)                  │
│    - Update circuit breaker (record success)                    │
│    - Log: "[req_123] Response: 50 tokens, 500ms"                │
└─────────────────────────────────────────────────────────────────┘
     │
     ▼
  Response
```

## Component Details

### 1. Interface (ILLMClient)

```python
class ILLMClient(ABC):
    async def chat(messages, system_prompt, max_tokens, temperature, request_id) -> LLMResponse
    async def health_check() -> dict
    def get_metrics() -> dict
```

### 2. Schemas

```python
# Input
class Message:
    role: "user" | "assistant" | "system"
    content: str

# Output
class LLMResponse:
    content: str
    input_tokens: int
    output_tokens: int
    model: str
    stop_reason: str
```

### 3. Exceptions Hierarchy

```
AIEngineError (AI_001)
└── LLMError (AI_100)
    ├── LLMConnectionError (AI_101)
    ├── LLMTimeoutError (AI_102)
    ├── LLMRateLimitError (AI_103)
    ├── LLMAuthenticationError (AI_104)
    ├── LLMModelNotFoundError (AI_105)
    ├── LLMInvalidRequestError (AI_106)
    ├── LLMContentFilterError (AI_107)
    └── LLMContextLengthError (AI_108)
```

### 4. Circuit Breaker States

```
CLOSED ──(5 failures)──▶ OPEN ──(30s timeout)──▶ HALF-OPEN
   ▲                                                  │
   └────────────────(2 successes)─────────────────────┘
```

| State | Behavior |
|-------|----------|
| CLOSED | Normal operation, requests flow through |
| OPEN | All requests fail fast, no calls to Bedrock |
| HALF-OPEN | Allow limited requests to test recovery |

### 5. Metrics Collected

```python
{
    "total_requests": 1000,
    "successful_requests": 985,
    "failed_requests": 15,
    "success_rate": 0.985,
    "avg_latency_ms": 450.5,
    "total_tokens_used": 125000,
    "circuit_breaker_trips": 2,
    "rate_limit_hits": 12,
    "circuit_breaker_state": "closed",
    "model": "in.anthropic.claude-haiku-4-5-20251001-v1:0"
}
```

## Configuration

| Setting | Default | Description |
|---------|---------|-------------|
| `BEDROCK_MODEL_ID` | `in.anthropic.claude-haiku-4-5-20251001-v1:0` | Model/inference profile |
| `AWS_REGION` | `ap-south-1` | AWS region |
| `LLM_TIMEOUT_SECONDS` | `30` | Request timeout |
| `LLM_MAX_RETRIES` | `3` | Retry attempts |
| `LLM_MAX_CONCURRENT` | `10` | Max parallel requests |
| `LLM_THREAD_POOL_SIZE` | `15` | Thread pool workers |
| `MAX_TOKENS` | `4096` | Default max response tokens |
| `TEMPERATURE` | `0.3` | Default sampling temperature |

## API Endpoints

### Health Check
```
GET /api/v1/health/llm

Response:
{
    "status": "connected",
    "model": "in.anthropic.claude-haiku-4-5-20251001-v1:0",
    "latency_ms": 450,
    "circuit_breaker": "closed"
}
```

### Metrics
```
GET /api/v1/metrics/llm

Response:
{
    "total_requests": 1000,
    "success_rate": 0.985,
    "avg_latency_ms": 450.5,
    "circuit_breaker_state": "closed",
    ...
}
```

## Error Handling Flow

```
AWS Bedrock Error
       │
       ▼
┌──────────────────────────────────────────────────┐
│              Error Classification                 │
├──────────────────────────────────────────────────┤
│                                                  │
│  ThrottlingException ──▶ LLMRateLimitError       │
│       │                      │                   │
│       │                      ▼                   │
│       │               Record rate_limit_hit      │
│       │               Retry with backoff         │
│       │                                          │
│  AccessDenied ──────▶ LLMAuthenticationError     │
│       │                      │                   │
│       │                      ▼                   │
│       │               Fail immediately           │
│       │               (no retry)                 │
│       │                                          │
│  ValidationError ───▶ LLMInvalidRequestError     │
│       │                      │                   │
│       │                      ▼                   │
│       │               Fail immediately           │
│       │                                          │
│  Timeout ───────────▶ LLMTimeoutError            │
│       │                      │                   │
│       │                      ▼                   │
│       │               Record circuit failure     │
│       │               Retry with backoff         │
│       │                                          │
│  Other ─────────────▶ LLMError                   │
│                              │                   │
│                              ▼                   │
│                       Retry with backoff         │
└──────────────────────────────────────────────────┘
```

## Usage Example

```python
from app.services import get_llm_client
from app.schemas import Message

async def handle_customer_query(query: str, conversation_id: str):
    client = get_llm_client()
    
    response = await client.chat(
        messages=[
            Message(role="user", content=query)
        ],
        system_prompt="You are a helpful BNF customer service agent.",
        max_tokens=500,
        temperature=0.3,
        request_id=f"conv_{conversation_id}"
    )
    
    return response.content
```

## Production Checklist

- [x] Connection pooling via reusable client
- [x] Concurrency control with semaphore
- [x] Circuit breaker for fault tolerance
- [x] Exponential backoff with jitter
- [x] Request ID tracing in logs
- [x] Metrics collection for monitoring
- [x] Thread-safe singleton
- [x] Graceful error handling
- [x] Health check endpoint
- [x] Metrics endpoint

## Next Steps (Module 7.2+)

1. **Tool Integration** - Add tools for loan lookup, case creation
2. **RAG Setup** - Knowledge base for FAQs
3. **Conversation Manager** - Multi-turn context handling
4. **Intent Classification** - Route queries appropriately
5. **Streaming** - Real-time response streaming
