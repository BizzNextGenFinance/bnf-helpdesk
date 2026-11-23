# Low-Level Design (LLD) - BNF Helpdesk

## Overview

This folder contains the low-level design documents for BNF Helpdesk implementation.

**HLD Reference:** [../hld/00-index.md](../hld/00-index.md)  
**Phase:** MVP (Release 1)

---

## Document Structure

| # | File | Description | Status |
|---|------|-------------|--------|
| 01 | [Database Schema](01-database-schema.md) | Tables, relationships, indexes, constraints | Complete |
| 02 | [API Contracts](02-api-contracts.md) | REST endpoints, request/response schemas, WebSocket events | Complete |
| 03 | [Service Interfaces](03-service-interfaces.md) | Repository and service layer interfaces, DTOs | Complete |
| 04 | [Event Definitions](04-event-definitions.md) | Domain events for event-driven architecture | Complete |
| 05 | [Error Codes](05-error-codes.md) | Standardized error codes and messages | Complete |
| 06 | [Security Design](06-security-design.md) | Authentication, authorization, encryption | Complete |

---

## Quick Reference

### Database Summary

| Aspect | Count |
|--------|-------|
| Tables | 22 |
| Enum Types | 17 |
| Foreign Keys | ~40 |
| Indexes | ~55 |

### Core Tables

| Table | Purpose |
|-------|---------|
| users | Staff users (Admin, GRO, Supervisor, Agent) |
| cases | Complaint/ticket records |
| conversations | Chat sessions |
| messages | Individual messages |
| queues | Work queues for routing |
| categories | Complaint categories |
| case_sla_records | SLA tracking per case |

---

## Design Principles

1. **Repository Pattern** - Abstract database layer
2. **Interface-based DI** - Depend on abstractions
3. **UUID Primary Keys** - Distributed-friendly
4. **Soft Deletes** - Audit trail preservation
5. **Event-Driven** - Cross-cutting concerns via events

---

*Document Version: 1.0*  
*Last Updated: 2026-11-21*  
*Status: Complete*
