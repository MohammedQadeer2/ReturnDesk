# Data Flow

## Overview

This document details the complete data flow for each major operation in ReturnDesk, from user interaction through to database persistence and back to the UI.

## Common Flow Pattern

All operations follow this general pattern:

```
User Action → React Component → API Route → Zod Validation → Service Layer → Prisma → PostgreSQL
                                                                    ↓
PostgreSQL → Prisma → Service Layer → API Route → JSON Response → React Component → UI Update
```

---

## Flow 1: Create Return Request

User creates a new return request from the UI.

### Steps

1. **User fills form**: Customer details, order info, item details, return reason
2. **Frontend validation**: Check required fields (Zod on client)
3. **Submit**: POST request to `/api/returns`
4. **API receives request**: Route handler extracts body
5. **Zod validation**: Validate request schema
6. **Check duplicates**: Service queries for existing active returns
7. **Generate reference**: Create unique reference code (e.g., RET-2024-001234)
8. **Insert record**: Prisma creates new ReturnRequest with status OPEN
9. **Return response**: API returns created request with 201 status
10. **UI updates**: Show success message, redirect to request details

### Sequence Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant A as API Route
    participant V as Zod
    participant S as Service
    participant P as Prisma
    participant D as Database

    U->>C: Fill form and submit
    C->>C: Client-side validation
    C->>A: POST /api/returns
    A->>V: Validate request body
    V-->>A: Valid ✓
    A->>S: createRequest(data)
    S->>P: findFirst (check duplicate)
    P->>D: SELECT WHERE ...
    D-->>P: No duplicates found
    P-->>S: null
    S->>S: generateReference()
    S->>P: create({ data })
    P->>D: INSERT INTO return_requests
    D-->>P: New record
    P-->>S: ReturnRequest
    S-->>A: ReturnRequest
    A-->>C: 201 Created { data }
    C->>C: Update UI
    C->>U: Show success + redirect
```

### Error Scenarios

**Duplicate Return**:
- Service finds existing active return for same customer/order/item
- Throws ConflictError
- API returns 409 with DUPLICATE_RETURN code

**Validation Error**:
- Zod validation fails (invalid email, missing field)
- API returns 400 with VALIDATION_ERROR code

---

## Flow 2: List Return Requests (with Search, Filter, Sort, Pagination)

User views the return requests list with various filters applied.

### Steps

1. **User navigates to list**: Opens returns page
2. **User applies filters**: Select status, reason, enter search term, choose sort
3. **Frontend builds query**: Construct URL parameters
4. **Request sent**: GET to `/api/returns?page=1&limit=20&status=APPROVED&search=john`
5. **API parses params**: Extract and validate query parameters
6. **Service builds query**: Construct Prisma where/orderBy/skip/take
7. **Execute queries**: Parallel count and find operations
8. **Return paginated data**: Items + pagination metadata
9. **UI renders table**: Display results with pagination controls

### Sequence Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant A as API Route
    participant V as Zod
    participant S as Service
    participant P as Prisma
    participant D as Database

    U->>C: Apply filters/search/sort
    C->>A: GET /api/returns?filters...
    A->>V: Validate query params
    V-->>A: Valid ✓
    A->>S: listRequests(params)
    S->>S: Build WHERE clause
    
    par Parallel Queries
        S->>P: findMany({ where, orderBy, skip, take })
        P->>D: SELECT ... WHERE ... ORDER BY ... LIMIT ... OFFSET ...
        D-->>P: Rows
        P-->>S: ReturnRequest[]
    and
        S->>P: count({ where })
        P->>D: SELECT COUNT(*) WHERE ...
        D-->>P: Count
        P-->>S: number
    end
    
    S->>S: Calculate pagination metadata
    S-->>A: { items, pagination }
    A-->>C: 200 OK { data }
    C->>C: Render table
    C->>U: Display results
```

### Query Construction Example

```typescript
// Search: "john"
// Status filter: "APPROVED"
// Sort: createdAt DESC
// Page 2, 20 per page

const where = {
  isDeleted: false,
  status: 'APPROVED',
  OR: [
    { customerName: { contains: 'john', mode: 'insensitive' } },
    { customerEmail: { contains: 'john', mode: 'insensitive' } },
    { orderNumber: { contains: 'john', mode: 'insensitive' } },
    { reference: { contains: 'john', mode: 'insensitive' } }
  ]
};

const items = await prisma.returnRequest.findMany({
  where,
  orderBy: { createdAt: 'desc' },
  skip: 20, // (page - 1) * limit
  take: 20
});

const total = await prisma.returnRequest.count({ where });
```

---

## Flow 3: View Request Details

User clicks on a return request to view full details including notes.

### Steps

1. **User clicks request**: From list or direct URL
2. **Request sent**: GET to `/api/returns/[id]`
3. **API extracts ID**: From URL parameter
4. **Service fetches request**: Query with notes included
5. **Check deleted**: Return 404 if isDeleted = true
6. **Return data**: Complete request with chronological notes
7. **UI renders details**: Show all fields and notes timeline

### Sequence Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant A as API Route
    participant S as Service
    participant P as Prisma
    participant D as Database

    U->>C: Click request
    C->>A: GET /api/returns/:id
    A->>S: getRequest(id)
    S->>P: findFirst({ where: { id, isDeleted: false }, include: { notes } })
    P->>D: SELECT ... LEFT JOIN notes ...
    D-->>P: Request + Notes
    P-->>S: ReturnRequest | null
    
    alt Request found
        S-->>A: ReturnRequest
        A-->>C: 200 OK { data }
        C->>U: Display details page
    else Request not found or deleted
        S-->>A: throw NotFoundError
        A-->>C: 404 Not Found
        C->>U: Show error message
    end
```

---

## Flow 4: Update Request Details

User edits customer or item information (only allowed for OPEN and IN_REVIEW status).

### Steps

1. **User clicks edit**: Opens edit form with current values
2. **User modifies fields**: Change customer name, item details, etc.
3. **Submit**: PATCH to `/api/returns/[id]`
4. **Validate request**: Zod validates updated fields
5. **Check status**: Service verifies status allows editing
6. **Check locked fields**: Ensure not trying to edit after approval
7. **Check duplicates**: If changing key fields, verify no duplicate
8. **Update record**: Prisma updates with new values
9. **Return updated**: API returns updated request
10. **UI updates**: Show success, refresh display

### Sequence Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant A as API Route
    participant V as Zod
    participant S as Service
    participant P as Prisma
    participant D as Database

    U->>C: Edit and submit form
    C->>A: PATCH /api/returns/:id
    A->>V: Validate partial update
    V-->>A: Valid ✓
    A->>S: updateRequest(id, data)
    S->>P: findFirst({ where: { id, isDeleted: false } })
    P->>D: SELECT ...
    D-->>P: Current request
    P-->>S: ReturnRequest
    S->>S: Check if fields are locked
    
    alt Fields locked (APPROVED/REJECTED/COMPLETED)
        S-->>A: throw ConflictError
        A-->>C: 409 Conflict
        C->>U: Show error
    else Fields editable
        S->>P: Check duplicate if key fields changed
        P->>D: SELECT COUNT(*)...
        D-->>P: 0
        S->>P: update({ where: { id }, data })
        P->>D: UPDATE return_requests SET ...
        D-->>P: Updated record
        P-->>S: ReturnRequest
        S-->>A: ReturnRequest
        A-->>C: 200 OK { data }
        C->>U: Show success + refresh
    end
```

---

## Flow 5: Approve Request

User approves a return request with resolution details.

### Steps

1. **User clicks Approve**: Opens approval modal/form
2. **User selects resolution**: REFUND, REPLACEMENT, or STORE_CREDIT
3. **User enters refund amount**: If REFUND selected
4. **Submit**: POST to `/api/returns/[id]/approve`
5. **Validate resolution**: Check resolution type and refund amount rules
6. **Check status**: Must be IN_REVIEW
7. **Update status**: Set status to APPROVED, save resolution
8. **Add system note**: Auto-add note documenting approval
9. **Return updated**: API returns approved request
10. **UI updates**: Show new status, resolution badge

### Sequence Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant A as API Route
    participant V as Zod
    participant S as Service
    participant P as Prisma
    participant D as Database

    U->>C: Fill approval form
    C->>A: POST /api/returns/:id/approve
    A->>V: Validate resolution + amount
    V-->>A: Valid ✓
    A->>S: approveRequest(id, resolution, amount)
    S->>P: findFirst({ where: { id, isDeleted: false } })
    P->>D: SELECT ...
    D-->>P: Current request
    P-->>S: ReturnRequest
    
    alt Status is IN_REVIEW
        S->>S: Validate refund rules
        alt Validation passes
            S->>P: update (transaction)
            Note over S,P: 1. Update request<br/>2. Add approval note
            P->>D: BEGIN TRANSACTION
            P->>D: UPDATE return_requests SET status = 'APPROVED'...
            P->>D: INSERT INTO notes ...
            P->>D: COMMIT
            D-->>P: Updated request
            P-->>S: ReturnRequest
            S-->>A: ReturnRequest
            A-->>C: 200 OK { data }
            C->>U: Show success
        else Validation fails
            S-->>A: throw ValidationError
            A-->>C: 400 Bad Request
            C->>U: Show error
        end
    else Status not IN_REVIEW
        S-->>A: throw ConflictError
        A-->>C: 409 Conflict
        C->>U: Show error
    end
```

### Refund Validation Logic

```typescript
if (resolutionType === 'REFUND') {
  if (!refundAmount || refundAmount <= 0) {
    throw new ValidationError('Refund amount must be greater than zero');
  }
} else {
  if (refundAmount) {
    throw new ValidationError('Refund amount should only be provided for REFUND');
  }
}
```

---

## Flow 6: Reject Request

User rejects a return request with optional reason.

### Steps

1. **User clicks Reject**: Opens rejection modal/form
2. **User enters reason** (optional): Explanation for rejection
3. **Submit**: POST to `/api/returns/[id]/reject`
4. **Check status**: Must be IN_REVIEW
5. **Update status**: Set status to REJECTED
6. **Add note**: If reason provided, add as note
7. **Return updated**: API returns rejected request
8. **UI updates**: Show REJECTED badge

### Sequence Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant A as API Route
    participant S as Service
    participant P as Prisma
    participant D as Database

    U->>C: Confirm rejection
    C->>A: POST /api/returns/:id/reject
    A->>S: rejectRequest(id, reason?)
    S->>P: findFirst({ where: { id, isDeleted: false } })
    P->>D: SELECT ...
    D-->>P: Current request
    P-->>S: ReturnRequest
    
    alt Status is IN_REVIEW
        S->>P: update (transaction)
        Note over S,P: 1. Update status<br/>2. Add rejection note if reason provided
        P->>D: BEGIN TRANSACTION
        P->>D: UPDATE return_requests SET status = 'REJECTED'...
        
        opt Reason provided
            P->>D: INSERT INTO notes ...
        end
        
        P->>D: COMMIT
        D-->>P: Updated request
        P-->>S: ReturnRequest
        S-->>A: ReturnRequest
        A-->>C: 200 OK { data }
        C->>U: Show success
    else Status not IN_REVIEW
        S-->>A: throw ConflictError
        A-->>C: 409 Conflict
        C->>U: Show error
    end
```

---

## Flow 7: Complete Request

User marks an approved request as completed.

### Steps

1. **User clicks Complete**: From request details page
2. **User adds note** (optional): Completion details
3. **Submit**: POST to `/api/returns/[id]/complete`
4. **Check status**: Must be APPROVED
5. **Update status**: Set status to COMPLETED
6. **Add note**: If provided
7. **Return updated**: API returns completed request
8. **UI updates**: Show COMPLETED badge

### Sequence Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant A as API Route
    participant S as Service
    participant P as Prisma
    participant D as Database

    U->>C: Confirm completion
    C->>A: POST /api/returns/:id/complete
    A->>S: completeRequest(id, note?)
    S->>P: findFirst({ where: { id, isDeleted: false } })
    P->>D: SELECT ...
    D-->>P: Current request
    P-->>S: ReturnRequest
    
    alt Status is APPROVED
        S->>P: update (transaction)
        P->>D: BEGIN TRANSACTION
        P->>D: UPDATE return_requests SET status = 'COMPLETED'...
        
        opt Note provided
            P->>D: INSERT INTO notes ...
        end
        
        P->>D: COMMIT
        D-->>P: Updated request
        P-->>S: ReturnRequest
        S-->>A: ReturnRequest
        A-->>C: 200 OK { data }
        C->>U: Show success
    else Status not APPROVED
        S-->>A: throw ConflictError
        A-->>C: 409 Conflict
        C->>U: Show error
    end
```

---

## Flow 8: Add Note

User adds a timestamped note to a return request (can be done at any status).

### Steps

1. **User enters note**: In notes section of details page
2. **Submit**: POST to `/api/returns/[id]/notes`
3. **Validate content**: Must not be empty, max 1000 chars
4. **Check request exists**: Verify return request is not deleted
5. **Insert note**: Prisma creates note with current timestamp
6. **Return note**: API returns created note
7. **UI updates**: Append to notes list

### Sequence Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant A as API Route
    participant V as Zod
    participant S as Service
    participant P as Prisma
    participant D as Database

    U->>C: Type and submit note
    C->>A: POST /api/returns/:id/notes
    A->>V: Validate content
    V-->>A: Valid ✓
    A->>S: addNote(returnRequestId, content)
    S->>P: findFirst({ where: { id, isDeleted: false } })
    P->>D: SELECT ...
    D-->>P: Request exists
    P-->>S: ReturnRequest
    S->>P: create({ data: { returnRequestId, content } })
    P->>D: INSERT INTO notes ...
    D-->>P: New note
    P-->>S: Note
    S-->>A: Note
    A-->>C: 201 Created { data }
    C->>C: Append to notes list
    C->>U: Show new note
```

---

## Flow 9: Soft Delete Request

User removes a return request (only OPEN or REJECTED allowed).

### Steps

1. **User clicks Delete**: Confirms deletion
2. **Submit**: DELETE to `/api/returns/[id]`
3. **Check status**: Must be OPEN or REJECTED
4. **Soft delete**: Set isDeleted = true, deletedAt = now
5. **Return confirmation**: API returns deleted record info
6. **UI updates**: Remove from list or redirect

### Sequence Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant A as API Route
    participant S as Service
    participant P as Prisma
    participant D as Database

    U->>C: Confirm deletion
    C->>A: DELETE /api/returns/:id
    A->>S: deleteRequest(id)
    S->>P: findFirst({ where: { id, isDeleted: false } })
    P->>D: SELECT ...
    D-->>P: Current request
    P-->>S: ReturnRequest
    
    alt Status allows deletion (OPEN or REJECTED)
        S->>P: update({ where: { id }, data: { isDeleted: true, deletedAt: now } })
        P->>D: UPDATE return_requests SET isDeleted = true ...
        D-->>P: Updated record
        P-->>S: ReturnRequest
        S-->>A: { id, reference, isDeleted, deletedAt }
        A-->>C: 200 OK { data }
        C->>C: Remove from UI or redirect
        C->>U: Show success
    else Status disallows deletion
        S-->>A: throw ConflictError
        A-->>C: 409 Conflict
        C->>U: Show error
    end
```

---

## Flow 10: Load Dashboard Statistics

User views the dashboard with aggregated statistics.

### Steps

1. **User navigates to dashboard**: Loads home page
2. **Request sent**: GET to `/api/stats`
3. **Service aggregates**: Multiple count queries grouped by status and reason
4. **Return stats**: Counts by status, reason, and totals
5. **UI renders charts**: Display stats visually

### Sequence Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant A as API Route
    participant S as Service
    participant P as Prisma
    participant D as Database

    U->>C: Navigate to dashboard
    C->>A: GET /api/stats
    A->>S: getStats()
    
    par Multiple Aggregation Queries
        S->>P: groupBy({ by: ['status'], _count: true, where: { isDeleted: false } })
        P->>D: SELECT status, COUNT(*) ... GROUP BY status
        D-->>P: Status counts
        P-->>S: Array<{ status, _count }>
    and
        S->>P: groupBy({ by: ['returnReason'], _count: true, where: { isDeleted: false } })
        P->>D: SELECT returnReason, COUNT(*) ... GROUP BY returnReason
        D-->>P: Reason counts
        P-->>S: Array<{ returnReason, _count }>
    and
        S->>P: count({ where: { isDeleted: false } })
        P->>D: SELECT COUNT(*) ...
        D-->>P: Total count
        P-->>S: number
    and
        S->>P: count({ where: { isDeleted: false, createdAt: { gte: last7Days } } })
        P->>D: SELECT COUNT(*) WHERE createdAt >= ...
        D-->>P: Recent count
        P-->>S: number
    end
    
    S->>S: Format results
    S-->>A: StatsResponse
    A-->>C: 200 OK { data }
    C->>C: Render charts/cards
    C->>U: Display dashboard
```

---

## State Transition Flow Diagram

Shows all possible status changes and what triggers them.

```mermaid
stateDiagram-v2
    [*] --> OPEN: Create Request
    
    OPEN --> IN_REVIEW: User moves to review
    OPEN --> [*]: Soft delete
    
    IN_REVIEW --> APPROVED: Approve with resolution
    IN_REVIEW --> REJECTED: Reject request
    IN_REVIEW --> OPEN: Move back to open
    
    APPROVED --> COMPLETED: Complete fulfillment
    
    REJECTED --> [*]: Soft delete
    
    COMPLETED --> [*]: Terminal state
    
    note right of OPEN
        Can edit all fields
        Can add notes
        Can soft delete
    end note
    
    note right of IN_REVIEW
        Can edit all fields
        Can add notes
        Cannot delete
    end note
    
    note right of APPROVED
        Cannot edit customer/item fields
        Can add notes
        Cannot delete
    end note
    
    note right of REJECTED
        Cannot edit customer/item fields
        Can add notes
        Can soft delete
    end note
    
    note right of COMPLETED
        Cannot edit customer/item fields
        Can add notes
        Cannot delete
    end note
```

---

## Transaction Usage

Transactions are used to ensure data consistency for multi-step operations:

### When Transactions Are Used

1. **Approval**: Update request status + add approval note
2. **Rejection with reason**: Update request status + add rejection note
3. **Completion with note**: Update request status + add completion note

### Transaction Example

```typescript
await prisma.$transaction([
  prisma.returnRequest.update({
    where: { id },
    data: { status: 'APPROVED', resolutionType, refundAmount }
  }),
  prisma.note.create({
    data: {
      returnRequestId: id,
      content: `Request approved with ${resolutionType} resolution`
    }
  })
]);
```

---

## Error Propagation Flow

```
Error Occurs → Service throws typed error → API catches error → Maps to HTTP status → Returns JSON error → Frontend displays to user
```

### Error Types and Mapping

| Service Error | HTTP Status | Error Code |
|--------------|-------------|------------|
| ValidationError | 400 | VALIDATION_ERROR |
| NotFoundError | 404 | NOT_FOUND |
| DuplicateError | 409 | DUPLICATE_RETURN |
| ConflictError | 409 | INVALID_STATE_TRANSITION |
| LockedFieldsError | 409 | LOCKED_FIELDS |
| Generic Error | 500 | INTERNAL_ERROR |

---

## Performance Considerations

### Database Query Optimization
- Use indexes for frequently filtered fields
- Parallel queries for list + count
- Include relations in single query when needed
- Use transactions for atomic multi-step operations

### Frontend Optimization
- Debounce search input (300ms)
- Cache dashboard stats (refresh on interval)
- Optimistic UI updates where safe
- Loading states during async operations

This data flow documentation provides:
- ✅ Complete request/response cycle understanding
- ✅ Visual sequence diagrams for interview clarity
- ✅ Error handling patterns
- ✅ Transaction usage examples
- ✅ Performance optimization notes
