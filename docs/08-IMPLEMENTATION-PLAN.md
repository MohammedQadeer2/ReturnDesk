# Implementation Plan

## Overview

This plan breaks down the ReturnDesk implementation into logical phases that can be completed within a 24-hour timeframe. Each phase builds on the previous one, with clear completion criteria.

## Time Allocation (24 hours)

- **Phase 1**: Setup & Database (2 hours)
- **Phase 2**: Core API & Services (5 hours)
- **Phase 3**: UI Components (4 hours)
- **Phase 4**: Main Pages (5 hours)
- **Phase 5**: Polish & Testing (4 hours)
- **Phase 6**: Seed Data & Documentation (2 hours)
- **Buffer**: Debugging & Fixes (2 hours)

---

## Phase 1: Project Setup & Database (2 hours)

### Objectives
- Initialize Next.js project
- Configure database
- Create Prisma schema
- Run initial migration

### Tasks

#### 1.1 Initialize Project (30 min)
```bash
npx create-next-app@latest returndesk --typescript --tailwind --app --no-src-dir
cd returndesk
mkdir src && mv app src/
npm install zod @prisma/client
npm install -D prisma tsx
```

**Deliverables**:
- ✅ Next.js project created with TypeScript
- ✅ Tailwind CSS configured
- ✅ Dependencies installed

#### 1.2 Database Setup (30 min)
```bash
npx prisma init
```

Configure `.env`:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/returndesk"
```

Set up PostgreSQL database (locally or using service like Supabase/Railway).

**Deliverables**:
- ✅ PostgreSQL database created
- ✅ Connection string configured
- ✅ Database accessible

#### 1.3 Create Prisma Schema (45 min)

Create complete schema in `prisma/schema.prisma`:
- Enums: ReturnReason, ReturnStatus, ResolutionType
- Model: ReturnRequest with all fields
- Model: Note with relationship
- Indexes for performance

**Deliverables**:
- ✅ Schema file complete
- ✅ All fields defined
- ✅ Relationships configured
- ✅ Indexes added

#### 1.4 Generate & Migrate (15 min)
```bash
npx prisma generate
npx prisma migrate dev --name init
```

**Deliverables**:
- ✅ Prisma client generated
- ✅ Initial migration created
- ✅ Database schema applied

#### **Phase 1 Definition of Done**
- [ ] Next.js project running on `localhost:3000`
- [ ] PostgreSQL database created and accessible
- [ ] Prisma schema defined with all models
- [ ] Initial migration successful
- [ ] Prisma Studio shows empty tables (`npx prisma studio`)

---

## Phase 2: Core API & Services (5 hours)

### Objectives
- Implement business logic layer
- Create API endpoints
- Enforce all business rules

### Tasks

#### 2.1 Setup Utilities (30 min)

Create foundational files:

**`src/lib/prisma.ts`**:
- Prisma client singleton

**`src/lib/constants.ts`**:
- Enum display names
- Status colors
- Configuration values

**`src/services/errors.ts`**:
- Custom error classes
- ValidationError
- NotFoundError
- ConflictError

**`src/types/index.ts`**:
- API request/response types
- Pagination type
- Filter params type

**Deliverables**:
- ✅ Prisma singleton created
- ✅ Constants defined
- ✅ Error classes created
- ✅ Types defined

#### 2.2 Validation Service (45 min)

**`src/services/validationService.ts`**:
- `validateStatusTransition(from, to)`
- `validateRefund(resolutionType, amount)`
- `canEditFields(status)`
- `canDelete(status)`

Include comprehensive validation logic and error messages.

**Deliverables**:
- ✅ All validation functions implemented
- ✅ Clear error messages
- ✅ Unit testable functions

#### 2.3 Return Service - Core Operations (90 min)

**`src/services/returnService.ts`**:

Implement:
- `createRequest(data)` - with duplicate check and reference generation
- `getRequest(id)` - with notes included
- `listRequests(params)` - with search, filter, sort, pagination
- `updateRequest(id, data)` - with locked field validation
- `deleteRequest(id)` - soft delete with status check

**Deliverables**:
- ✅ CRUD operations complete
- ✅ Business rules enforced
- ✅ Reference generation working
- ✅ Soft delete implemented

#### 2.4 Return Service - Workflow Operations (45 min)

Continue `returnService.ts`:

Implement:
- `approveRequest(id, resolution, amount)` - with refund validation
- `rejectRequest(id, reason?)` - with optional note
- `completeRequest(id, note?)` - with optional note

Use transactions where multiple operations are needed.

**Deliverables**:
- ✅ Approval flow complete
- ✅ Rejection flow complete
- ✅ Completion flow complete
- ✅ Transactions used appropriately

#### 2.5 Note Service (30 min)

**`src/services/noteService.ts`**:

Implement:
- `addNote(returnRequestId, content)`
- `getNotes(returnRequestId)` - sorted chronologically

**Deliverables**:
- ✅ Note creation works
- ✅ Notes retrieved in order

#### 2.6 Stats Service (30 min)

**`src/services/statsService.ts`**:

Implement:
- `getStats()` - aggregate by status, reason, totals

Use Prisma `groupBy` for efficient aggregation.

**Deliverables**:
- ✅ Statistics aggregation working
- ✅ Efficient queries

#### 2.7 API Routes - Returns (60 min)

Create API endpoints with Zod validation:

**`src/app/api/returns/route.ts`**:
- POST `/api/returns` - create
- GET `/api/returns` - list with filters

**`src/app/api/returns/[id]/route.ts`**:
- GET `/api/returns/[id]` - get single
- PATCH `/api/returns/[id]` - update
- DELETE `/api/returns/[id]` - soft delete

**Deliverables**:
- ✅ All CRUD endpoints working
- ✅ Zod schemas defined
- ✅ Error handling implemented
- ✅ Proper status codes

#### 2.8 API Routes - Actions & Stats (30 min)

**`src/app/api/returns/[id]/approve/route.ts`**:
- POST approve

**`src/app/api/returns/[id]/reject/route.ts`**:
- POST reject

**`src/app/api/returns/[id]/complete/route.ts`**:
- POST complete

**`src/app/api/returns/[id]/notes/route.ts`**:
- POST add note

**`src/app/api/stats/route.ts`**:
- GET statistics

**Deliverables**:
- ✅ All action endpoints working
- ✅ Stats endpoint working
- ✅ Consistent response format

#### **Phase 2 Definition of Done**
- [ ] All service functions implemented
- [ ] All API endpoints created
- [ ] Business rules enforced server-side
- [ ] Error handling consistent
- [ ] Can test endpoints with Postman/Insomnia/curl
- [ ] No TypeScript errors

---

## Phase 3: UI Components (4 hours)

### Objectives
- Build reusable UI components
- Create domain-specific components
- Ensure responsive design

### Tasks

#### 3.1 Base UI Components (90 min)

**`src/components/ui/`**:

Create:
- `Button.tsx` - primary, secondary, danger variants
- `Input.tsx` - text input with label and error
- `Select.tsx` - dropdown with label
- `Textarea.tsx` - multi-line input
- `Badge.tsx` - colored badges for status/reason
- `Card.tsx` - container component
- `Loading.tsx` - spinner component
- `ErrorMessage.tsx` - error display

Use Tailwind CSS for styling. Keep components simple and functional.

**Deliverables**:
- ✅ All base components created
- ✅ Responsive styling
- ✅ TypeScript props defined
- ✅ Accessible (basic ARIA)

#### 3.2 Table & Pagination (60 min)

**`src/components/ui/Table.tsx`**:
- Generic table component
- Support for custom cell rendering
- Responsive (card view on mobile)

**`src/components/ui/Pagination.tsx`**:
- Page numbers
- Previous/Next buttons
- Disabled states

**Deliverables**:
- ✅ Table component working
- ✅ Pagination component working
- ✅ Mobile responsive

#### 3.3 Modal Components (45 min)

**`src/components/ui/Modal.tsx`**:
- Generic modal wrapper
- Close on backdrop click
- Escape key support

**`src/components/returns/ApprovalModal.tsx`**:
- Resolution type selection
- Refund amount input (conditional)

**`src/components/returns/RejectionModal.tsx`**:
- Optional reason text

**`src/components/returns/CompletionModal.tsx`**:
- Optional note text

**`src/components/returns/DeleteModal.tsx`**:
- Confirmation message

**Deliverables**:
- ✅ Modal system working
- ✅ Action modals complete
- ✅ Keyboard navigation

#### 3.4 Return-Specific Components (45 min)

**`src/components/returns/StatusBadge.tsx`**:
- Colored badge based on status
- Icon for each status

**`src/components/returns/ReturnFilters.tsx`**:
- Search input
- Status filter dropdown
- Reason filter dropdown
- Clear filters button

**`src/components/returns/NotesList.tsx`**:
- Chronological list of notes
- Timestamp formatting
- Empty state

**`src/components/returns/AddNoteForm.tsx`**:
- Textarea
- Character count
- Submit button

**Deliverables**:
- ✅ Domain components complete
- ✅ Good UX

#### **Phase 3 Definition of Done**
- [ ] All UI components created
- [ ] Components are reusable
- [ ] TypeScript props defined
- [ ] Responsive down to 375px
- [ ] No console errors
- [ ] Can view components in isolation

---

## Phase 4: Main Pages (5 hours)

### Objectives
- Build all application pages
- Integrate components with API
- Implement client-side logic

### Tasks

#### 4.1 Dashboard Page (60 min)

**`src/app/page.tsx`**:
- Fetch stats from `/api/stats`
- Display stats cards
- Show status distribution
- Show reason distribution
- Show total and recent count
- Link to list page

**`src/components/dashboard/StatsCard.tsx`**:
- Card with number and label
- Icon optional

**Deliverables**:
- ✅ Dashboard displaying stats
- ✅ Loading state
- ✅ Error state
- ✅ Responsive layout

#### 4.2 List Page (90 min)

**`src/app/returns/page.tsx`**:
- Fetch returns from `/api/returns` with query params
- Display ReturnFilters component
- Display table of returns
- Implement search with debounce
- Implement filter changes
- Implement sort
- Implement pagination
- Loading skeleton
- Empty state
- Error state

**`src/components/returns/ReturnRequestTable.tsx`**:
- Table displaying all requests
- Click row to view details
- Show status badge
- Show key info

**Deliverables**:
- ✅ List page functional
- ✅ Search working (debounced)
- ✅ Filters working
- ✅ Pagination working
- ✅ Sorting working
- ✅ All states handled

#### 4.3 Create Request Page (60 min)

**`src/app/returns/new/page.tsx`**:
- Form for creating new request
- Client-side validation (Zod)
- POST to `/api/returns`
- Success redirect to details
- Error display

**`src/components/returns/ReturnForm.tsx`**:
- All required fields
- Reason dropdown
- Validation feedback
- Submit button

**Deliverables**:
- ✅ Create form working
- ✅ Validation feedback
- ✅ Success flow
- ✅ Error handling

#### 4.4 Request Details Page (90 min)

**`src/app/returns/[id]/page.tsx`**:
- Fetch request from `/api/returns/[id]`
- Display all request details
- Show status badge
- Display notes list
- Add note form
- Action buttons based on status:
  - OPEN: Edit, Move to Review, Delete
  - IN_REVIEW: Edit, Approve, Reject
  - APPROVED: Complete
  - REJECTED: Delete
  - COMPLETED: (read-only)
- Modal handlers for approve/reject/complete/delete
- Refresh after actions

**Deliverables**:
- ✅ Details page complete
- ✅ All fields displayed
- ✅ Notes working
- ✅ Actions working
- ✅ Proper authorization (button visibility)

#### 4.5 Edit Request Page (60 min)

**`src/app/returns/[id]/edit/page.tsx`**:
- Fetch current request
- Pre-populate form
- Check if editable (status)
- PATCH to `/api/returns/[id]`
- Success redirect to details
- Error if locked

Reuse `ReturnForm` component with edit mode.

**Deliverables**:
- ✅ Edit form working
- ✅ Pre-populated
- ✅ Locked field handling
- ✅ Success/error handling

#### **Phase 4 Definition of Done**
- [ ] All pages accessible and functional
- [ ] API integration working
- [ ] Loading and error states everywhere
- [ ] Forms have validation feedback
- [ ] Actions trigger correct API calls
- [ ] Navigation between pages works
- [ ] Mobile responsive

---

## Phase 5: Polish & Testing (4 hours)

### Objectives
- Fix bugs
- Improve UX
- Add finishing touches
- Manual testing

### Tasks

#### 5.1 Manual Testing (90 min)

Test all flows:
1. Create return request
2. Search and filter
3. View details
4. Add note
5. Edit request
6. Approve with refund
7. Approve with replacement
8. Reject request
9. Complete request
10. Delete request (various statuses)
11. Test all business rule violations
12. Test error scenarios

**Deliverables**:
- ✅ All flows tested
- ✅ Bug list created

#### 5.2 Bug Fixes (90 min)

Fix issues found during testing:
- API errors
- UI glitches
- Validation issues
- Edge cases

**Deliverables**:
- ✅ Critical bugs fixed
- ✅ App stable

#### 5.3 UI Polish (60 min)

Improvements:
- Consistent spacing
- Loading states smooth
- Transitions on interactions
- Empty states informative
- Error messages clear
- Mobile experience good
- Accessibility basics (focus states, labels)

**Deliverables**:
- ✅ UI polished
- ✅ Consistent design
- ✅ Good UX

#### **Phase 5 Definition of Done**
- [ ] No critical bugs
- [ ] All business rules working
- [ ] UI feels complete
- [ ] Mobile experience good
- [ ] Clear error messages

---

## Phase 6: Seed Data & Documentation (2 hours)

### Objectives
- Create realistic seed data
- Document setup process
- Prepare for submission

### Tasks

#### 6.1 Create Seed Script (60 min)

**`prisma/seed.ts`**:

Generate:
- 30+ return requests
- Distribute across all statuses (OPEN: 5, IN_REVIEW: 5, APPROVED: 8, REJECTED: 6, COMPLETED: 10)
- Distribute across all reasons
- Realistic customer names and emails
- Realistic order numbers and SKUs
- Add 2-3 notes to 10 random requests
- Ensure some requests have resolutions
- Ensure refund amounts are realistic

```bash
npm run db:seed
```

**Deliverables**:
- ✅ Seed script complete
- ✅ 30+ requests created
- ✅ Realistic data
- ✅ Idempotent (can re-run)

#### 6.2 README Documentation (45 min)

**`README.md`**:

Include:
- Project overview
- Tech stack
- Prerequisites
- Setup instructions
- Database setup
- Running the app
- API endpoints summary
- Features list
- Project structure overview
- Screenshots (if time permits)

**Deliverables**:
- ✅ Comprehensive README
- ✅ Clear setup instructions

#### 6.3 Final Checks (15 min)

- Verify all features working
- Check for console errors
- Verify responsive design
- Test on different browsers (if time)
- Ensure code is clean and commented

**Deliverables**:
- ✅ App production-ready
- ✅ No obvious issues

#### **Phase 6 Definition of Done**
- [ ] Seed data populates correctly
- [ ] README is complete
- [ ] All features demonstrated
- [ ] Code is clean
- [ ] Ready for submission

---

## Priority Classification

### Must Have (Critical)
- Database schema and migrations
- All API endpoints
- Core business rules (transitions, duplicates, soft delete)
- Create request flow
- List with search/filter/pagination
- View details
- Approve/reject/complete flows
- Basic UI components

### Should Have (High Priority)
- Dashboard with stats
- Edit request flow
- Add notes
- Delete request
- Error handling everywhere
- Loading states
- Responsive design
- Seed data

### Nice to Have (If Time Permits)
- Advanced UI polish
- Animations/transitions
- Toast notifications
- Keyboard shortcuts
- Export functionality
- Request history timeline
- Advanced search

---

## Risk Mitigation

### Potential Issues

#### Database Connection Problems
**Mitigation**: Test connection early, use managed DB service if local issues

#### Prisma Schema Mistakes
**Mitigation**: Review schema carefully, test migrations before proceeding

#### Business Logic Complexity
**Mitigation**: Implement validation service first, use it consistently

#### Time Overrun
**Mitigation**: Stick to MVP, skip nice-to-haves, use component libraries if needed

#### API Integration Issues
**Mitigation**: Test each endpoint with curl/Postman before frontend integration

---

## Development Tips

### Work Incrementally
- Complete each phase fully before moving on
- Test as you go
- Commit working code frequently

### Use TypeScript Effectively
- Let types guide implementation
- Fix type errors immediately
- Use Prisma generated types

### Keep It Simple
- Avoid over-engineering
- Use standard patterns
- Don't add unnecessary features

### Test Continuously
- Test each API endpoint after creation
- Test UI components in isolation
- Do full flow testing at end

---

## Success Metrics

By the end of implementation:

✅ All 12 core features working  
✅ All 11 business rules enforced  
✅ 30+ seed records  
✅ Responsive UI (down to 375px)  
✅ No critical bugs  
✅ Code is clean and documented  
✅ README is complete  
✅ App can be demo'd confidently  

---

## Daily Schedule Example (If 24 hours = 3 days × 8 hours)

### Day 1 (8 hours)
- Morning: Phase 1 (2h) + Phase 2 start (3h)
- Afternoon: Phase 2 complete (3h)
- **Checkpoint**: All APIs working, testable with Postman

### Day 2 (8 hours)
- Morning: Phase 3 (4h)
- Afternoon: Phase 4 start (4h)
- **Checkpoint**: Dashboard + List page working

### Day 3 (8 hours)
- Morning: Phase 4 complete (1h) + Phase 5 (4h)
- Afternoon: Phase 6 (2h) + Buffer (1h)
- **Checkpoint**: Complete, tested, documented

---

## Key Decisions for Speed

### Use These to Save Time
- **Tailwind CSS**: No custom CSS files
- **Zod**: Reuse schemas for client/server validation
- **Prisma**: Type-safe database without writing SQL
- **Next.js API Routes**: No separate backend setup
- **Simple state**: useState/useReducer, no Redux
- **Fetch API**: No axios needed

### Skip These in MVP
- Authentication
- Testing frameworks (manual test instead)
- State management libraries
- Advanced animations
- File uploads
- Email notifications

---

This implementation plan provides:
- ✅ Clear, actionable tasks
- ✅ Time estimates for planning
- ✅ Definition of done for each phase
- ✅ Risk mitigation strategies
- ✅ Prioritization guidance
- ✅ Realistic scope for 24 hours
- ✅ Interview-ready knowledge of the build process
