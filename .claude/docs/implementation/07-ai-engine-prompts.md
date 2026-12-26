# BNF Helpdesk - AI Engine: 7.2 Configuration & System Prompts

## Overview
This module implements **production-grade** system prompt management and feature flags for the AI Engine, designed to handle thousands of concurrent users.

## Production-Grade Design

### Thread Safety Strategy: Copy-on-Write
Both services use an **immutable cache with atomic swaps**:
- **Reads are lock-free** - No mutex acquisition on `get_system_prompt()` or `is_enabled()`
- **Writers atomically swap** the entire cache object
- **No reader blocking** - Existing reads complete with old cache, new reads get new cache
- Scales linearly with concurrent users

### Stress Test Results (40 tests passing)
- 10,000 concurrent prompt reads: **~13,000 reads/sec**
- 100,000 concurrent flag checks: **~130,000 checks/sec**
- Zero errors under concurrent read/write load
- Input sanitization verified under stress

## Deliverables Completed

### 1. System Prompt Templates
Location: `ai-engine/app/prompts/templates/`

| File | Purpose |
|------|---------|
| `system_base.txt` | Base system prompt defining AI behavior, rules, and guardrails |
| `authenticated.txt` | Additional context added when customer is authenticated |
| `tools_section.txt` | Documentation of available tools for the LLM |

### 2. Prompt Versioning System
Location: `ai-engine/app/prompts/versions/`

- JSON config files (e.g., `v1.0.0.json`) define prompt versions
- Each version specifies which templates to use
- Supports multiple versions for A/B testing
- Change detection via SHA256 hash

### 3. Prompt Manager Service
Location: `ai-engine/app/prompts/prompt_manager.py`

**Interface:** `IPromptManager`
```python
def get_system_prompt(context: PromptContext) -> str
def get_prompt_version() -> PromptVersion
def list_versions() -> List[PromptVersion]
def set_active_version(version: str) -> bool
def reload_prompts() -> None
```

**Features:**
- Thread-safe singleton pattern
- Dynamic variable injection using `{variable}` syntax
- Hot reload without restart
- Automatic authenticated context injection

### 4. Feature Flags Service
Location: `ai-engine/app/core/feature_flags.py`

**Flags Available:**
| Category | Flag | Purpose |
|----------|------|---------|
| Global | `ai_enabled` | Master AI kill switch |
| Global | `rag_enabled` | RAG/knowledge base toggle |
| Global | `tools_enabled` | Tool calling toggle |
| Channel | `whatsapp_ai_enabled` | WhatsApp AI toggle |
| Channel | `web_chat_ai_enabled` | Web chat AI toggle |
| Tools | `tool_<name>` | Individual tool toggles |

**Features:**
- Thread-safe in-memory storage
- Fail-safe defaults (all enabled)
- Helper methods for channel/tool checking

### 5. API Endpoints

#### Prompts API (`/api/v1/prompts`)
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/version` | GET | Get current active prompt version |
| `/versions` | GET | List all available versions |

#### Admin API (`/api/v1/admin`)
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/prompts/reload` | POST | Hot reload prompts from disk |
| `/prompts/version` | POST | Switch active prompt version |
| `/flags` | GET | Get all feature flag states |
| `/flags/{flag_name}` | PUT | Set a feature flag |
| `/flags/reset` | POST | Reset flags to defaults |

## Configuration

### Environment Variables
```bash
# Prompts
PROMPT_VERSION=1.0.0
PROMPT_DIR=app/prompts

# Feature Flags (defaults, can be toggled at runtime)
AI_ENABLED=true
RAG_ENABLED=true
TOOLS_ENABLED=true
WHATSAPP_AI_ENABLED=true
WEB_CHAT_AI_ENABLED=true
```

## Usage Examples

### Generate System Prompt
```python
from app.prompts import get_prompt_manager, PromptContext

manager = get_prompt_manager()
context = PromptContext(
    is_authenticated=True,
    customer_id="CUST123",
    customer_name="John Doe",
    channel="WEB_CHAT"
)
prompt = manager.get_system_prompt(context)
```

### Check Feature Flags
```python
from app.core import get_feature_flag_service, FeatureFlag

service = get_feature_flag_service()

# Check if AI is enabled
if service.is_enabled(FeatureFlag.AI_ENABLED):
    # Process with AI
    pass

# Check channel
if service.is_channel_enabled("WHATSAPP"):
    # Process WhatsApp message
    pass

# Get enabled tools
enabled_tools = service.get_enabled_tools(["search_kb", "get_loan"])
```

### Hot Reload Prompts
```bash
curl -X POST http://localhost:8000/api/v1/admin/prompts/reload
```

### Toggle Feature Flag
```bash
curl -X PUT http://localhost:8000/api/v1/admin/flags/ai_enabled \
  -H "Content-Type: application/json" \
  -d '{"enabled": false}'
```

## Files Created

```
ai-engine/
├── app/
│   ├── core/
│   │   └── feature_flags.py        # Feature flag service
│   ├── prompts/
│   │   ├── __init__.py             # Module exports
│   │   ├── prompt_manager.py       # Prompt management service
│   │   ├── templates/
│   │   │   ├── system_base.txt     # Base system prompt
│   │   │   ├── authenticated.txt   # Auth context template
│   │   │   └── tools_section.txt   # Tools documentation
│   │   └── versions/
│   │       └── v1.0.0.json         # Version config
│   └── api/
│       └── routes/
│           ├── prompts.py          # Prompts API endpoints
│           └── admin.py            # Admin API endpoints
└── tests/
    ├── test_prompt_manager.py      # Prompt manager tests (14 tests)
    ├── test_feature_flags.py       # Feature flags tests (19 tests)
    ├── test_concurrent_stress.py   # Stress tests (7 tests)
    ├── test_api_prompts.py         # API endpoint tests
    └── conftest.py                 # Pytest configuration
```

## Test Results
- **40 tests passing** (33 unit + 7 stress tests)
- Coverage: Prompt loading, variable injection, version switching, hot reload, feature flags, singleton behavior, thread safety
- Stress tests: High concurrency reads, reads during writes, input sanitization under load, thread pool simulation

## Security Notes
- Admin endpoints have auth placeholder (`_check_admin_auth`)
- In production, implement proper JWT/API key validation
- Feature flags default to enabled (fail-safe design)
- Input sanitization: User data with `$`, `{`, `}` is escaped to prevent template injection

## RBI Compliance: Data Privacy & Smart Information Sharing

The system prompt includes comprehensive data privacy rules compliant with RBI guidelines for NBFCs. These rules follow the principle: **"Share what's actionable, protect what's exploitable"**.

### Why This Matters
- Chat logs are insecure (screenshots, screen-sharing, unauthorized access)
- RBI mandates data minimization for digital channels
- Full loan numbers + amounts = identity theft risk
- Regulatory audits require demonstrable data protection

### Field Sensitivity Classification

#### 🔴 NEVER Share in Chat (High Sensitivity)
| Field | Masking Rule |
|-------|--------------|
| Full Loan Account Number | Show last 4 digits only: "Loan ending in **0001**" |
| Customer ID | Never mention (internal identifier) |
| Mobile Number | Never repeat back (already verified) |
| Email Address | Never repeat back |
| Full EMI Schedule | Summary only, redirect to email/portal |
| Full Payment History | Last payment only, redirect for full history |
| Principal/Interest Breakdown | Don't itemize |

#### 🟡 Share with Context (Medium Sensitivity)
| Field | Rule |
|-------|------|
| Interest Rate | Can share (in customer's agreement) |
| Days Past Due (DPD) | Natural language: "15 days overdue" not "DPD: 15" |
| Payment Reference | Last 4 characters only |
| Tenure | Can share |
| EMI Count | Can share: "3 of 24 EMIs paid" |

#### 🟢 Safe to Share (Low Sensitivity - Actionable)
| Field | Rationale |
|-------|-----------|
| Next EMI Amount | Customer needs this to make payment |
| Next EMI Date | Actionable information |
| Total Overdue Amount | Single figure needed to clear dues |
| Outstanding Balance | Needed for prepayment queries |
| Loan Status | Basic status (active/closed) |
| Last Payment Date & Status | Confirmation only |
| Product/Scheme | Non-sensitive |

### Response Patterns

**EMI Inquiry:**
```
✅ "Your next EMI of ₹23,500 is due on 15th January 2027."
❌ "Here's your full schedule: EMI 1: ₹23,500, EMI 2: ₹23,500..."
```

**EMI Schedule Request:**
```
✅ "You've paid 3 out of 24 EMIs. Your next EMI of ₹23,500 is due on 15th Jan.
   For the complete schedule, I can send it to your registered email. Would you like that?"
❌ Lists all 24 EMIs with amounts
```

**Loan Number Inquiry:**
```
✅ "Your loan account ending in **0001** (Product: LAP, Tenure: 24 months)"
❌ "Your loan number is LANLAPBMUM00000001"
```

### Secure Channel Redirect

When customers request detailed data, AI offers three options:
1. 📧 Send to registered email
2. 🌐 View on BNF customer portal
3. 👤 Connect with agent for verified call

### Edge Case: Persistent Requests

If customer insists on full details after redirect:
- Reiterate security policy
- Offer email as "quickest option"
- If still insistent → Agent handover
- **NEVER dump full data in chat**

## Production Considerations

### Current Limitations
1. **Single-instance only** - In-memory feature flags don't sync across pods
2. **No persistence** - Feature flag state lost on restart

### Future Improvements for Multi-Instance (K8s)
1. **Redis-backed Feature Flags** - Implement `RedisFeatureFlagService` for distributed state
2. **Prompt Storage** - Consider S3/database for prompt templates instead of local files
3. **Cache Invalidation** - Add pub/sub for prompt reload notification across pods

### Scaling Characteristics
| Component | Concurrency | Scaling |
|-----------|------------|---------|
| `get_system_prompt()` | Lock-free | Linear with CPUs |
| `is_enabled()` | Lock-free | Linear with CPUs |
| `reload_prompts()` | Serialized | Single-writer |
| `set_flag()` | Serialized | Single-writer |

## Changelog

| Date | Change |
|------|--------|
| 2026-12-26 | Added comprehensive RBI-compliant data privacy rules with field-by-field masking guidelines |
| 2026-11-21 | Initial implementation with prompt management and feature flags |

## Next Steps
1. **7.3 Tool Definitions** - Define tool schemas for LLM
2. **7.4 Conversation Orchestrator** - Main chat processing pipeline
3. **7.5 RAG Integration** - Knowledge base search
