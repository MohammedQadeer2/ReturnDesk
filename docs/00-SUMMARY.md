# ReturnDesk - Architecture Summary

## Quick Overview

ReturnDesk is a returns management application built as a **modular monolith** using Next.js, React, TypeScript, PostgreSQL, and Prisma. It enables support agents to manage customer return requests through a complete lifecycle from creation to completion.

---

## Proposed Architecture

### High-Level Structure

```
┌─────────────────────────────────────────────────────────┐
│                     USER BROWSER                         │
└────────────────────────┬────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────┐
│                   PRESENTATION LAYER                     │
│         React Components + Pages (Next.js)               │
│  - Dashboard  - List  - Details  - Create/Edit Forms     │
└────────────────────────┬────────────────────────────────┘
                         │ HTTP/JSON
                         ▼
┌─────────────────────────────────────────────────────────┐
│                      API LAYER                           │
│           Next.js Route Handlers + Zod                   │
│        /api/returns  /api/stats  /api/returns/[id]       │
└────────────────────────┬────────────────────────────────┘
                         │ Function Calls
                         ▼
┌─────────────────────────────────────────────────────────┐
│                   SERVICE LAYER                          │
│                  Business Logic                          │
│   returnService  noteService  statsService  validation   │
└────────────────────────┬────────────────────────────────┘
                         │ Prisma Client API
                         ▼
┌─────────────────────────────────────────────────────────┐
│                  DATA ACCESS LAYER                       │
│                   Prisma ORM                             │
│        Type-safe queries, Migrations, Schema             │
└────────────────────────┬────────────────────────────────┘
                         │ SQL
                         ▼
┌─────────────────────────────────────────────────────────┐
│                   DATABASE LAYER                         │
│                   PostgreSQL                             │
│         Tables: return_requests, notes                   │
└─────────────────────────────────────────────────────────┘
```

### Layer Responsibilities

**Presentation**: UI rendering, user interaction, client-side state  
**API**: Request validation, error handling, HTTP responses  
**Service**: Business rules, workflows, orchestration  
**Data Access**: Database queries, type safety  
**Database**: Persistence, integrity, indexing

---

## Database Relationships

### Entity Relationship

```
┌─────────────────────────┐
│    ReturnRequest        │
│─────────────────────────│
│ id (PK)                 │◄───┐
│ reference (Unique)      │    │
│ customerName            │    │
│ customerEmail           │    │
│ orderNumber             │    │
│ itemName                │    │
│ itemSku                 │    │
│ returnReason (enum)     │    │ One-to-Many
│ status (enum)           │    │
│ resolutionType (enum)   │    │
│ refundAmount            │    │
│ isDeleted               │    │
│ deletedAt               │    │
│ createdAt               │    │
│ updatedAt               │    │
└─────────────────────────┘    │
                               │
                               │
                               │
┌─────────────────────────┐    │
│        Note             │    │
│─────────────────────────│    │
│ id (PK)                 │    │
│ content                 │    │
│ createdAt               │    │
│ returnRequestId (FK)    │────┘
└─────────────────────────┘
```

### Key Relationships
- **One ReturnRequest** has **Many Notes** (one-to-many)
- **Cascade Delete**: Deleting a return request deletes all associated notes
- **Foreign Key**: `returnRequestId` in Note references `id` in ReturnRequest

### Indexes for Performance
- Primary keys (automatic)
- `status`, `returnReason`, `customerEmail`, `orderNumber`, `reference`, `isDeleted`, `createdAt`
- Composite: `[customerEmail, orderNumber, itemSku, status]` for duplicate checking

---

## Main Data Flow

### Create Return Request Flow

```
User fills form
    ↓
Client validation (Zod)
    ↓
POST /api/returns
    ↓
API validates (Zod)
    ↓
Service: Check for duplicates
    ↓
Service: Generate reference (RET-2024-001234)
    ↓
Service: Create in database (Prisma)
    ↓
PostgreSQL: INSERT INTO return_requests
    ↓
Return created request
    ↓
UI: Show success, redirect to details
```

### Approval Flow

```
User clicks Approve
    ↓
Modal: Select resolution type + amount
    ↓
POST /api/returns/:id/approve
    ↓
API validates resolution data (Zod)
    ↓
Service: Get current request
    ↓
Service: Validate status is IN_REVIEW
    ↓
Service: Validate refund rules
    ↓
Service: Transaction START
    ├─ Update status to APPROVED
    └─ Add approval note
Service: Transaction COMMIT
    ↓
Return updated request
    ↓
UI: Show success, refresh page
```

### List with Filters Flow

```
User applies filters (status, reason, search)
    ↓
GET /api/returns?status=APPROVED&search=john&page=1
    ↓
API validates query params (Zod)
    ↓
Service: Build WHERE clause
    ↓
Prisma: findMany + count (parallel)
    ↓
PostgreSQL: 
    ├─ SELECT * FROM return_requests WHERE ... LIMIT 20 OFFSET 0
    └─ SELECT COUNT(*) FROM return_requests WHERE ...
    ↓
Service: Calculate pagination metadata
    ↓
Return { items[], pagination{} }
    ↓
UI: Render table + pagination controls
```

---

## Implementation Phases

### Phase 1: Setup & Database (2 hours)
- Initialize Next.js project
- Configure PostgreSQL
- Create Prisma schema
- Run migrations

**Deliverables**: Database ready, Prisma client generated

---

### Phase 2: Core API & Services (5 hours)
- Create service layer (returnService, noteService, statsService, validation)
- Create API endpoints with Zod validation
- Implement all business rules

**Deliverables**: All endpoints functional, testable with Postman

---

### Phase 3: UI Components (4 hours)
- Build base UI components (Button, Input, Badge, Table, Modal, etc.)
- Build domain components (StatusBadge, ReturnFilters, NotesList, etc.)
- Ensure responsive design

**Deliverables**: Complete component library

---

### Phase 4: Main Pages (5 hours)
- Dashboard with statistics
- List page with search/filter/sort/pagination
- Create request page
- Request details page with notes and actions
- Edit request page

**Deliverables**: Full user journey working

---

### Phase 5: Polish & Testing (4 hours)
- Manual testing of all flows
- Bug fixes
- UI polish
- Error handling verification

**Deliverables**: Stable, polished application

---

### Phase 6: Seed Data & Documentation (2 hours)
- Create seed script with 30+ requests
- Write comprehensive README
- Final checks

**Deliverables**: Demo-ready application

---

## Risky or Ambiguous Requirements

### 1. ⚠️ Duplicate Detection Scope
**Requirement**: "A customer cannot have two active requests for the same item on the same order"

**Ambiguity**: 
- What defines "same item"? (Using itemSku)
- What is "active"? (Not COMPLETED or REJECTED)
- Should we check email or some other customer identifier? (Using customerEmail)

**Resolution**: 
Check for existing request with:
- Same `customerEmail`
- Same `orderNumber`
- Same `itemSku`
- Status NOT IN (COMPLETED, REJECTED)
- `isDeleted = false`

---

### 2. ⚠️ Reference Code Generation
**Requirement**: "Generate a unique human-readable reference automatically"

**Ambiguity**:
- What format? (Using RET-YYYY-NNNNNN)
- How to ensure uniqueness? (Check database, regenerate if collision)
- Sequential or random? (Using sequential counter with year)

**Resolution**:
Format: `RET-2024-001234` where:
- RET = prefix
- 2024 = current year
- 001234 = padded sequential number

---

### 3. ⚠️ "Edit Request Details"
**Requirement**: "Edit request details before a decision"

**Ambiguity**:
- Which fields can be edited? (All customer and item fields)
- When exactly does editing become prohibited? (After APPROVED, REJECTED, or COMPLETED)
- Can status be changed via edit? (Yes, following valid transitions)

**Resolution**:
Editable fields (until terminal status):
- customerName, customerEmail
- orderNumber, itemName, itemSku
- returnReason
- status (following transition rules)

Locked after: APPROVED, REJECTED, or COMPLETED

---

### 4. ⚠️ Soft Delete Visibility
**Requirement**: "Removed requests must disappear from normal listings and direct fetching"

**Ambiguity**:
- Should they return 404 or indicate deleted? (Return 404)
- Should API endpoints accept a flag to show deleted? (No, not in MVP)
- Can deleted records be recovered? (No UI for it, but data persists)

**Resolution**:
- All GET endpoints filter `isDeleted = false`
- Deleted requests return 404 (appear as not found)
- Recovery can be added later via admin interface

---

### 5. ⚠️ Notes System
**Requirement**: "Add notes to requests"

**Ambiguity**:
- Who creates notes? (System and manual)
- Should notes track the author? (No, single-user system)
- Are notes required or optional? (Optional)
- Can notes be added at any status? (Yes)

**Resolution**:
- Notes are timestamped text entries
- No author tracking (no auth system)
- Notes can be added any time
- System auto-adds notes for approve/reject/complete actions

---

## Three Most Important Features to Implement First

### 1. 🔥 Database Schema + Core API (Priority: Critical)

**Why First**:
- Foundation for everything else
- Other features can't work without it
- Changes later are expensive

**Includes**:
- Prisma schema with enums
- Migrations
- Core CRUD endpoints (create, list, get, update, delete)
- Basic service layer

**Success Criteria**:
- Can create return request via API
- Can retrieve and list requests
- Soft delete working

**Risk if Skipped**: Nothing else can be built

---

### 2. 🔥 Status Workflow + Business Rules (Priority: Critical)

**Why Second**:
- Core differentiator of the application
- Tests understanding of state machines
- Demonstrates backend logic skills

**Includes**:
- Status transition validation
- Approve/Reject/Complete flows
- Refund amount validation
- Duplicate detection
- Locked fields enforcement

**Success Criteria**:
- Can move request through full lifecycle
- Invalid transitions are blocked
- All business rules enforced

**Risk if Skipped**: Application is just a CRUD form, not a workflow system

---

### 3. 🔥 List Page with Search/Filter/Pagination (Priority: Critical)

**Why Third**:
- Shows understanding of server-side operations
- Demonstrates scalable query patterns
- Most complex frontend component

**Includes**:
- Paginated list display
- Search across fields
- Status and reason filters
- Server-side query building
- Proper indexing

**Success Criteria**:
- Can search and find requests
- Filters work correctly
- Pagination doesn't load all records
- Fast with 100+ requests

**Risk if Skipped**: Demonstrates poor understanding of scalability

---

## Other Important Features (Implement After Top 3)

4. **Dashboard with Statistics** - Shows data aggregation skills
5. **Request Details with Notes** - Complete view of lifecycle
6. **UI Components Library** - Clean, reusable components
7. **Responsive Design** - Professional polish
8. **Error Handling** - Production-ready quality
9. **Seed Data** - Demonstrates realistic testing

---

## Key Success Metrics

By completion, you should be able to:

✅ **Demo the full workflow**:
- Create return → Move to review → Approve with resolution → Complete

✅ **Explain the architecture**:
- Why Next.js? Why Prisma? Why these layers?
- How does data flow from UI to database?

✅ **Defend business rules**:
- Why can't you skip IN_REVIEW?
- Why are fields locked after approval?
- Why soft delete instead of hard delete?

✅ **Discuss scalability**:
- How does pagination work?
- Why server-side filtering?
- Where are the indexes?

✅ **Show code quality**:
- Type-safe throughout
- Separated concerns
- Clear naming
- Documented

---

## Interview Talking Points

### Technical Architecture
- "We use a modular monolith with clear layer separation"
- "The service layer contains all business logic, keeping controllers thin"
- "Prisma provides type-safety from database to API"

### Database Design
- "We use PostgreSQL for ACID compliance and complex queries"
- "Soft delete preserves data for auditing while hiding records"
- "Indexes are placed on frequently filtered columns"

### Business Logic
- "Status transitions are enforced server-side with a validation map"
- "Duplicate detection uses a composite index for performance"
- "Transactions ensure atomic multi-step operations"

### Scalability
- "Pagination, filtering, and sorting happen in PostgreSQL, not the browser"
- "We only transfer the data the client needs"
- "Indexes support efficient querying even with thousands of records"

### Trade-offs
- "We chose simplicity over flexibility for the 24-hour timeline"
- "No authentication prioritizes core features over access control"
- "Manual testing instead of automated saves 4+ hours"

### Production Readiness
- "For production, we'd add authentication, automated tests, and monitoring"
- "The architecture supports adding these without major refactoring"

---

## Potential Questions & Answers

**Q: Why Next.js instead of separate frontend and backend?**  
A: Next.js allows us to build both in one codebase with shared types, simpler deployment, and no CORS issues. For a 24-hour assessment, this reduces complexity while still demonstrating full-stack skills.

**Q: How would this scale to 100,000 requests?**  
A: Current indexes and server-side operations support this. We'd add database connection pooling, consider read replicas, and potentially add caching for stats. The architecture doesn't need fundamental changes.

**Q: Why soft delete instead of hard delete?**  
A: Soft delete provides audit trail, data recovery, and meets compliance needs. The assignment explicitly requires it. We filter `isDeleted = false` in queries and use an index for performance.

**Q: What would you add for production?**  
A: Authentication (NextAuth.js), automated tests (Jest, Playwright), error monitoring (Sentry), logging, rate limiting, and CI/CD pipeline. The current architecture supports all of these additions.

**Q: How do you prevent duplicate returns?**  
A: Before creating, we check for existing active returns with the same customer email, order number, and item SKU. This uses a composite index for performance. Terminal states (COMPLETED, REJECTED) don't block new returns.

**Q: Why are some fields locked after approval?**  
A: Once approved, we've made a commitment (refund, replacement, etc.) based on the request details. Changing customer or item information after that point would invalidate the approval and resolution.

---

## What Makes This Solution Strong

✅ **Clear Architecture**: Easy to understand, explain, and extend  
✅ **Type Safety**: TypeScript + Prisma throughout  
✅ **Business Logic**: All rules enforced server-side  
✅ **Scalability**: Server-side operations, proper indexing  
✅ **Data Integrity**: Transactions, soft delete, constraints  
✅ **Code Quality**: Separated concerns, clear naming, documented  
✅ **Professional**: Realistic implementation, production-aware  
✅ **Interview-Ready**: Can explain every decision confidently  

---

## Documentation Map

1. **[Product Scope](01-PRODUCT-SCOPE.md)** - What we're building and why
2. **[System Architecture](02-SYSTEM-ARCHITECTURE.md)** - High-level design and layers
3. **[Database Design](03-DATABASE-DESIGN.md)** - Schema, relationships, indexes
4. **[API Design](04-API-DESIGN.md)** - Endpoints, requests, responses
5. **[Business Rules](05-BUSINESS-RULES.md)** - All validation and constraints
6. **[Data Flow](06-DATA-FLOW.md)** - How data moves through the system
7. **[Folder Structure](07-FOLDER-STRUCTURE.md)** - Code organization
8. **[Implementation Plan](08-IMPLEMENTATION-PLAN.md)** - Build phases and timeline
9. **[Testing Plan](09-TESTING-PLAN.md)** - Test cases and verification
10. **[Technical Decisions](10-TECHNICAL-DECISIONS.md)** - Why we chose each technology

---

## Next Steps

**You've completed the documentation phase!**

Before starting implementation:

1. **Review** all documentation files
2. **Clarify** any questions about requirements
3. **Verify** PostgreSQL is accessible
4. **Confirm** tech stack understanding
5. **Get approval** to begin coding

Once approved:
```bash
# Start with Phase 1
npx create-next-app@latest returndesk --typescript --tailwind --app
```

---

**Ready to build a production-quality returns management system!** 🚀
