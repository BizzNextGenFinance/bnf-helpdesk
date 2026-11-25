# Chatwoot UI Reference for BNF Helpdesk

This document provides a UI/UX reference based on [Chatwoot](https://github.com/chatwoot/chatwoot), an open-source customer engagement platform. We'll adapt their proven design patterns for BNF Helpdesk.

> **Note:** Chatwoot uses Vue.js; we're implementing in React. This document focuses on **design patterns and layouts**, not code.

---

## 1. Overall Layout Architecture

### Three-Column Layout (Primary Pattern)

```
┌────────────────────────────────────────────────────────────────────┐
│  Top Navigation Bar (optional - Chatwoot uses sidebar nav)         │
├──────────┬─────────────────────────────────┬───────────────────────┤
│          │                                 │                       │
│  LEFT    │         CENTER                  │       RIGHT           │
│  SIDEBAR │         MAIN CONTENT            │       PANEL           │
│          │                                 │                       │
│  - Nav   │  - Conversation/Case View       │  - Customer Info      │
│  - List  │  - Chat Messages                │  - Case Details       │
│          │  - Actions                      │  - History            │
│          │                                 │                       │
│  340px   │         Flexible                │       300-400px       │
│  fixed   │         (remaining)             │       collapsible     │
│          │                                 │                       │
└──────────┴─────────────────────────────────┴───────────────────────┘
```

### Responsive Behavior
- **Expanded Mode:** All 3 columns visible (desktop 1200px+)
- **Condensed Mode:** Toggle between list and detail view (tablet/mobile)
- **Right Panel:** Collapsible via toggle button

---

## 2. Chatwoot Directory Structure (For Reference)

```
app/javascript/dashboard/
├── api/                    # API integration layer
├── assets/                 # Static assets, SCSS
│   └── scss/
│       ├── _base.scss      # Foundation styles
│       ├── _next-colors.scss # Color palette
│       ├── _typography.scss  # Typography
│       └── app.scss        # Entry point
├── components/             # Reusable components
│   ├── base/               # Base UI components
│   ├── ui/                 # UI components (Banner, DatePicker, etc.)
│   ├── buttons/            # Button variants
│   ├── ChatList.vue        # Conversation list
│   ├── ConversationItem.vue # Single conversation card
│   ├── Modal.vue           # Modal dialog
│   └── ...
├── routes/dashboard/       # Page routes
│   ├── conversation/       # Chat/messaging pages
│   ├── contacts/           # Contact management
│   ├── settings/           # Admin settings
│   ├── reports/            # Analytics/reports
│   └── ...
├── store/                  # Vuex state management
└── composables/            # Reusable logic (like React hooks)
```

---

## 3. Key Screens Mapping

### Chatwoot → BNF Helpdesk

| Chatwoot Screen | BNF Helpdesk Equivalent | User Role |
|-----------------|-------------------------|-----------|
| Conversations List | Case List | Agent, Supervisor |
| Conversation View | Case Detail + Chat | Agent |
| Contact Panel | Customer Info Sidebar | Agent |
| Contacts Page | Customer Directory | Agent, Supervisor |
| Inbox Settings | Queue Configuration | Admin |
| Team Settings | User Management | Admin |
| Labels | Categories | Admin |
| Canned Responses | Response Templates | Admin, Agent |
| Reports | Dashboard & Analytics | Supervisor, Admin |
| Automation | SLA Rules, Assignment Rules | Admin |
| Agents | Staff Management | Admin |
| Audit Logs | Audit Trail | Admin, GRO |

---

## 4. Component Breakdown

### 4.1 Chat List Component

**Purpose:** Display list of conversations/cases with filters

**Structure:**
```
┌─────────────────────────────────┐
│ ChatListHeader                  │
│ ┌─────────────────────────────┐ │
│ │ Title + Stats + Filters     │ │
│ └─────────────────────────────┘ │
├─────────────────────────────────┤
│ ChatTypeTabs                    │
│ [ Mine ] [ Unassigned ] [ All ] │
├─────────────────────────────────┤
│ ConversationList                │
│ ┌─────────────────────────────┐ │
│ │ ConversationItem            │ │
│ │ ├─ Avatar                   │ │
│ │ ├─ Name + Last Message      │ │
│ │ ├─ Time + Unread Badge      │ │
│ │ └─ Labels/Tags              │ │
│ ├─────────────────────────────┤ │
│ │ ConversationItem            │ │
│ │ ...                         │ │
│ └─────────────────────────────┘ │
├─────────────────────────────────┤
│ BulkActions (when selected)     │
│ [ Assign ] [ Resolve ] [ Delete]│
└─────────────────────────────────┘
```

**Key Features:**
- Filter by assignee (Me, Unassigned, All)
- Sort by activity, unread
- Bulk selection & actions
- Infinite scroll / pagination
- Real-time updates

### 4.2 Conversation View (Chat)

**Purpose:** Display messages and allow interaction

**Structure:**
```
┌─────────────────────────────────────────┐
│ ConversationHeader                      │
│ [←] Customer Name    [Resolve] [More ▼] │
├─────────────────────────────────────────┤
│                                         │
│ Message List (scrollable)               │
│ ┌─────────────────────────────────────┐ │
│ │ [Avatar] Customer Message           │ │
│ │          Timestamp                  │ │
│ ├─────────────────────────────────────┤ │
│ │          Agent Response    [Avatar] │ │
│ │          Timestamp + Status         │ │
│ ├─────────────────────────────────────┤ │
│ │ --- Private Note (highlighted) ---  │ │
│ └─────────────────────────────────────┘ │
│                                         │
├─────────────────────────────────────────┤
│ Reply Box                               │
│ ┌─────────────────────────────────────┐ │
│ │ [Private] [Reply]                   │ │
│ │ ┌───────────────────────────────┐   │ │
│ │ │ Type message...               │   │ │
│ │ └───────────────────────────────┘   │ │
│ │ [Attach] [Emoji] [Template] [Send]  │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

**Key Features:**
- Message threading
- Private notes (internal only)
- Typing indicators
- Read receipts
- File attachments
- Canned responses
- Emoji picker

### 4.3 Contact/Customer Panel (Right Sidebar)

**Purpose:** Show customer details alongside conversation

**Structure:**
```
┌───────────────────────────┐
│ [×] Contact Details       │
├───────────────────────────┤
│      [Avatar]             │
│    Customer Name          │
│    customer@email.com     │
│    +91 98765 43210        │
├───────────────────────────┤
│ ▼ Conversation Info       │
│   Status: Open            │
│   Assigned: Agent Name    │
│   Priority: High          │
│   Category: Loan Query    │
│   Created: 2 hours ago    │
├───────────────────────────┤
│ ▼ Customer Attributes     │
│   Loan Number: LN12345    │
│   Customer ID: CUST001    │
│   Outstanding: ₹50,000    │
├───────────────────────────┤
│ ▼ Labels                  │
│   [VIP] [Payment Issue]   │
├───────────────────────────┤
│ ▼ Previous Cases          │
│   #BNF-001 - Resolved     │
│   #BNF-002 - Closed       │
├───────────────────────────┤
│ ▼ Shared Files            │
│   document.pdf            │
│   screenshot.png          │
└───────────────────────────┘
```

### 4.4 Settings Pages

**Common Pattern:**
```
┌───────────────────────────────────────────────────┐
│ Settings Header                                   │
│ [←] Settings > Users                              │
├─────────────┬─────────────────────────────────────┤
│             │                                     │
│ Settings    │  Content Area                       │
│ Nav         │                                     │
│             │  ┌─────────────────────────────┐    │
│ ○ Account   │  │ Users List / Form           │    │
│ ○ Users     │  │                             │    │
│ ○ Teams     │  │ [+ Add User]                │    │
│ ○ Queues    │  │                             │    │
│ ○ Categories│  │ ┌─────────────────────────┐ │    │
│ ○ SLA       │  │ │ User Row with Actions   │ │    │
│ ○ Templates │  │ └─────────────────────────┘ │    │
│             │  │                             │    │
│             │  └─────────────────────────────┘    │
│             │                                     │
└─────────────┴─────────────────────────────────────┘
```

---

## 5. UI Components Inventory

### Base Components (Build These First)

| Component | Description | Priority |
|-----------|-------------|----------|
| Button | Primary, Secondary, Danger, Ghost variants | P0 |
| Input | Text, Search, Textarea | P0 |
| Select | Dropdown, Multi-select | P0 |
| Modal | Dialog with header, body, footer | P0 |
| Table | Sortable, with pagination | P0 |
| Card | Container with header, body | P0 |
| Badge | Status, count indicators | P0 |
| Avatar | User/customer image | P0 |
| Tabs | Horizontal tab navigation | P0 |
| Tooltip | Hover information | P1 |
| Dropdown | Action menus | P0 |
| Toast/Snackbar | Notifications | P0 |
| Spinner/Loader | Loading states | P0 |
| Empty State | No data illustrations | P1 |

### Domain Components

| Component | Description |
|-----------|-------------|
| CaseCard | Single case in list |
| CaseList | List of cases with filters |
| ChatMessage | Single message bubble |
| ChatThread | Message list with scroll |
| ReplyBox | Message input area |
| CustomerPanel | Customer info sidebar |
| StatusBadge | Case status indicator |
| PriorityBadge | Priority indicator |
| SLAIndicator | SLA countdown/status |
| AgentAvatar | Agent with online status |
| QueueSelector | Queue dropdown |
| CategoryTree | Nested category selector |

---

## 6. Design System Notes

### Color Palette (Adapt for BNF)

```scss
// Chatwoot uses these patterns - adapt to BNF branding

// Primary
$primary-500: #1F93FF;  // Main brand color

// Status Colors
$success: #44CE4B;      // Resolved, Online
$warning: #FFCA28;      // SLA Warning, Pending
$danger: #FF4444;       // SLA Breach, Urgent
$info: #2196F3;         // Information

// Neutrals
$gray-50: #FAFAFA;      // Background
$gray-100: #F5F5F5;     // Cards
$gray-200: #EEEEEE;     // Borders
$gray-500: #9E9E9E;     // Secondary text
$gray-900: #212121;     // Primary text

// Case Status Colors
$status-new: #2196F3;
$status-open: #FF9800;
$status-pending: #9C27B0;
$status-resolved: #4CAF50;
$status-closed: #607D8B;
```

### Typography

```scss
// Font family
$font-family: 'Inter', -apple-system, sans-serif;

// Sizes
$text-xs: 12px;
$text-sm: 14px;
$text-base: 16px;
$text-lg: 18px;
$text-xl: 20px;
$text-2xl: 24px;

// Weights
$font-normal: 400;
$font-medium: 500;
$font-semibold: 600;
$font-bold: 700;
```

### Spacing

```scss
// Use 4px base unit (Tailwind default)
$space-1: 4px;
$space-2: 8px;
$space-3: 12px;
$space-4: 16px;
$space-6: 24px;
$space-8: 32px;
```

---

## 7. BNF Helpdesk Screen List

### Agent Screens
1. **Login** - Authentication
2. **Case List** - My cases, unassigned, all
3. **Case Detail** - Chat + actions
4. **Customer Info** - Right panel
5. **Queue View** - Cases by queue

### Supervisor Screens
1. **Team Dashboard** - Overview metrics
2. **SLA Monitor** - Cases approaching breach
3. **Agent Activity** - Who's online, workload
4. **Escalations** - Escalated cases
5. **Reports** - Performance metrics

### Admin Screens
1. **Dashboard** - System overview
2. **User Management** - CRUD users
3. **Queue Management** - Configure queues
4. **Category Management** - Configure categories
5. **SLA Configuration** - Set SLA rules
6. **Response Templates** - Canned responses
7. **System Settings** - App configuration
8. **Audit Logs** - Activity history

### GRO Screens
1. **Escalated Cases** - RBI escalations
2. **Compliance Dashboard** - Regulatory metrics
3. **Case Audit** - Detailed case review

---

## 8. Implementation Approach

### Phase 1: Foundation (Week 1)
- Project setup (Vite + React + TypeScript + Tailwind)
- Base UI components library
- Layout components (Sidebar, Header, Panel)
- Routing setup

### Phase 2: Core Agent UI (Week 2)
- Case list with filters
- Case detail view
- Chat interface
- Customer panel

### Phase 3: Admin UI (Week 3)
- Settings layout
- User management
- Queue/Category management
- SLA configuration

### Phase 4: Dashboards (Week 4)
- Supervisor dashboard
- Reports & analytics
- Real-time updates integration

---

## 9. Tech Stack for Frontend

```json
{
  "dependencies": {
    "react": "^18.x",
    "react-dom": "^18.x",
    "react-router-dom": "^6.x",
    "@tanstack/react-query": "^5.x",
    "socket.io-client": "^4.x",
    "tailwindcss": "^3.x",
    "lucide-react": "^0.x",
    "date-fns": "^3.x",
    "zod": "^3.x",
    "react-hook-form": "^7.x",
    "zustand": "^4.x",
    "@headlessui/react": "^2.x"
  }
}
```

---

## 10. References

- Chatwoot GitHub: https://github.com/chatwoot/chatwoot
- Chatwoot Demo: https://app.chatwoot.com
- Chatwoot Docs: https://www.chatwoot.com/docs

---

*Document created for BNF Helpdesk frontend development reference.*
