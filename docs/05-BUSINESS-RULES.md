# Business Rules

## Overview

All business rules must be enforced on the backend (service layer) to maintain data integrity. Frontend validation is for user experience only and must not be relied upon for security or correctness.

## Rule 1: Status Transition Validation

**Rule**: Only valid status transitions are allowed.

**Valid Transitions**:
```
OPEN → IN_REVIEW
IN_REVIEW → APPROVED
IN_REVIEW → REJECTED
APPROVED → COMPLETED
```

**Invalid Transitions** (examples):
- OPEN → APPROVED (must go through IN_REVIEW)
- APPROVED → REJECTED (cannot reverse approval)
- REJECTED → APPROVED (terminal state)
- COMPLETED → any other status (terminal state)
- REJECTED → COMPLETED (terminal state)

**Enforcement Location**: `returnService.ts` - `updateStatus()` function

**Validation Logic**:
```typescript
const validTransitions = {
  OPEN: ['IN_REVIEW'],
  IN_REVIEW: ['APPROVED', 'REJECTED'],
  APPROVED: ['COMPLETED'],
  REJECTED: [],
  COMPLETED: []
};

function canTransition(from: Status, to: Status): boolean {
  return validTransitions[from].includes(to);
}
```

**Error Response**: 409 Conflict
```json
{
  "error": {
    "message": "Invalid status transition from OPEN to APPROVED",
    "code": "INVALID_STATE_TRANSITION"
  }
}
```

---

## Rule 2: Approval Requires Resolution

**Rule**: When approving a return request, a resolution type must be specified.

**Valid Resolution Types**:
- REFUND
- REPLACEMENT
- STORE_CREDIT

**Requirements**:
- Status must be IN_REVIEW
- Resolution type must be provided
- Resolution type must be one of the three valid options

**Enforcement Location**: `returnService.ts` - `approveRequest()` function

**Validation Logic**:
```typescript
function validateApproval(status: Status, resolutionType?: ResolutionType) {
  if (status !== 'IN_REVIEW') {
    throw new Error('Request must be in IN_REVIEW status');
  }
  if (!resolutionType) {
    throw new Error('Resolution type is required for approval');
  }
}
```

**Error Response**: 400 Bad Request
```json
{
  "error": {
    "message": "Resolution type is required when approving a return request",
    "code": "VALIDATION_ERROR"
  }
}
```

---

## Rule 3: Refund Amount Validation

**Rule**: Refund requires an amount greater than zero. Non-refund resolutions must not contain a refund amount.

**When Resolution Type is REFUND**:
- `refundAmount` is required
- `refundAmount` must be an integer > 0 (representing cents)
- Example: 2999 represents $29.99

**When Resolution Type is REPLACEMENT or STORE_CREDIT**:
- `refundAmount` must be null or omitted
- Providing a refund amount is an error

**Enforcement Location**: `returnService.ts` - `approveRequest()` function

**Validation Logic**:
```typescript
function validateRefund(resolutionType: ResolutionType, refundAmount?: number) {
  if (resolutionType === 'REFUND') {
    if (!refundAmount || refundAmount <= 0) {
      throw new Error('Refund amount must be greater than zero');
    }
  } else {
    if (refundAmount !== null && refundAmount !== undefined) {
      throw new Error('Refund amount should only be provided for REFUND resolution type');
    }
  }
}
```

**Error Response**: 400 Bad Request
```json
{
  "error": {
    "message": "Refund amount is required when resolution type is REFUND",
    "code": "VALIDATION_ERROR"
  }
}
```

---

## Rule 4: Duplicate Active Return Prevention

**Rule**: A customer cannot have two active return requests for the same item on the same order.

**Active Request Definition**:
- Status is NOT `COMPLETED` or `REJECTED`
- `isDeleted` is `false`

**Duplicate Check Fields**:
- Same `customerEmail`
- Same `orderNumber`
- Same `itemSku`
- Different `id` (not checking against itself during updates)

**Enforcement Location**: `returnService.ts` - `createRequest()` and `updateRequest()` functions

**Validation Logic**:
```typescript
async function checkDuplicate(
  customerEmail: string,
  orderNumber: string,
  itemSku: string,
  excludeId?: string
): Promise<boolean> {
  const existing = await prisma.returnRequest.findFirst({
    where: {
      customerEmail,
      orderNumber,
      itemSku,
      isDeleted: false,
      status: { notIn: ['COMPLETED', 'REJECTED'] },
      id: excludeId ? { not: excludeId } : undefined
    }
  });
  return existing !== null;
}
```

**Error Response**: 409 Conflict
```json
{
  "error": {
    "message": "An active return request already exists for this item",
    "code": "DUPLICATE_RETURN"
  }
}
```

---

## Rule 5: Locked Fields After Decision

**Rule**: Customer and item details become locked once a request reaches APPROVED, REJECTED, or COMPLETED status.

**Locked Fields**:
- `customerName`
- `customerEmail`
- `orderNumber`
- `itemName`
- `itemSku`
- `returnReason`

**When Fields Are Locked**:
- Status is `APPROVED`, `REJECTED`, or `COMPLETED`

**What Can Still Be Modified**:
- Status (following valid transitions)
- Notes can still be added

**Enforcement Location**: `returnService.ts` - `updateRequest()` function

**Validation Logic**:
```typescript
function canEditFields(status: Status): boolean {
  return status === 'OPEN' || status === 'IN_REVIEW';
}

function validateFieldUpdate(currentStatus: Status, fieldsToUpdate: string[]) {
  const lockedFields = ['customerName', 'customerEmail', 'orderNumber', 'itemName', 'itemSku', 'returnReason'];
  const attemptingToUpdateLockedFields = fieldsToUpdate.some(field => lockedFields.includes(field));
  
  if (!canEditFields(currentStatus) && attemptingToUpdateLockedFields) {
    throw new Error('Cannot edit request details after it has been approved, rejected, or completed');
  }
}
```

**Error Response**: 409 Conflict
```json
{
  "error": {
    "message": "Cannot edit request details after it has been approved",
    "code": "LOCKED_FIELDS"
  }
}
```

---

## Rule 6: Notes Are Immutable

**Rule**: Notes can be added at any stage but cannot be edited or deleted.

**Allowed Operations**:
- ✅ Add new note (at any status)
- ✅ Read notes
- ❌ Edit existing note
- ❌ Delete note

**Enforcement Location**: No delete endpoint provided; no edit endpoint for notes

**Implementation**: Simply don't expose update or delete endpoints for notes.

---

## Rule 7: Soft Delete Eligibility

**Rule**: Only OPEN or REJECTED return requests can be removed.

**Allowed for Soft Delete**:
- Status is `OPEN`
- Status is `REJECTED`

**NOT Allowed for Soft Delete**:
- Status is `IN_REVIEW` (being actively worked on)
- Status is `APPROVED` (commitments have been made)
- Status is `COMPLETED` (fulfillment already occurred)

**Enforcement Location**: `returnService.ts` - `deleteRequest()` function

**Validation Logic**:
```typescript
function canDelete(status: Status): boolean {
  return status === 'OPEN' || status === 'REJECTED';
}

function validateDelete(status: Status) {
  if (!canDelete(status)) {
    throw new Error('Cannot delete return request in current status');
  }
}
```

**Error Response**: 409 Conflict
```json
{
  "error": {
    "message": "Cannot delete return request in current status",
    "code": "INVALID_OPERATION"
  }
}
```

---

## Rule 8: Soft Delete Implementation

**Rule**: Removal must be a soft delete. The record must remain in PostgreSQL.

**Soft Delete Behavior**:
- Set `isDeleted = true`
- Set `deletedAt = current timestamp`
- Record remains in database
- Excluded from normal queries

**Database Query Pattern**:
```typescript
// All normal queries must include this filter
where: {
  isDeleted: false,
  // ... other conditions
}
```

**Enforcement Location**: 
- `returnService.ts` - all read operations
- Database queries always include `isDeleted: false` filter

**Implementation**:
```typescript
async function softDelete(id: string) {
  await prisma.returnRequest.update({
    where: { id },
    data: {
      isDeleted: true,
      deletedAt: new Date()
    }
  });
}
```

---

## Rule 9: Hide Soft-Deleted Records

**Rule**: Removed requests must disappear from normal listings and direct fetching.

**Applies To**:
- List endpoints (GET /api/returns)
- Detail endpoints (GET /api/returns/[id])
- Search results
- Statistics (GET /api/stats)

**Does NOT Apply To**:
- Audit queries (if implemented in future)
- Admin recovery tools (if implemented in future)

**Enforcement Location**: All service layer read functions

**Implementation**:
```typescript
// List requests
async function listRequests(filters: Filters) {
  return await prisma.returnRequest.findMany({
    where: {
      isDeleted: false, // Always include
      ...filters
    }
  });
}

// Get single request
async function getRequest(id: string) {
  const request = await prisma.returnRequest.findFirst({
    where: {
      id,
      isDeleted: false // Treat as not found if deleted
    }
  });
  
  if (!request) {
    throw new Error('Return request not found');
  }
  
  return request;
}
```

---

## Rule 10: Consistent Error Responses

**Rule**: Backend errors must return appropriate HTTP status codes and consistent JSON error responses.

**Error Response Format**:
```json
{
  "error": {
    "message": "Human-readable error message",
    "code": "ERROR_CODE",
    "details": {} // Optional, for validation errors
  }
}
```

**HTTP Status Codes**:
- **400 Bad Request**: Validation errors, malformed input
- **404 Not Found**: Resource doesn't exist (or is soft-deleted)
- **409 Conflict**: Business rule violation (transitions, duplicates)
- **500 Internal Server Error**: Unexpected errors

**Enforcement Location**: API route handlers (error boundary)

**Implementation**:
```typescript
// In route handler
try {
  const result = await service.someOperation();
  return NextResponse.json({ data: result }, { status: 200 });
} catch (error) {
  if (error instanceof ValidationError) {
    return NextResponse.json(
      { error: { message: error.message, code: 'VALIDATION_ERROR' } },
      { status: 400 }
    );
  }
  if (error instanceof NotFoundError) {
    return NextResponse.json(
      { error: { message: error.message, code: 'NOT_FOUND' } },
      { status: 404 }
    );
  }
  if (error instanceof ConflictError) {
    return NextResponse.json(
      { error: { message: error.message, code: error.code } },
      { status: 409 }
    );
  }
  return NextResponse.json(
    { error: { message: 'Internal server error', code: 'INTERNAL_ERROR' } },
    { status: 500 }
  );
}
```

---

## Rule 11: Server-Side Data Operations

**Rule**: Search, filtering, sorting, and pagination must execute in PostgreSQL, not in the browser.

**NOT Allowed**:
- Fetching all records to frontend and filtering in JavaScript
- Client-side pagination over full dataset
- Client-side sorting

**Required**:
- SQL WHERE clauses for filtering
- SQL ORDER BY for sorting
- SQL LIMIT/OFFSET for pagination
- Return only requested page of data

**Enforcement Location**: `returnService.ts` - `listRequests()` function

**Implementation**:
```typescript
async function listRequests(params: ListParams) {
  const { page, limit, search, status, returnReason, sortBy, sortOrder } = params;
  
  const where: Prisma.ReturnRequestWhereInput = {
    isDeleted: false,
    ...(status && { status }),
    ...(returnReason && { returnReason }),
    ...(search && {
      OR: [
        { customerName: { contains: search, mode: 'insensitive' } },
        { customerEmail: { contains: search, mode: 'insensitive' } },
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { reference: { contains: search, mode: 'insensitive' } }
      ]
    })
  };
  
  const [items, total] = await Promise.all([
    prisma.returnRequest.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit
    }),
    prisma.returnRequest.count({ where })
  ]);
  
  return { items, total };
}
```

---

## Business Rule Summary Table

| # | Rule | Enforcement Layer | Error Code | HTTP Status |
|---|------|-------------------|------------|-------------|
| 1 | Valid status transitions only | Service | INVALID_STATE_TRANSITION | 409 |
| 2 | Approval requires resolution | Service | VALIDATION_ERROR | 400 |
| 3 | Refund amount validation | Service | VALIDATION_ERROR | 400 |
| 4 | No duplicate active returns | Service | DUPLICATE_RETURN | 409 |
| 5 | Locked fields after decision | Service | LOCKED_FIELDS | 409 |
| 6 | Notes are immutable | API (no endpoints) | - | - |
| 7 | Soft delete eligibility | Service | INVALID_OPERATION | 409 |
| 8 | Soft delete (not hard) | Service | - | - |
| 9 | Hide soft-deleted records | Service | NOT_FOUND | 404 |
| 10 | Consistent error responses | API | - | varies |
| 11 | Server-side data operations | Service | - | - |

## Testing Business Rules

Each business rule should have dedicated test cases:

### Rule 1 Tests
- ✅ Valid transitions succeed
- ❌ OPEN → APPROVED fails
- ❌ REJECTED → APPROVED fails
- ❌ COMPLETED → IN_REVIEW fails

### Rule 2 Tests
- ❌ Approve without resolution type fails
- ✅ Approve with valid resolution succeeds
- ❌ Approve when not IN_REVIEW fails

### Rule 3 Tests
- ❌ REFUND without amount fails
- ❌ REFUND with amount = 0 fails
- ❌ REPLACEMENT with amount fails
- ✅ REFUND with amount > 0 succeeds
- ✅ REPLACEMENT without amount succeeds

### Rule 4 Tests
- ❌ Create duplicate active return fails
- ✅ Create return for different item succeeds
- ✅ Create return after first is COMPLETED succeeds
- ✅ Create return after first is REJECTED succeeds

### Rule 5 Tests
- ❌ Edit APPROVED request customer name fails
- ❌ Edit REJECTED request item name fails
- ✅ Edit OPEN request fields succeeds
- ✅ Edit IN_REVIEW request fields succeeds
- ✅ Add note to APPROVED request succeeds

### Rule 6 Tests
- ✅ Add note succeeds
- ❌ No endpoint exists for editing notes
- ❌ No endpoint exists for deleting notes

### Rule 7 Tests
- ✅ Delete OPEN request succeeds
- ✅ Delete REJECTED request succeeds
- ❌ Delete IN_REVIEW request fails
- ❌ Delete APPROVED request fails
- ❌ Delete COMPLETED request fails

### Rule 8 & 9 Tests
- ✅ Soft delete sets isDeleted = true
- ✅ Soft delete sets deletedAt timestamp
- ✅ Record remains in database
- ✅ Deleted request not in list results
- ❌ Get deleted request returns 404
- ✅ Stats exclude deleted requests

### Rule 10 Tests
- ✅ Validation errors return 400
- ✅ Not found returns 404
- ✅ Business rule violations return 409
- ✅ Unexpected errors return 500
- ✅ All errors return JSON with message and code

### Rule 11 Tests
- ✅ Pagination query uses LIMIT and OFFSET
- ✅ Search query uses WHERE clause
- ✅ Filtering query uses WHERE clause
- ✅ Sorting query uses ORDER BY
- ✅ Only requested page data is returned

## Priority for Implementation

**Critical (Must implement first)**:
1. Rule 1: Status transitions
2. Rule 4: Duplicate prevention
3. Rule 8 & 9: Soft delete
4. Rule 11: Server-side operations

**High Priority**:
5. Rule 2: Approval validation
6. Rule 3: Refund validation
7. Rule 10: Error handling

**Medium Priority**:
8. Rule 5: Locked fields
9. Rule 7: Delete eligibility

**Implicit**:
10. Rule 6: Notes immutability (by design)

This business rules document serves as:
- ✅ Implementation checklist
- ✅ Testing specification
- ✅ Interview talking points
- ✅ Validation reference
