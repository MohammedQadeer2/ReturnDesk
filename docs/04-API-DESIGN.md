# API Design

## API Overview

All API endpoints follow RESTful conventions and return JSON responses. The API is exposed through Next.js Route Handlers in the `/api` directory.

## Base URL

```
http://localhost:3000/api
```

## Response Format

### Success Response
```json
{
  "data": { ... }
}
```

### Error Response
```json
{
  "error": {
    "message": "Human-readable error message",
    "code": "ERROR_CODE",
    "details": { ... } // Optional, for validation errors
  }
}
```

## HTTP Status Codes

- `200 OK` - Request succeeded
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid request data or validation error
- `404 Not Found` - Resource not found
- `409 Conflict` - Business rule violation (e.g., duplicate, invalid transition)
- `500 Internal Server Error` - Unexpected server error

## API Endpoints

### 1. Create Return Request

Create a new return request.

**Endpoint**: `POST /api/returns`

**Request Body**:
```json
{
  "customerName": "John Doe",
  "customerEmail": "john.doe@example.com",
  "orderNumber": "ORD-2024-12345",
  "itemName": "Blue Cotton T-Shirt",
  "itemSku": "SKU-BLUE-001",
  "returnReason": "SIZE_ISSUE"
}
```

**Validation Rules**:
- All fields required
- `customerEmail` must be valid email format
- `returnReason` must be one of: DAMAGED, WRONG_ITEM, SIZE_ISSUE, NOT_AS_DESCRIBED, CHANGED_MIND
- Cannot create duplicate active return for same customer/order/item

**Success Response** (201):
```json
{
  "data": {
    "id": "clx123abc456def789",
    "reference": "RET-2024-001234",
    "customerName": "John Doe",
    "customerEmail": "john.doe@example.com",
    "orderNumber": "ORD-2024-12345",
    "itemName": "Blue Cotton T-Shirt",
    "itemSku": "SKU-BLUE-001",
    "returnReason": "SIZE_ISSUE",
    "status": "OPEN",
    "resolutionType": null,
    "refundAmount": null,
    "isDeleted": false,
    "deletedAt": null,
    "createdAt": "2024-12-03T10:30:00.000Z",
    "updatedAt": "2024-12-03T10:30:00.000Z",
    "notes": []
  }
}
```

**Error Response** (409):
```json
{
  "error": {
    "message": "An active return request already exists for this item",
    "code": "DUPLICATE_RETURN"
  }
}
```

---

### 2. List Return Requests

Retrieve paginated list of return requests with search, filter, and sort capabilities.

**Endpoint**: `GET /api/returns`

**Query Parameters**:
- `page` (number, default: 1) - Page number
- `limit` (number, default: 20, max: 100) - Items per page
- `search` (string, optional) - Search in customer name, email, order number, or reference
- `status` (enum, optional) - Filter by status
- `returnReason` (enum, optional) - Filter by return reason
- `sortBy` (string, default: "createdAt") - Field to sort by
- `sortOrder` (string, default: "desc") - Sort direction (asc/desc)

**Example Request**:
```
GET /api/returns?page=1&limit=20&status=APPROVED&search=john&sortBy=createdAt&sortOrder=desc
```

**Success Response** (200):
```json
{
  "data": {
    "items": [
      {
        "id": "clx123abc456def789",
        "reference": "RET-2024-001234",
        "customerName": "John Doe",
        "customerEmail": "john.doe@example.com",
        "orderNumber": "ORD-2024-12345",
        "itemName": "Blue Cotton T-Shirt",
        "itemSku": "SKU-BLUE-001",
        "returnReason": "SIZE_ISSUE",
        "status": "APPROVED",
        "resolutionType": "REPLACEMENT",
        "refundAmount": null,
        "createdAt": "2024-12-03T10:30:00.000Z",
        "updatedAt": "2024-12-03T11:45:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "totalPages": 3,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

---

### 3. Get Return Request Details

Retrieve a single return request with all notes.

**Endpoint**: `GET /api/returns/[id]`

**Example Request**:
```
GET /api/returns/clx123abc456def789
```

**Success Response** (200):
```json
{
  "data": {
    "id": "clx123abc456def789",
    "reference": "RET-2024-001234",
    "customerName": "John Doe",
    "customerEmail": "john.doe@example.com",
    "orderNumber": "ORD-2024-12345",
    "itemName": "Blue Cotton T-Shirt",
    "itemSku": "SKU-BLUE-001",
    "returnReason": "SIZE_ISSUE",
    "status": "APPROVED",
    "resolutionType": "REPLACEMENT",
    "refundAmount": null,
    "isDeleted": false,
    "deletedAt": null,
    "createdAt": "2024-12-03T10:30:00.000Z",
    "updatedAt": "2024-12-03T11:45:00.000Z",
    "notes": [
      {
        "id": "note123",
        "content": "Customer contacted to verify address",
        "createdAt": "2024-12-03T10:35:00.000Z"
      },
      {
        "id": "note456",
        "content": "Replacement approved and processed",
        "createdAt": "2024-12-03T11:45:00.000Z"
      }
    ]
  }
}
```

**Error Response** (404):
```json
{
  "error": {
    "message": "Return request not found",
    "code": "NOT_FOUND"
  }
}
```

---

### 4. Update Return Request

Update customer or item details. Only allowed for OPEN and IN_REVIEW status.

**Endpoint**: `PATCH /api/returns/[id]`

**Request Body** (all fields optional):
```json
{
  "customerName": "John Smith",
  "customerEmail": "john.smith@example.com",
  "orderNumber": "ORD-2024-12345",
  "itemName": "Blue Cotton T-Shirt - Medium",
  "itemSku": "SKU-BLUE-002",
  "returnReason": "WRONG_ITEM",
  "status": "IN_REVIEW"
}
```

**Validation Rules**:
- Cannot update if status is APPROVED, REJECTED, or COMPLETED
- `status` can only transition to valid next states
- If changing status, must follow transition rules
- Email validation if provided

**Success Response** (200):
```json
{
  "data": {
    "id": "clx123abc456def789",
    "reference": "RET-2024-001234",
    "customerName": "John Smith",
    // ... updated fields
    "updatedAt": "2024-12-03T12:00:00.000Z"
  }
}
```

**Error Response** (409):
```json
{
  "error": {
    "message": "Cannot edit request after it has been approved",
    "code": "INVALID_STATE_TRANSITION"
  }
}
```

---

### 5. Add Note to Return Request

Add a timestamped note to a return request. Can be done at any status.

**Endpoint**: `POST /api/returns/[id]/notes`

**Request Body**:
```json
{
  "content": "Customer confirmed shipping address is correct"
}
```

**Validation Rules**:
- `content` required, max 1000 characters
- Cannot be empty or only whitespace

**Success Response** (201):
```json
{
  "data": {
    "id": "note789",
    "content": "Customer confirmed shipping address is correct",
    "createdAt": "2024-12-03T12:15:00.000Z",
    "returnRequestId": "clx123abc456def789"
  }
}
```

---

### 6. Approve Return Request

Approve a return request with resolution details.

**Endpoint**: `POST /api/returns/[id]/approve`

**Request Body**:
```json
{
  "resolutionType": "REFUND",
  "refundAmount": 2999
}
```

Or for non-refund resolutions:
```json
{
  "resolutionType": "REPLACEMENT"
}
```

**Validation Rules**:
- Current status must be IN_REVIEW
- `resolutionType` required: REFUND, REPLACEMENT, or STORE_CREDIT
- If REFUND, `refundAmount` required and must be > 0
- If REPLACEMENT or STORE_CREDIT, `refundAmount` must be null or omitted

**Success Response** (200):
```json
{
  "data": {
    "id": "clx123abc456def789",
    "reference": "RET-2024-001234",
    "status": "APPROVED",
    "resolutionType": "REFUND",
    "refundAmount": 2999,
    "updatedAt": "2024-12-03T12:30:00.000Z",
    // ... other fields
  }
}
```

**Error Response** (400):
```json
{
  "error": {
    "message": "Refund amount is required when resolution type is REFUND",
    "code": "VALIDATION_ERROR"
  }
}
```

**Error Response** (409):
```json
{
  "error": {
    "message": "Return request must be in IN_REVIEW status to be approved",
    "code": "INVALID_STATE_TRANSITION"
  }
}
```

---

### 7. Reject Return Request

Reject a return request.

**Endpoint**: `POST /api/returns/[id]/reject`

**Request Body** (optional):
```json
{
  "reason": "Item is outside return window"
}
```

**Validation Rules**:
- Current status must be IN_REVIEW
- `reason` optional, will be added as note if provided

**Success Response** (200):
```json
{
  "data": {
    "id": "clx123abc456def789",
    "reference": "RET-2024-001234",
    "status": "REJECTED",
    "updatedAt": "2024-12-03T12:45:00.000Z",
    // ... other fields
  }
}
```

**Error Response** (409):
```json
{
  "error": {
    "message": "Return request must be in IN_REVIEW status to be rejected",
    "code": "INVALID_STATE_TRANSITION"
  }
}
```

---

### 8. Complete Return Request

Mark an approved return as completed.

**Endpoint**: `POST /api/returns/[id]/complete`

**Request Body** (optional):
```json
{
  "note": "Refund processed to original payment method"
}
```

**Validation Rules**:
- Current status must be APPROVED
- `note` optional, will be added if provided

**Success Response** (200):
```json
{
  "data": {
    "id": "clx123abc456def789",
    "reference": "RET-2024-001234",
    "status": "COMPLETED",
    "updatedAt": "2024-12-03T13:00:00.000Z",
    // ... other fields
  }
}
```

**Error Response** (409):
```json
{
  "error": {
    "message": "Only approved return requests can be completed",
    "code": "INVALID_STATE_TRANSITION"
  }
}
```

---

### 9. Delete Return Request (Soft Delete)

Soft delete a return request. Only allowed for OPEN or REJECTED status.

**Endpoint**: `DELETE /api/returns/[id]`

**No Request Body**

**Validation Rules**:
- Current status must be OPEN or REJECTED
- Cannot delete APPROVED, COMPLETED, or IN_REVIEW requests

**Success Response** (200):
```json
{
  "data": {
    "id": "clx123abc456def789",
    "reference": "RET-2024-001234",
    "isDeleted": true,
    "deletedAt": "2024-12-03T13:15:00.000Z"
  }
}
```

**Error Response** (409):
```json
{
  "error": {
    "message": "Cannot delete return request in current status",
    "code": "INVALID_OPERATION"
  }
}
```

---

### 10. Get Dashboard Statistics

Retrieve summary statistics for the dashboard.

**Endpoint**: `GET /api/stats`

**No Request Parameters**

**Success Response** (200):
```json
{
  "data": {
    "byStatus": {
      "OPEN": 12,
      "IN_REVIEW": 8,
      "APPROVED": 15,
      "REJECTED": 5,
      "COMPLETED": 23
    },
    "byReason": {
      "DAMAGED": 10,
      "WRONG_ITEM": 8,
      "SIZE_ISSUE": 20,
      "NOT_AS_DESCRIBED": 12,
      "CHANGED_MIND": 13
    },
    "total": 63,
    "recentRequests": 7
  }
}
```

**Fields Explained**:
- `byStatus`: Count of active (not deleted) requests per status
- `byReason`: Count of active requests per return reason
- `total`: Total number of active requests
- `recentRequests`: Count of requests created in last 7 days

---

## Validation Schemas (Zod)

### Create Return Request Schema
```typescript
{
  customerName: z.string().min(1).max(200),
  customerEmail: z.string().email(),
  orderNumber: z.string().min(1).max(100),
  itemName: z.string().min(1).max(500),
  itemSku: z.string().min(1).max(100),
  returnReason: z.enum(['DAMAGED', 'WRONG_ITEM', 'SIZE_ISSUE', 'NOT_AS_DESCRIBED', 'CHANGED_MIND'])
}
```

### Update Return Request Schema
```typescript
{
  customerName: z.string().min(1).max(200).optional(),
  customerEmail: z.string().email().optional(),
  orderNumber: z.string().min(1).max(100).optional(),
  itemName: z.string().min(1).max(500).optional(),
  itemSku: z.string().min(1).max(100).optional(),
  returnReason: z.enum(['DAMAGED', 'WRONG_ITEM', 'SIZE_ISSUE', 'NOT_AS_DESCRIBED', 'CHANGED_MIND']).optional(),
  status: z.enum(['OPEN', 'IN_REVIEW']).optional()
}
```

### Add Note Schema
```typescript
{
  content: z.string().min(1).max(1000)
}
```

### Approve Request Schema
```typescript
{
  resolutionType: z.enum(['REFUND', 'REPLACEMENT', 'STORE_CREDIT']),
  refundAmount: z.number().int().positive().optional()
}
```

### List Query Parameters Schema
```typescript
{
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  status: z.enum(['OPEN', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'COMPLETED']).optional(),
  returnReason: z.enum(['DAMAGED', 'WRONG_ITEM', 'SIZE_ISSUE', 'NOT_AS_DESCRIBED', 'CHANGED_MIND']).optional(),
  sortBy: z.enum(['createdAt', 'status', 'customerName']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc')
}
```

## Error Codes

| Code | Description |
|------|-------------|
| `VALIDATION_ERROR` | Request validation failed |
| `NOT_FOUND` | Resource not found |
| `DUPLICATE_RETURN` | Active return already exists |
| `INVALID_STATE_TRANSITION` | Cannot transition from current status |
| `INVALID_OPERATION` | Operation not allowed in current state |
| `LOCKED_FIELDS` | Fields cannot be edited after approval |
| `INTERNAL_ERROR` | Unexpected server error |

## Rate Limiting

**Not implemented in MVP**. For production:
- 100 requests per minute per IP
- 429 Too Many Requests response

## Authentication

**Not implemented in MVP**. All endpoints are public.

For production, consider:
- JWT tokens
- API keys for programmatic access
- Role-based access control

## CORS

**Not required for MVP** since frontend and backend are served from same origin (Next.js).

## API Versioning

**Not implemented in MVP**. All endpoints are v1 by default.

For production, consider:
- Path-based versioning: `/api/v1/returns`
- Header-based versioning: `Accept: application/vnd.returndesk.v1+json`

## Documentation

API documentation will be:
- Embedded in this markdown file
- Code comments in route handlers
- Example requests in README

For production, consider:
- OpenAPI/Swagger specification
- Interactive API explorer
- Postman collection

## Testing Strategy

Each endpoint should be tested for:
- ✅ Success cases
- ✅ Validation errors
- ✅ Business rule violations
- ✅ Not found errors
- ✅ Invalid state transitions

This API design provides:
- ✅ RESTful conventions
- ✅ Consistent response format
- ✅ Clear error messages
- ✅ Type-safe validation
- ✅ Interview-ready structure
