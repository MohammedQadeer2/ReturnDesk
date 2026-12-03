# Technical Decisions

## Overview

This document explains the key technical decisions made for ReturnDesk, the rationale behind them, and their trade-offs. These decisions prioritize simplicity, maintainability, and interview-readiness for a 24-hour assessment.

---

## 1. Why Next.js App Router?

### Decision
Use Next.js 14+ with App Router as the full-stack framework.

### Rationale

**Pros**:
- **Single codebase**: Frontend and backend in one project
- **No separate server**: API routes built into Next.js
- **Type sharing**: Frontend and backend share TypeScript types
- **Simple deployment**: Deploy to Vercel/Netlify with one command
- **Built-in features**: Routing, API routes, server components
- **Modern React**: Server Components, Suspense, streaming
- **Great DX**: Fast refresh, TypeScript support, error handling
- **Community**: Large ecosystem, good documentation

**Cons**:
- Learning curve if unfamiliar with App Router
- Server components paradigm different from traditional React
- Less control compared to custom Express server

### Alternatives Considered

**Next.js Pages Router**:
- Older, more familiar
- Not recommended for new projects
- ❌ Less performant than App Router

**Separate Express Backend**:
- More control over API
- Traditional REST API setup
- ❌ More complexity, two codebases, deployment overhead

**Other Frameworks** (Remix, SvelteKit, Nuxt):
- Each has merits
- ❌ Less popular, smaller communities, less job market relevance

### Decision Result
✅ Next.js App Router provides the best balance of simplicity, power, and industry relevance for this assessment.

---

## 2. Why PostgreSQL?

### Decision
Use PostgreSQL as the relational database.

### Rationale

**Pros**:
- **ACID compliance**: Strong data integrity
- **Mature technology**: Battle-tested, 30+ years old
- **Rich features**: Complex queries, JOINs, transactions, indexes
- **Great Prisma support**: Excellent ORM integration
- **Industry standard**: Used widely in production
- **Free and open source**: No licensing costs
- **Scalable**: Handles millions of records efficiently
- **JSON support**: Can store JSON if needed
- **Full-text search**: Built-in search capabilities

**Cons**:
- Requires setup (local or hosted)
- More complex than simple file-based DB
- Overkill for tiny datasets

### Alternatives Considered

**MySQL/MariaDB**:
- Very similar to PostgreSQL
- ❌ Slightly less feature-rich
- ✅ Would also work well

**MongoDB** (NoSQL):
- Schema-less flexibility
- ❌ Not required for this use case
- ❌ Transactions less robust historically
- ❌ Less interview-friendly for traditional CRUD apps

**SQLite**:
- File-based, simple setup
- ❌ Limited concurrency
- ❌ No hosted options
- ❌ Less production-ready perception

**Cloud Databases** (Supabase, PlanetScale, Railway):
- Managed PostgreSQL
- ✅ Great for quick setup
- ✅ Free tiers available
- ✅ Recommended for this project

### Decision Result
✅ PostgreSQL is the right choice for a business application requiring data integrity, relationships, and standard SQL capabilities.

---

## 3. Why Prisma ORM?

### Decision
Use Prisma as the database ORM.

### Rationale

**Pros**:
- **Type safety**: Generated types from schema
- **Great DX**: Intuitive API, autocomplete, inline docs
- **Migration management**: Built-in migration system
- **Schema-first**: Define models in one place
- **Query builder**: No raw SQL required (but available)
- **Prisma Studio**: Visual database browser
- **Relationships**: Easy to define and query
- **Validation**: Type-level validation
- **Active development**: Modern, well-maintained
- **Learning curve**: Gentle for beginners

**Cons**:
- Abstraction layer over SQL (less control)
- Generated client adds bundle size
- Some advanced queries require raw SQL

### Alternatives Considered

**TypeORM**:
- Popular, feature-rich
- ❌ More complex API
- ❌ Decorators can be confusing

**Sequelize**:
- Older, mature
- ❌ Less type-safe
- ❌ Callback-based API feels dated

**Drizzle ORM**:
- Newer, lightweight
- ✅ Good type safety
- ❌ Smaller community, less documentation

**Knex.js**:
- Query builder, not full ORM
- ❌ More manual work
- ❌ Less beginner-friendly

**Raw SQL**:
- Maximum control
- ❌ No type safety
- ❌ Manual migration management
- ❌ More boilerplate

### Decision Result
✅ Prisma provides the best combination of type safety, developer experience, and beginner-friendliness for this 24-hour project.

---

## 4. Why Zod for Validation?

### Decision
Use Zod for request validation and type inference.

### Rationale

**Pros**:
- **TypeScript-first**: Designed for TypeScript
- **Type inference**: Automatically infer types from schemas
- **Composable**: Build complex schemas from simple ones
- **Runtime validation**: Catch errors at runtime
- **Great errors**: Detailed validation error messages
- **Small bundle**: Lightweight library
- **No dependencies**: Standalone library
- **Active community**: Well-maintained
- **Easy to learn**: Intuitive API

**Cons**:
- Another dependency to learn
- Validation logic separate from types (but generates types)

### Alternatives Considered

**Yup**:
- Popular, similar API
- ❌ Less TypeScript-native
- ❌ Larger bundle

**Joi**:
- Mature, feature-rich
- ❌ Not TypeScript-native
- ❌ Primarily for Node.js (not browser-friendly)

**io-ts**:
- Functional programming style
- ❌ Steeper learning curve
- ❌ More verbose

**class-validator**:
- Decorator-based
- ❌ Requires classes
- ❌ More boilerplate

**Manual validation**:
- No dependencies
- ❌ No type inference
- ❌ More code to write and maintain

### Decision Result
✅ Zod is the modern, TypeScript-friendly choice that reduces duplication between validation and types.

---

## 5. Why Tailwind CSS?

### Decision
Use Tailwind CSS for styling.

### Rationale

**Pros**:
- **Utility-first**: Compose styles without leaving HTML
- **No naming**: No need to name CSS classes
- **Consistency**: Design system built-in
- **Responsive**: Mobile-first responsive utilities
- **Performance**: Purges unused CSS in production
- **Fast development**: Style quickly without switching files
- **Customizable**: Easy to extend with custom values
- **Popular**: Large community, many resources
- **JIT mode**: Instant compile, any value possible

**Cons**:
- Verbose HTML (many class names)
- Learning curve for utility classes
- Less semantic HTML
- Harder to read for non-Tailwind developers

### Alternatives Considered

**CSS Modules**:
- Scoped styles per component
- ❌ Naming overhead
- ❌ Context switching between files

**Styled Components** (CSS-in-JS):
- JavaScript-based styling
- ❌ Runtime overhead
- ❌ Additional dependency
- ❌ More complex

**Bootstrap**:
- Pre-built components
- ❌ Opinionated design
- ❌ Harder to customize
- ❌ Larger bundle

**Plain CSS**:
- No dependencies
- ❌ Naming conventions needed
- ❌ No design system
- ❌ Slower development

### Decision Result
✅ Tailwind CSS enables rapid development with consistent styling, perfect for a 24-hour timeline.

---

## 6. Why Soft Delete?

### Decision
Implement soft delete (flag records as deleted) rather than hard delete.

### Rationale

**Pros**:
- **Data retention**: Records remain in database for audit
- **Recoverability**: Can "undelete" if needed
- **Historical analysis**: Can query deleted records separately
- **Referential integrity**: Related records (notes) remain
- **Compliance**: Meets audit requirements
- **Safety**: Reduces risk of accidental data loss
- **Simple implementation**: Just a boolean flag and timestamp

**Cons**:
- Database grows larger (not a concern for this scale)
- Must filter `isDeleted = false` in all queries
- Can't use database foreign key cascades for deletion

### Alternatives Considered

**Hard Delete**:
- Permanently remove records
- ❌ Data loss risk
- ❌ No audit trail
- ✅ Cleaner database

**Archive Table**:
- Move deleted records to separate table
- ❌ More complex queries
- ❌ Duplicate schema maintenance

**Versioning System**:
- Track all changes over time
- ❌ Overly complex for MVP
- ❌ Not required by assignment

### Decision Result
✅ Soft delete provides safety and audit capabilities with minimal complexity, and is explicitly required by the assignment.

---

## 7. Why No Authentication?

### Decision
No user authentication or authorization system.

### Rationale

**Pros**:
- **Simplicity**: One less system to build
- **Time savings**: Authentication takes hours to implement properly
- **Focus on core**: More time for business logic and UI
- **Not required**: Assignment doesn't specify authentication
- **Easy to add later**: Can add auth without major refactoring

**Cons**:
- Not production-ready
- No user tracking
- No permission system
- Everyone can do everything

### Assignment Context
The assignment describes a system for "support agents" but doesn't require:
- Login/logout
- User roles
- Session management
- Permission checks

For a real production system, would need:
- NextAuth.js for authentication
- JWT or session-based auth
- Role-based access control (admin, agent, viewer)
- Audit log of who did what

### Decision Result
✅ Skipping authentication is appropriate for this MVP assessment, allowing focus on core functionality.

---

## 8. Why Next.js Route Handlers (Not Separate Backend)?

### Decision
Use Next.js Route Handlers for API instead of separate Express server.

### Rationale

**Pros**:
- **Single deployment**: One app to deploy
- **Shared types**: Frontend and backend use same types
- **Simpler setup**: No CORS, no separate server config
- **Built-in features**: Request/response handling, middleware
- **Better DX**: Hot reload for API changes
- **Less boilerplate**: No Express setup needed

**Cons**:
- Tied to Next.js (can't use API independently)
- Less flexible than standalone API
- Different from traditional backend experience

### When Separate Backend Makes Sense
- Multiple frontends (web, mobile, etc.)
- API used by third parties
- Microservices architecture
- Team prefers backend specialization
- Need non-Node backend (Go, Python, etc.)

### Decision Result
✅ For this monolithic MVP, Next.js Route Handlers are the simplest and most appropriate choice.

---

## 9. Why No State Management Library?

### Decision
Use React's built-in state (useState, useReducer) instead of Redux/Zustand/etc.

### Rationale

**Pros**:
- **Simplicity**: No additional libraries or patterns
- **Built-in**: Part of React, no learning curve
- **Sufficient**: State needs are simple (forms, UI state)
- **Less boilerplate**: No actions, reducers, stores to set up
- **Fast development**: Write less code

**Cons**:
- Prop drilling for deeply nested components
- No global state management
- State resets on navigation (unless using URL params)

### When State Management Library Makes Sense
- Complex global state
- Many components need same data
- State persistence requirements
- Real-time updates across components
- Large team needs consistent patterns

### For This Project
State needs are minimal:
- Form state (local)
- Loading state (local)
- Filter state (URL parameters)
- No complex global state required

### Decision Result
✅ React's built-in state management is sufficient for this application, keeping the codebase simple and interview-friendly.

---

## 10. Why Server-Side Operations?

### Decision
Perform search, filter, sort, and pagination on the server (PostgreSQL), not the client.

### Rationale

**Pros**:
- **Performance**: Only send needed data to client
- **Scalability**: Works with thousands of records
- **Security**: Can't access data client shouldn't see
- **Best practice**: Industry standard for production apps
- **Efficient**: Database is optimized for these operations
- **Bandwidth**: Reduces data transfer

**Cons**:
- More complex API
- Requires backend logic
- Can't work offline

### Why This Matters
Client-side filtering means:
```typescript
// ❌ BAD: Load everything, filter in browser
const all = await fetch('/api/returns/all');
const filtered = all.filter(r => r.status === 'APPROVED');
```

Server-side filtering:
```typescript
// ✅ GOOD: Only fetch what's needed
const filtered = await fetch('/api/returns?status=APPROVED');
```

For 1000 records:
- Client-side: Transfer 1000 records, filter in JS
- Server-side: Transfer only matching records (maybe 200)

### Decision Result
✅ Server-side operations are a business rule requirement and demonstrate understanding of scalable architecture.

---

## 11. Why CUID for Primary Keys?

### Decision
Use CUID (Collision-resistant Unique IDentifier) instead of auto-incrementing integers.

### Rationale

**Pros**:
- **Non-sequential**: Can't guess other record IDs
- **Globally unique**: Safe for distributed systems
- **Sortable**: Lexicographically sortable by creation time
- **URL-safe**: No special characters
- **Secure**: Not predictable like integers
- **Prisma default**: `@default(cuid())` built-in

**Cons**:
- Longer than integers (25 characters)
- Less human-readable than sequential IDs
- Slightly larger database size

### Alternatives Considered

**Auto-incrementing Integer**:
```prisma
id Int @id @default(autoincrement())
```
- ❌ Predictable (security concern)
- ❌ Exposes business data (can see total count)
- ✅ Shorter, more readable

**UUID**:
```prisma
id String @id @default(uuid())
```
- ✅ Globally unique
- ❌ Not sortable
- ❌ Longer (36 characters)

### Note on Reference Field
We still generate human-readable references (RET-2024-001234) for user-facing identification.

### Decision Result
✅ CUID provides security and uniqueness benefits with minimal downside, following Prisma best practices.

---

## 12. Why Modular Monolith?

### Decision
Build as a modular monolith, not microservices.

### Rationale

**Pros**:
- **Simple deployment**: Single application
- **Easy transactions**: Data consistency across operations
- **Faster development**: No network boundaries
- **Easier debugging**: One codebase, one process
- **Lower complexity**: No service orchestration
- **Cost-effective**: One server, not many
- **Clear modules**: Still organized into layers

**Cons**:
- All code in one repo
- Scaling requires scaling whole app
- One language/runtime (Node.js)

### When Microservices Make Sense
- Very large team (100+ engineers)
- Different scaling needs per service
- Independent deployment critical
- Polyglot requirements (multiple languages)
- Organizational boundaries
- Mature product with clear service boundaries

### For This Project
Monolith is appropriate because:
- 24-hour timeline
- Single developer
- Simple domain
- Clear module boundaries already
- Easy to split later if needed

### Decision Result
✅ A well-structured monolith is simpler, faster to build, and more interview-friendly than premature microservices.

---

## 13. Why Manual Testing (Not Automated)?

### Decision
Focus on manual testing instead of building automated test suites.

### Rationale

**Time Constraint**:
- 24 hours to build entire app
- Writing tests can take 30-50% of development time
- Manual testing is faster for MVP

**Scope**:
- 30 requests in seed data = good test dataset
- Can manually test all flows in 1-2 hours
- Automated tests would take 3-4 hours to write

**Interview Context**:
- Demonstrable working app more valuable
- Can discuss testing strategy in interview
- Can add tests later if requested

### For Production
Would definitely include:
- Unit tests (services, utilities)
- Integration tests (API endpoints)
- E2E tests (user flows)
- Test coverage tools

### Decision Result
✅ Manual testing is a pragmatic choice for the time constraint, with clear documentation of test cases showing professional approach.

---

## 14. Why These Specific Enums?

### Decision
Use database enums for ReturnReason, ReturnStatus, ResolutionType.

### Rationale

**Pros**:
- **Type safety**: Can only use valid values
- **Self-documenting**: Clear what values are allowed
- **Database enforced**: Invalid values rejected at DB level
- **No lookup tables**: Simpler than separate reference tables
- **Compile-time safety**: TypeScript knows valid values

**Cons**:
- Harder to change (requires migration)
- Can't be user-configurable
- Less flexible than string fields

### Why Not Lookup Tables?
```sql
-- ❌ More complex alternative
CREATE TABLE return_reasons (id, name, description);
CREATE TABLE return_requests (reason_id INT REFERENCES return_reasons(id));
```

Lookup tables make sense when:
- Values need descriptions/metadata
- Values are user-configurable
- Values change frequently
- Need translation/i18n

For this app:
- Values are fixed by business requirements
- No metadata needed beyond the value itself
- Enums are simpler and sufficient

### Decision Result
✅ Enums are the right choice for fixed, business-defined value sets in this application.

---

## 15. Why Transactions for Multi-Step Operations?

### Decision
Use database transactions when updating status AND adding notes together.

### Rationale

**Example**: Approving a request
```typescript
// ✅ WITH transaction: atomic
await prisma.$transaction([
  prisma.returnRequest.update({ 
    where: { id }, 
    data: { status: 'APPROVED' } 
  }),
  prisma.note.create({ 
    data: { returnRequestId: id, content: 'Approved' } 
  })
]);

// ❌ WITHOUT transaction: can fail halfway
await prisma.returnRequest.update({ 
  where: { id }, 
  data: { status: 'APPROVED' } 
}); // ✅ Succeeds
await prisma.note.create({ 
  data: { returnRequestId: id, content: 'Approved' } 
}); // ❌ Fails - now status is approved but no note!
```

**Why This Matters**:
- Both operations succeed, or both fail
- No partial updates
- Data consistency maintained
- Proper database use

### When NOT to Use Transactions
- Single operation (transaction overhead not needed)
- Read-only queries (no data changes)
- Operations that can partially succeed

### Decision Result
✅ Transactions ensure data integrity for multi-step operations, demonstrating understanding of database concepts.

---

## Trade-offs Summary

| Decision | Main Benefit | Main Trade-off |
|----------|-------------|----------------|
| Next.js App Router | Simplicity, single codebase | Less flexible than separate backend |
| PostgreSQL | ACID compliance, powerful queries | Requires setup |
| Prisma | Type safety, great DX | Abstraction layer |
| Zod | Type inference, runtime validation | Another library to learn |
| Tailwind | Fast styling, consistency | Verbose HTML |
| Soft Delete | Data retention, safety | Must filter in queries |
| No Auth | Faster development | Not production-ready |
| Route Handlers | Integrated API | Tied to Next.js |
| No State Library | Simplicity | Manual prop passing |
| Server-side Ops | Performance, scalability | Backend complexity |
| CUID | Security, uniqueness | Less readable |
| Monolith | Simple, fast to build | All-or-nothing scaling |
| Manual Testing | Time-efficient for MVP | No regression protection |
| Enums | Type safety, simplicity | Less flexible |
| Transactions | Data consistency | Slight performance cost |

---

## Key Interview Talking Points

When explaining technical decisions in an interview:

1. **Context Matters**: "For a 24-hour assessment, simplicity was prioritized..."
2. **Trade-offs**: "We used X which gives us Y, but means we can't easily Z..."
3. **Production Considerations**: "In production, we'd also add..."
4. **Alternatives**: "We considered Y, but chose X because..."
5. **Scalability**: "This design can handle growth because..."

---

## What Would Change for Production?

If this were a real production application:

### Must Add
- Authentication and authorization
- Automated tests (unit, integration, E2E)
- Logging and monitoring
- Error tracking (Sentry, etc.)
- Rate limiting
- Input sanitization
- API versioning
- Database backups
- CI/CD pipeline
- Environment-based configuration

### Should Add
- Caching (Redis)
- Background jobs (email notifications)
- Webhooks for integrations
- Audit log of all actions
- Advanced search (Elasticsearch)
- File uploads (images of damaged items)
- Email notifications
- Internationalization
- Performance monitoring
- Security headers

### Nice to Have
- Real-time updates (WebSockets)
- Mobile app
- Advanced analytics
- Export functionality
- Bulk operations
- API documentation (Swagger)
- Admin dashboard
- Customizable workflows

---

This technical decisions document provides:
- ✅ Clear rationale for each major choice
- ✅ Consideration of alternatives
- ✅ Honest assessment of trade-offs
- ✅ Interview-ready explanations
- ✅ Production migration path
- ✅ Demonstration of architectural thinking
