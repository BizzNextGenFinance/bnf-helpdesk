# MVP User Roles

## Overview
For MVP (Release 1), we have 4 user roles. Keeping it simple - can expand in future releases.

## Roles

### 1. Customer (External)
- **Who:** BNF loan customers
- **Channels:** WhatsApp, Web Chat
- **Responsibilities:**
  - Ask questions about loans, EMI, payments
  - Raise complaints/grievances
  - Track complaint status
  - Provide feedback

### 2. Support Staff (Internal)
- **Who:** Customer Service team members
- **Channel:** Employee Portal
- **Responsibilities:**
  - View assigned case queue
  - Take over conversations from AI (human handover)
  - Respond to customer queries
  - Investigate complaints
  - Record findings and evidence
  - Resolve cases
  - Escalate to GRO when needed

### 3. GRO - Grievance Redressal Officer (Internal)
- **Who:** Senior officer (RBI mandated role)
- **Channel:** Employee Portal
- **Responsibilities:**
  - Monitor team workload and SLA compliance
  - Approve resolutions (maker-checker)
  - Handle escalated cases
  - Oversee regulatory/sensitive cases
  - Review quality of resolutions
  - Reassign cases if needed
  - Final authority for grievance closure

> **Note:** For MVP, GRO also handles Supervisor duties. Can be split into separate roles in future if team grows.

### 4. Admin (Internal)
- **Who:** System Administrator / IT team
- **Channel:** Admin Portal
- **Responsibilities:**
  - User management (create, edit, activate/deactivate users)
  - Role assignment
  - Configure complaint categories (taxonomy)
  - Configure SLA rules
  - Manage queues and routing rules
  - Manage knowledge base (add/update/delete documents)
  - Manage response templates
  - System settings
  - Future: Model selection for AI

---

## Role Hierarchy

```
Admin (System Config)
   |
  GRO (Operations Head + Compliance)
   |
Support Staff (Case Handling)
   |
Customer (External)
```

---

## Access Control Summary

| Feature | Customer | Support Staff | GRO | Admin |
|---------|----------|---------------|-----|-------|
| WhatsApp/Web Chat | Yes | No | No | No |
| View Own Cases | Yes | - | - | - |
| Employee Portal | No | Yes | Yes | Yes |
| View Assigned Queue | - | Yes | Yes | No |
| View All Cases | - | No | Yes | No |
| Resolve Cases | - | Yes | Yes | No |
| Approve Resolutions | - | No | Yes | No |
| Escalate Cases | - | Yes | - | No |
| Reassign Cases | - | No | Yes | No |
| View Dashboards | - | Own | Team | System |
| User Management | - | No | No | Yes |
| System Config | - | No | No | Yes |
| Knowledge Base Mgmt | - | No | No | Yes |

---

## Future Considerations (Release 2+)

Roles that may be added later:
- **Supervisor** - Split from GRO for team management
- **Compliance Officer** - Dedicated regulatory monitoring
- **Branch User** - Register complaints on behalf of walk-in customers
- **PNO (Principal Nodal Officer)** - Senior escalation authority
- **AI Operations** - Model monitoring and AI quality

---

*Document Version: 1.0*
*Last Updated: 2026-11-19*
*Status: Finalized for MVP*
