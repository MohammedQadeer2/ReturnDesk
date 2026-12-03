# Testing Plan

## Overview

This testing plan outlines manual test cases for ReturnDesk. Given the 24-hour constraint, we focus on manual testing rather than automated test suites. Each business rule and core feature should be verified before submission.

## Testing Strategy

### Manual Testing Focus
- API endpoint testing (Postman/Insomnia/curl)
- UI flow testing (browser)
- Business rule validation
- Edge case verification
- Error handling

### Test Environment
- Local development environment
- PostgreSQL database with seed data
- Chrome/Firefox browsers
- Mobile viewport testing (DevTools)

---

## 1. Database Tests

### 1.1 Schema Validation
**Objective**: Verify database schema is correct

**Steps**:
1. Run `npx prisma studio`
2. Verify tables exist: `return_requests`, `notes`
3. Check columns in `return_requests` table
4. Check columns in `notes` table
5. Verify enums are defined
6. Check indexes exist

**Expected Results**:
- ✅ All tables exist
- ✅ All columns have correct types
- ✅ Relationships work (can see notes under request)
- ✅ Enums show valid values only

### 1.2 Seed Data
**Objective**: Verify seed script populates correct data

**Steps**:
1. Run `npm run db:reset` (clears and reseeds)
2. Open Prisma Studio
3. Count records in return_requests
4. Check status distribution
5. Check reason distribution
6. Verify some requests have notes

**Expected Results**:
- ✅ At least 30 return requests
- ✅ All statuses represented
- ✅ All reasons represented
- ✅ Some requests have notes
- ✅ Approved requests have resolutionType
- ✅ No duplicates (same customer/order/item with active status)

---

## 2. Business Rule Tests

### Rule 1: Status Transition Validation

#### Test 1.1: Valid Transitions
**Steps**:
1. Create request (status: OPEN)
2. Update status to IN_REVIEW → Success ✅
3. Update status to APPROVED → Success ✅
4. Update status to COMPLETED → Success ✅

**Expected**: All transitions succeed

#### Test 1.2: Invalid Transition - Skip Review
**Steps**:
1. Create request (status: OPEN)
2. Try to update status directly to APPROVED

**Expected**: 
- ❌ 409 Conflict error
- Error code: `INVALID_STATE_TRANSITION`
- Message: "Invalid status transition from OPEN to APPROVED"

#### Test 1.3: Invalid Transition - Reverse from Terminal
**Steps**:
1. Create request and move to REJECTED
2. Try to update status to APPROVED

**Expected**: 
- ❌ 409 Conflict error
- Message indicates REJECTED is terminal

#### Test 1.4: Invalid Transition - Exit Completed
**Steps**:
1. Create request and move to COMPLETED
2. Try to change status to any other state

**Expected**: 
- ❌ 409 Conflict error
- Message indicates COMPLETED is terminal

---

### Rule 2: Approval Requires Resolution

#### Test 2.1: Approve Without Resolution
**Steps**:
1. Create request and move to IN_REVIEW
2. Try to approve without providing resolutionType

**Expected**: 
- ❌ 400 Bad Request
- Error code: `VALIDATION_ERROR`
- Message about missing resolution type

#### Test 2.2: Approve With Valid Resolution
**Steps**:
1. Create request and move to IN_REVIEW
2. Approve with resolutionType: "REPLACEMENT"

**Expected**: 
- ✅ 200 OK
- Status changed to APPROVED
- resolutionType saved

#### Test 2.3: Approve When Not In Review
**Steps**:
1. Create request (status: OPEN)
2. Try to approve

**Expected**: 
- ❌ 409 Conflict
- Message indicates must be IN_REVIEW

---

### Rule 3: Refund Amount Validation

#### Test 3.1: Refund Without Amount
**Steps**:
1. Create request and move to IN_REVIEW
2. Try to approve with resolutionType: "REFUND" but no refundAmount

**Expected**: 
- ❌ 400 Bad Request
- Message: "Refund amount is required when resolution type is REFUND"

#### Test 3.2: Refund With Zero Amount
**Steps**:
1. Create request and move to IN_REVIEW
2. Try to approve with resolutionType: "REFUND" and refundAmount: 0

**Expected**: 
- ❌ 400 Bad Request
- Message: "Refund amount must be greater than zero"

#### Test 3.3: Refund With Valid Amount
**Steps**:
1. Create request and move to IN_REVIEW
2. Approve with resolutionType: "REFUND" and refundAmount: 2999

**Expected**: 
- ✅ 200 OK
- Status: APPROVED
- resolutionType: REFUND
- refundAmount: 2999

#### Test 3.4: Replacement With Amount
**Steps**:
1. Create request and move to IN_REVIEW
2. Try to approve with resolutionType: "REPLACEMENT" and refundAmount: 1000

**Expected**: 
- ❌ 400 Bad Request
- Message: "Refund amount should only be provided for REFUND resolution type"

#### Test 3.5: Store Credit Without Amount
**Steps**:
1. Create request and move to IN_REVIEW
2. Approve with resolutionType: "STORE_CREDIT" (no refundAmount)

**Expected**: 
- ✅ 200 OK
- refundAmount is null

---

### Rule 4: Duplicate Active Return Prevention

#### Test 4.1: Create Duplicate Active Return
**Steps**:
1. Create request with:
   - customerEmail: "test@example.com"
   - orderNumber: "ORD-123"
   - itemSku: "SKU-001"
   - Status: OPEN
2. Try to create another request with same details

**Expected**: 
- ❌ 409 Conflict
- Error code: `DUPLICATE_RETURN`
- Message: "An active return request already exists for this item"

#### Test 4.2: Create After First Completed
**Steps**:
1. Create request (same customer/order/item)
2. Move through flow to COMPLETED
3. Create new request with same details

**Expected**: 
- ✅ 201 Created
- New request created successfully

#### Test 4.3: Create After First Rejected
**Steps**:
1. Create request (same customer/order/item)
2. Move to IN_REVIEW then REJECTED
3. Create new request with same details

**Expected**: 
- ✅ 201 Created
- New request created successfully

#### Test 4.4: Create For Different Item
**Steps**:
1. Create request with SKU-001
2. Create request with same customer/order but SKU-002

**Expected**: 
- ✅ 201 Created
- Different items can have separate returns

---

### Rule 5: Locked Fields After Decision

#### Test 5.1: Edit Open Request
**Steps**:
1. Create request (status: OPEN)
2. Update customerName, itemName, etc.

**Expected**: 
- ✅ 200 OK
- Fields updated successfully

#### Test 5.2: Edit In Review Request
**Steps**:
1. Create request and move to IN_REVIEW
2. Update customerName, itemName

**Expected**: 
- ✅ 200 OK
- Fields updated successfully

#### Test 5.3: Edit Approved Request
**Steps**:
1. Create request and move to APPROVED
2. Try to update customerName

**Expected**: 
- ❌ 409 Conflict
- Error code: `LOCKED_FIELDS`
- Message: "Cannot edit request details after it has been approved"

#### Test 5.4: Edit Rejected Request
**Steps**:
1. Create request and move to REJECTED
2. Try to update itemName

**Expected**: 
- ❌ 409 Conflict
- Message about locked fields

#### Test 5.5: Edit Completed Request
**Steps**:
1. Create request and move to COMPLETED
2. Try to update any customer/item field

**Expected**: 
- ❌ 409 Conflict
- Message about locked fields

#### Test 5.6: Add Note To Approved Request
**Steps**:
1. Create request and move to APPROVED
2. Add a note

**Expected**: 
- ✅ 201 Created
- Note added successfully (notes always allowed)

---

### Rule 6: Notes Are Immutable

#### Test 6.1: Add Note
**Steps**:
1. Create or select existing request
2. POST to `/api/returns/:id/notes` with content

**Expected**: 
- ✅ 201 Created
- Note appears with timestamp

#### Test 6.2: Try To Edit Note
**Steps**:
1. Add a note
2. Look for PATCH/PUT endpoint for notes

**Expected**: 
- ❌ No endpoint exists
- Cannot edit notes by design

#### Test 6.3: Try To Delete Note
**Steps**:
1. Add a note
2. Look for DELETE endpoint for notes

**Expected**: 
- ❌ No endpoint exists
- Cannot delete notes by design

---

### Rule 7: Soft Delete Eligibility

#### Test 7.1: Delete Open Request
**Steps**:
1. Create request (status: OPEN)
2. DELETE `/api/returns/:id`

**Expected**: 
- ✅ 200 OK
- isDeleted: true
- deletedAt: timestamp

#### Test 7.2: Delete Rejected Request
**Steps**:
1. Create request and move to REJECTED
2. DELETE `/api/returns/:id`

**Expected**: 
- ✅ 200 OK
- Successfully deleted

#### Test 7.3: Try Delete In Review Request
**Steps**:
1. Create request and move to IN_REVIEW
2. Try DELETE `/api/returns/:id`

**Expected**: 
- ❌ 409 Conflict
- Error code: `INVALID_OPERATION`
- Message: "Cannot delete return request in current status"

#### Test 7.4: Try Delete Approved Request
**Steps**:
1. Create request and move to APPROVED
2. Try DELETE `/api/returns/:id`

**Expected**: 
- ❌ 409 Conflict
- Cannot delete

#### Test 7.5: Try Delete Completed Request
**Steps**:
1. Create request and move to COMPLETED
2. Try DELETE `/api/returns/:id`

**Expected**: 
- ❌ 409 Conflict
- Cannot delete

---

### Rule 8 & 9: Soft Delete Implementation & Hiding

#### Test 8.1: Soft Delete Sets Flags
**Steps**:
1. Create and delete a request
2. Check in Prisma Studio

**Expected**: 
- ✅ Record still exists in database
- isDeleted: true
- deletedAt: timestamp set

#### Test 9.1: Deleted Request Not In List
**Steps**:
1. Create and delete a request
2. GET `/api/returns` (list)
3. Search for the deleted request

**Expected**: 
- ❌ Deleted request not in results
- Other requests still visible

#### Test 9.2: Deleted Request Returns 404
**Steps**:
1. Create and delete a request
2. GET `/api/returns/:id`

**Expected**: 
- ❌ 404 Not Found
- Message: "Return request not found"

#### Test 9.3: Stats Exclude Deleted
**Steps**:
1. Note current stats
2. Create and delete a request
3. GET `/api/stats`

**Expected**: 
- ✅ Stats unchanged
- Deleted request not counted

---

### Rule 10: Consistent Error Responses

#### Test 10.1: Validation Error Format
**Steps**:
1. Try to create request with invalid email

**Expected**: 
```json
{
  "error": {
    "message": "...",
    "code": "VALIDATION_ERROR"
  }
}
```
Status: 400

#### Test 10.2: Not Found Error Format
**Steps**:
1. GET `/api/returns/nonexistent-id`

**Expected**: 
```json
{
  "error": {
    "message": "Return request not found",
    "code": "NOT_FOUND"
  }
}
```
Status: 404

#### Test 10.3: Conflict Error Format
**Steps**:
1. Try invalid status transition

**Expected**: 
```json
{
  "error": {
    "message": "...",
    "code": "INVALID_STATE_TRANSITION"
  }
}
```
Status: 409

---

### Rule 11: Server-Side Data Operations

#### Test 11.1: Pagination Uses Database
**Steps**:
1. GET `/api/returns?page=1&limit=5`
2. Check response has exactly 5 items (if more exist)
3. Check pagination metadata

**Expected**: 
- ✅ Only 5 items returned
- pagination.total shows total count
- pagination.totalPages calculated correctly

#### Test 11.2: Search Uses Database
**Steps**:
1. GET `/api/returns?search=john`
2. Verify only matching results returned

**Expected**: 
- ✅ Results filtered by search term
- Search works across customer name, email, order number, reference

#### Test 11.3: Filter Uses Database
**Steps**:
1. GET `/api/returns?status=APPROVED`
2. Verify all results have APPROVED status

**Expected**: 
- ✅ Only APPROVED requests returned
- No client-side filtering

#### Test 11.4: Sort Uses Database
**Steps**:
1. GET `/api/returns?sortBy=createdAt&sortOrder=desc`
2. Verify results are in descending date order

**Expected**: 
- ✅ Results properly sorted
- Newest first for desc

---

## 3. API Endpoint Tests

### POST /api/returns (Create)

**Test 3.1: Valid Creation**
```bash
curl -X POST http://localhost:3000/api/returns \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "John Doe",
    "customerEmail": "john@example.com",
    "orderNumber": "ORD-123",
    "itemName": "Blue Shirt",
    "itemSku": "SKU-001",
    "returnReason": "SIZE_ISSUE"
  }'
```
**Expected**: 201, return request with generated reference

**Test 3.2: Missing Required Field**
```bash
curl -X POST http://localhost:3000/api/returns \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "John Doe",
    "customerEmail": "john@example.com"
  }'
```
**Expected**: 400, validation error

**Test 3.3: Invalid Email**
```bash
curl -X POST http://localhost:3000/api/returns \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "John Doe",
    "customerEmail": "not-an-email",
    "orderNumber": "ORD-123",
    "itemName": "Blue Shirt",
    "itemSku": "SKU-001",
    "returnReason": "SIZE_ISSUE"
  }'
```
**Expected**: 400, validation error about email

---

### GET /api/returns (List)

**Test 3.4: List All**
```bash
curl http://localhost:3000/api/returns
```
**Expected**: 200, paginated list with default params

**Test 3.5: List With Filters**
```bash
curl 'http://localhost:3000/api/returns?status=APPROVED&returnReason=DAMAGED'
```
**Expected**: 200, filtered results

**Test 3.6: Search**
```bash
curl 'http://localhost:3000/api/returns?search=john'
```
**Expected**: 200, results matching search

**Test 3.7: Pagination**
```bash
curl 'http://localhost:3000/api/returns?page=2&limit=10'
```
**Expected**: 200, page 2 with 10 items

---

### GET /api/returns/:id (Detail)

**Test 3.8: Get Existing Request**
```bash
curl http://localhost:3000/api/returns/:id
```
**Expected**: 200, request details with notes

**Test 3.9: Get Nonexistent Request**
```bash
curl http://localhost:3000/api/returns/fake-id
```
**Expected**: 404, not found error

---

### PATCH /api/returns/:id (Update)

**Test 3.10: Update Editable Request**
```bash
curl -X PATCH http://localhost:3000/api/returns/:id \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "Jane Doe"
  }'
```
**Expected**: 200, updated request

**Test 3.11: Try Update Locked Request**
```bash
# After approving a request
curl -X PATCH http://localhost:3000/api/returns/:id \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "Jane Doe"
  }'
```
**Expected**: 409, locked fields error

---

### POST /api/returns/:id/approve

**Test 3.12: Approve With Refund**
```bash
curl -X POST http://localhost:3000/api/returns/:id/approve \
  -H "Content-Type: application/json" \
  -d '{
    "resolutionType": "REFUND",
    "refundAmount": 2999
  }'
```
**Expected**: 200, status changed to APPROVED

---

### POST /api/returns/:id/reject

**Test 3.13: Reject With Reason**
```bash
curl -X POST http://localhost:3000/api/returns/:id/reject \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Item is outside return window"
  }'
```
**Expected**: 200, status changed to REJECTED

---

### POST /api/returns/:id/complete

**Test 3.14: Complete Approved Request**
```bash
curl -X POST http://localhost:3000/api/returns/:id/complete \
  -H "Content-Type: application/json" \
  -d '{
    "note": "Refund processed"
  }'
```
**Expected**: 200, status changed to COMPLETED

---

### POST /api/returns/:id/notes

**Test 3.15: Add Note**
```bash
curl -X POST http://localhost:3000/api/returns/:id/notes \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Customer contacted to confirm address"
  }'
```
**Expected**: 201, note created with timestamp

---

### DELETE /api/returns/:id

**Test 3.16: Soft Delete Eligible Request**
```bash
curl -X DELETE http://localhost:3000/api/returns/:id
```
**Expected**: 200, request soft deleted

---

### GET /api/stats

**Test 3.17: Get Dashboard Stats**
```bash
curl http://localhost:3000/api/stats
```
**Expected**: 200, statistics object with counts

---

## 4. Frontend Tests

### 4.1 Dashboard Page

**Test Cases**:
1. Navigate to `/` → Dashboard loads
2. Stats cards display correct numbers
3. Stats match database counts
4. Loading state shows initially
5. Error state if API fails
6. Click "View All Returns" goes to list page

---

### 4.2 List Page

**Test Cases**:
1. Navigate to `/returns` → List loads with requests
2. Search box → type "john" → results filter (debounced)
3. Status filter → select "APPROVED" → only approved shown
4. Reason filter → select "DAMAGED" → only damaged shown
5. Click column header → sort toggles
6. Pagination → click next → page 2 loads
7. Click table row → navigate to details
8. Empty state if no results
9. Loading skeleton while fetching
10. Error message if API fails
11. Mobile responsive (table becomes cards)

---

### 4.3 Create Request Page

**Test Cases**:
1. Navigate to `/returns/new` → Form loads
2. Leave required field empty → Submit → Validation error shown
3. Enter invalid email → Submit → Email validation error
4. Fill all fields correctly → Submit → Success redirect
5. API error → Error message shown
6. Loading state on submit button

---

### 4.4 Request Details Page

**Test Cases**:
1. Navigate to `/returns/:id` → Details load
2. All fields display correctly
3. Status badge shows with correct color
4. Notes list shows chronologically
5. Notes list empty state if no notes
6. Add note → Note appears in list
7. Action buttons visible based on status:
   - OPEN: Edit, Move to Review, Delete visible
   - IN_REVIEW: Edit, Approve, Reject visible
   - APPROVED: Complete visible
   - REJECTED: Delete visible
   - COMPLETED: No action buttons
8. Click Edit → Navigate to edit page
9. Click Approve → Modal opens → Fill form → Submit → Success
10. Click Reject → Modal opens → Confirm → Success
11. Click Complete → Modal opens → Confirm → Success
12. Click Delete → Modal opens → Confirm → Request removed
13. 404 error for nonexistent ID
14. Mobile responsive

---

### 4.5 Edit Request Page

**Test Cases**:
1. Navigate to `/returns/:id/edit` → Form pre-populated
2. Change fields → Submit → Success redirect
3. Try to edit APPROVED request → Error or redirect
4. Validation errors shown appropriately
5. Cancel button returns to details

---

### 4.6 Modal Tests

**Test Cases**:
1. Approval modal:
   - Select REFUND → Amount field appears
   - Select REPLACEMENT → Amount field hidden
   - Submit without amount for REFUND → Validation error
   - Submit with valid data → Modal closes, request updated
2. Rejection modal:
   - Reason is optional
   - Confirm → Request rejected
3. Completion modal:
   - Note is optional
   - Confirm → Request completed
4. Delete modal:
   - Shows warning message
   - Confirm → Request deleted
5. All modals:
   - Close on backdrop click
   - Close on Escape key
   - Close button works

---

## 5. Edge Case Tests

### 5.1 Concurrent Duplicate Creation
**Scenario**: Two users try to create duplicate return simultaneously

**Expected**: One succeeds, one gets duplicate error

### 5.2 Very Long Text
**Scenario**: Enter 2000 character note

**Expected**: Validation error (max 1000 chars)

### 5.3 Special Characters
**Scenario**: Customer name with special chars: "O'Brien-Smith"

**Expected**: Stored and displayed correctly

### 5.4 Search Empty String
**Scenario**: Search with empty string

**Expected**: Returns all results (no filter)

### 5.5 Invalid Page Number
**Scenario**: GET `/api/returns?page=-1`

**Expected**: Validation error or default to page 1

### 5.6 Excessive Limit
**Scenario**: GET `/api/returns?limit=1000`

**Expected**: Capped at max (100)

---

## 6. Responsive Design Tests

### Device Sizes to Test
- 375px (mobile)
- 768px (tablet)
- 1024px (desktop)
- 1920px (large desktop)

### Test Cases
1. All pages render without horizontal scroll
2. Tables become stacked cards on mobile
3. Modals fit within viewport
4. Forms are usable on mobile
5. Buttons are tapablesized (min 44px)
6. Text is readable (min 16px)

---

## 7. Browser Compatibility Tests

### Browsers to Test
- Chrome (latest)
- Firefox (latest)
- Safari (if Mac available)
- Edge (latest)

### Test Cases
- Dashboard loads
- Forms submit
- Modals work
- Styling consistent

---

## 8. Performance Tests

### Test Cases
1. List page with 100 results → Loads quickly
2. Seed 1000 requests → Pagination still fast
3. Search doesn't lag (debounced properly)
4. No console errors
5. No memory leaks (reload page multiple times)

---

## 9. Error Recovery Tests

### Test Cases
1. API returns 500 → Error message shown, app doesn't crash
2. Network timeout → Loading state → Error message
3. Invalid JSON response → Error handled
4. Refresh during form fill → Data preserved (if implemented)

---

## Testing Checklist

Before submission, verify:

### Functional
- [ ] All 12 core features work
- [ ] All 11 business rules enforced
- [ ] All API endpoints functional
- [ ] All pages accessible and working
- [ ] Seed data populates correctly

### Quality
- [ ] No console errors
- [ ] No TypeScript errors
- [ ] Loading states everywhere
- [ ] Error states everywhere
- [ ] Responsive on mobile

### Business Rules
- [ ] Status transitions validated
- [ ] Duplicates prevented
- [ ] Refund validation works
- [ ] Locked fields enforced
- [ ] Soft delete works correctly

### User Experience
- [ ] Forms are intuitive
- [ ] Error messages are clear
- [ ] Success feedback provided
- [ ] Navigation is logical
- [ ] Mobile experience good

---

## Bug Reporting Template

When bugs are found:

```markdown
**Bug**: Brief description
**Priority**: Critical / High / Medium / Low
**Steps to Reproduce**:
1. 
2. 
3. 

**Expected**: What should happen
**Actual**: What actually happens
**Screenshot**: (if applicable)
**Error**: Any error messages
```

---

## Test Summary Report Template

After testing:

```markdown
# Test Summary

**Date**: 
**Tester**: 

## Results
- Total Tests: X
- Passed: Y
- Failed: Z

## Critical Issues
1. 
2. 

## Known Limitations
1. 
2. 

## Recommendation
[ ] Ready for submission
[ ] Needs fixes before submission
```

---

This testing plan ensures:
- ✅ All business rules verified
- ✅ All features tested
- ✅ Edge cases covered
- ✅ Quality standards met
- ✅ Interview-ready demonstration
