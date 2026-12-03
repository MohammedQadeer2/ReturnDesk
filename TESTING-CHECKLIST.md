# ReturnDesk Testing Checklist

## 🚀 Setup

1. Ensure dev server is running: `npm run dev`
2. Database has seed data: `npm run db:seed` (creates 5 test returns)
3. Open browser: http://localhost:3000

---

## ✅ Test Cases

### 1. Dashboard (Homepage - `/`)

**Expected:**
- [ ] Page loads without errors
- [ ] Shows statistics cards:
  - Total Requests: 5
  - Recent (7 days): 5
  - In Review: 1
  - Completed: 1
- [ ] "By Status" section shows all statuses with counts
- [ ] "By Reason" section shows all reasons with counts
- [ ] "View All Returns" button navigates to `/returns`
- [ ] "Create Return Request" button navigates to `/returns/new`

**Result:** ___________

---

### 2. Returns List (`/returns`)

**Expected:**
- [ ] Page loads without errors
- [ ] Shows table with 5 returns
- [ ] Each row displays:
  - Reference number (RET-2026-NNNNNN)
  - Customer name and email
  - Order number
  - Item name and SKU
  - Quantity
  - Amount (formatted as currency)
  - Status badge (colored)
  - Created date
  - View button
- [ ] Search bar present
- [ ] Status filter dropdown present
- [ ] "New Return" button present

**Search Test:**
- [ ] Search for "john" → finds RET-2026-000001
- [ ] Search for "ORD-2024-003" → finds Bob Johnson's return
- [ ] Search clears correctly

**Filter Test:**
- [ ] Filter by "Open" → shows 1 return
- [ ] Filter by "Completed" → shows 1 return
- [ ] Filter by "All Status" → shows all returns

**Navigation Test:**
- [ ] Click "View" on any return → navigates to detail page
- [ ] Click "New Return" → navigates to create form

**Result:** ___________

---

### 3. Create Return Form (`/returns/new`)

**Expected:**
- [ ] Form loads with all fields
- [ ] All fields are marked as required (*)

**Fill Form:**
- Customer Name: "Test User"
- Email: "test@example.com"
- Phone: "+1-555-9999"
- Order Number: "TEST-001"
- Purchase Date: (select any past date)
- Item Name: "Test Product"
- SKU: "TEST-SKU"
- Quantity: 1
- Purchase Price: 99.99
- Return Reason: Select "Defective/Damaged"
- Description: "This is a test return request"

**Test Validation:**
- [ ] Try submitting with empty required fields → shows validation errors
- [ ] Try invalid email → shows validation error
- [ ] Try future purchase date → browser validation should prevent

**Submit Test:**
- [ ] Fill all fields correctly
- [ ] Click "Submit Return Request"
- [ ] Shows loading state ("Creating...")
- [ ] Redirects to detail page on success
- [ ] New return has status "OPEN"
- [ ] Reference number generated (RET-2026-000006)

**Result:** ___________

---

### 4. Return Detail Page (`/returns/{id}`)

#### 4.1 Test with OPEN Status (RET-2026-000001)

**Expected:**
- [ ] Page loads without errors
- [ ] Shows reference number in header
- [ ] Shows status badge "OPEN"
- [ ] Shows customer information section
- [ ] Shows order information section
- [ ] Shows item information section
- [ ] Shows return details section
- [ ] Shows notes section (may be empty initially)
- [ ] Action buttons visible: "Approve", "Reject", "Add Note"

**Add Note Test:**
- [ ] Click "Add Note"
- [ ] Note form appears
- [ ] Enter content: "This is a test note"
- [ ] Click "Add Note"
- [ ] Note appears in notes list with timestamp
- [ ] Refresh page → note persists

**Result:** ___________

#### 4.2 Test Approval Workflow (RET-2026-000002 - IN_REVIEW)

**Expected:**
- [ ] Status shows "IN_REVIEW"
- [ ] "Approve" and "Reject" buttons visible
- [ ] "Complete" button NOT visible

**Approve Test:**
- [ ] Click "Approve"
- [ ] Approval form appears
- [ ] Resolution Type dropdown shows: Refund, Exchange, Store Credit
- [ ] Select "Refund"
- [ ] Enter Refund Amount: "49.99"
- [ ] Enter Admin Notes (optional): "Approved after verification"
- [ ] Click "Confirm Approval"
- [ ] Status changes to "APPROVED"
- [ ] Resolution details now visible
- [ ] Refund amount shows "$49.99"
- [ ] Page refreshes automatically

**Result:** ___________

#### 4.3 Test Rejection Workflow (Use another IN_REVIEW if available)

**Expected:**
- [ ] Click "Reject"
- [ ] Rejection form appears
- [ ] Enter Rejection Reason: "Item shows signs of use"
- [ ] Click "Confirm Rejection"
- [ ] Status changes to "REJECTED"
- [ ] Admin notes visible

**Result:** ___________

#### 4.4 Test Completion Workflow (RET-2026-000003 - APPROVED)

**Expected:**
- [ ] Status shows "APPROVED"
- [ ] "Complete" button visible
- [ ] "Approve" and "Reject" buttons NOT visible

**Complete Test:**
- [ ] Click "Mark as Completed"
- [ ] Confirmation prompt appears
- [ ] Click OK
- [ ] Status changes to "COMPLETED"
- [ ] No action buttons visible (read-only)

**Result:** ___________

---

### 5. Business Rules Validation

#### Rule 1: Status Transitions

**Test:**
- [ ] Cannot directly approve an OPEN return (must go through IN_REVIEW)
- [ ] Cannot change status of REJECTED return
- [ ] Cannot change status of COMPLETED return

**How to Test:** Use API or check that UI prevents invalid transitions

**Result:** ___________

#### Rule 2: Duplicate Prevention

**Test:**
- [ ] Try creating another return with:
  - Same email: john.doe@example.com
  - Same order: ORD-2024-001
  - Same SKU: WH-001
- [ ] Should get error: "An active return request already exists for this item"

**Result:** ___________

#### Rule 3: Refund Validation

**Test:**
- [ ] When approving with "Refund", must enter amount
- [ ] When approving with "Exchange" or "Store Credit", refund amount should not be required

**Result:** ___________

#### Rule 4: Search & Filter Performance

**Test:**
- [ ] Search happens on server (check Network tab - should send query param)
- [ ] Filter happens on server (check Network tab - should send status param)
- [ ] Pagination limits results (only 20 per page by default)

**Result:** ___________

---

### 6. Responsive Design

**Test:**
- [ ] Open browser dev tools
- [ ] Switch to mobile view (375px width)
- [ ] Test all pages:
  - [ ] Dashboard readable
  - [ ] Returns table responsive (shows as cards on mobile ideally)
  - [ ] Create form usable
  - [ ] Detail page readable

**Result:** ___________

---

### 7. Error Handling

**Test:**
- [ ] Try accessing non-existent return: `/returns/invalid-id`
  - Should show error message
  - Should have back link to returns list
- [ ] Try submitting invalid data in create form
  - Should show validation errors
- [ ] Check browser console for errors
  - Should be clean (no red errors)

**Result:** ___________

---

## 🐛 Bugs Found

Document any bugs found during testing:

1. Bug: ___________________________________________
   - Steps to reproduce:
   - Expected:
   - Actual:
   - Severity: (Critical / High / Medium / Low)

2. Bug: ___________________________________________
   - Steps to reproduce:
   - Expected:
   - Actual:
   - Severity: (Critical / High / Medium / Low)

3. Bug: ___________________________________________
   - Steps to reproduce:
   - Expected:
   - Actual:
   - Severity: (Critical / High / Medium / Low)

---

## 📊 Testing Summary

**Date:** ___________
**Tester:** ___________
**Total Test Cases:** 7 major sections
**Passed:** ___________
**Failed:** ___________
**Bugs Found:** ___________
**Critical Bugs:** ___________

**Overall Status:** ☐ Ready for Submission  ☐ Needs Fixes

---

## 🔧 If You Find Bugs

1. Document the bug in the section above
2. Report to development team (or fix yourself if familiar with code)
3. Re-test after fixes
4. Update this checklist

## 📝 Notes

Add any additional observations or comments:

___________________________________________
___________________________________________
___________________________________________
___________________________________________
