# System Architecture

## High-Level Architecture

ReturnDesk follows a **modular monolith** architecture using Next.js as both the frontend and backend framework. This approach keeps the application simple while maintaining clear separation of concerns.

## Architecture Layers

### 1. Presentation Layer (Frontend)
**Location**: `src/app/` and `src/components/`

**Responsibilities**:
- Render UI components with React
- Handle user interactions
- Manage client-side form state
- Display loading, error, and empty states
- Make HTTP requests to API layer
- Handle client-side routing

**Key Components**:
- Dashboard page with statistics
- Request list page with search/filter/sort
- Request details page
- Create/edit request forms
- Shared UI components (buttons, badges, modals, tables)

### 2. API Layer (Backend Routes)
**Location**: `src/app/api/`

**Responsibilities**:
- Expose HTTP endpoints (RESTful)
- Validate incoming requests using Zod
- Call service layer functions
- Handle errors and return appropriate status codes
- Return consistent JSON responses
- NO business logic (delegate to service layer)

**Endpoints**:
- `POST /api/returns` - Create return request
- `GET /api/returns` - List with search/filter/pagination
- `GET /api/returns/[id]` - Get single request details
- `PATCH /api/returns/[id]` - Update request details
- `POST /api/returns/[id]/notes` - Add note
- `POST /api/returns/[id]/approve` - Approve request
- `POST /api/returns/[id]/reject` - Reject request
- `POST /api/returns/[id]/complete` - Complete request
- `DELETE /api/returns/[id]` - Soft delete request
- `GET /api/stats` - Dashboard statistics

### 3. Service Layer (Business Logic)
**Location**: `src/services/`

**Responsibilities**:
- Implement all business rules
- Coordinate database operations
- Enforce status transition rules
- Validate business constraints
- Generate reference codes
- Handle transactions for multi-step operations
- Throw descriptive errors for violations

**Services**:
- `returnService.ts` - Core return request operations
- `noteService.ts` - Note management
- `statsService.ts` - Dashboard statistics
- `validationService.ts` - Business rule validation

### 4. Data Access Layer (ORM)
**Location**: `src/lib/prisma.ts` and `prisma/schema.prisma`

**Responsibilities**:
- Define database schema
- Provide type-safe database client
- Handle database connections
- Execute queries and mutations
- Manage transactions

**Models**:
- `ReturnRequest` - Main return request entity
- `Note` - Timestamped notes attached to requests

### 5. Database Layer
**Technology**: PostgreSQL

**Responsibilities**:
- Store all application data
- Enforce referential integrity
- Provide indexes for performance
- Handle concurrent access
- Execute server-side filtering, sorting, pagination

## Component Relationships

```mermaid
graph TD
    User[User Browser]
    
    subgraph "Frontend Layer"
        Pages[Next.js Pages/Components]
        Forms[Forms & Validation]
    end
    
    subgraph "API Layer"
        Routes[Route Handlers]
        ZodValidation[Zod Schemas]
    end
    
    subgraph "Service Layer"
        ReturnService[Return Service]
        NoteService[Note Service]
        StatsService[Stats Service]
        BusinessRules[Business Rules]
    end
    
    subgraph "Data Access Layer"
        PrismaClient[Prisma Client]
        PrismaSchema[Prisma Schema]
    end
    
    subgraph "Database Layer"
        PostgreSQL[(PostgreSQL)]
    end
    
    User --> Pages
    Pages --> Forms
    Forms --> Routes
    Routes --> ZodValidation
    ZodValidation --> ReturnService
    ZodValidation --> NoteService
    ZodValidation --> StatsService
    ReturnService --> BusinessRules
    ReturnService --> PrismaClient
    NoteService --> PrismaClient
    StatsService --> PrismaClient
    PrismaClient --> PrismaSchema
    PrismaSchema --> PostgreSQL
    
    style User fill:#e1f5ff
    style Pages fill:#fff4e1
    style Routes fill:#ffe1f5
    style ReturnService fill:#e1ffe1
    style PrismaClient fill:#f5e1ff
    style PostgreSQL fill:#ffe1e1
```

## Data Flow Overview

### Request Flow
1. User interacts with React component
2. Component calls API endpoint via `fetch`
3. Route handler validates request with Zod
4. Route handler calls service function
5. Service validates business rules
6. Service calls Prisma for database operations
7. Prisma executes SQL query in PostgreSQL
8. Response flows back up the chain

### Error Flow
1. Error occurs in any layer
2. Error is caught and transformed to appropriate format
3. HTTP status code is set (400, 404, 409, 500)
4. JSON error response returned to client
5. Frontend displays error to user

## Technology Responsibilities

### Next.js App Router
- Server-side rendering (SSR)
- Route-based code splitting
- API routes as backend endpoints
- File-system routing
- React Server Components

### React
- Component composition
- Client-side interactivity
- Form management
- State management (useState, useReducer)

### TypeScript
- Type safety across all layers
- Interface definitions
- Compile-time error detection
- Enhanced IDE support

### Prisma ORM
- Schema definition
- Type-safe database client
- Migration management
- Query builder
- Relationship handling

### PostgreSQL
- Persistent data storage
- ACID transactions
- Complex queries with JOINs
- Full-text search capability
- JSON data type support (if needed)

### Zod
- Request validation
- Type inference
- Error message generation
- Schema composition

### Tailwind CSS
- Utility-first styling
- Responsive design
- Consistent design system
- No runtime CSS-in-JS overhead

## Key Architectural Decisions

### Why Modular Monolith?
- **Simplicity**: Single codebase, single deployment
- **Development Speed**: No network boundaries to debug
- **Consistency**: Shared types and validation
- **Transaction Support**: Easy to maintain data consistency
- **Perfect for MVP**: Can be split later if needed

### Why Next.js Route Handlers?
- **No Extra Server**: One less thing to configure
- **Shared Types**: Frontend and backend share TypeScript types
- **Deployment Simplicity**: Single deployment unit
- **Built-in Features**: API routes, middleware, error handling

### Why Service Layer?
- **Business Logic Isolation**: Keep routes thin
- **Reusability**: Services can be called from multiple routes
- **Testability**: Business logic can be unit tested
- **Maintainability**: Changes to business rules happen in one place

### Why Soft Delete?
- **Audit Requirements**: Data retention for compliance
- **Recovery**: Accidental deletions can be undone
- **Analytics**: Historical data remains queryable
- **Safety**: Reduces risk of data loss

## Scalability Considerations

While this is an MVP, the architecture supports future growth:

### Horizontal Scaling
- Next.js can run on multiple instances
- Database connection pooling prevents exhaustion
- Stateless API design enables load balancing

### Vertical Scaling
- Database indexes support growing datasets
- Pagination prevents loading all records
- Server-side filtering reduces data transfer

### Future Enhancements
- Add Redis for caching frequently accessed data
- Move long-running tasks to background jobs
- Add rate limiting for API protection
- Implement CDN for static assets
- Add read replicas for database scaling

## Security Considerations

### Input Validation
- All API inputs validated with Zod
- SQL injection prevented by Prisma's parameterized queries
- Type safety prevents many runtime errors

### Data Integrity
- Business rules enforced server-side
- Database constraints enforce data validity
- Transactions ensure consistency

### Error Handling
- Generic error messages to clients (no stack traces)
- Detailed logging for debugging
- Proper HTTP status codes

## Development Workflow

1. **Schema First**: Define Prisma schema
2. **Generate Client**: Run `prisma generate`
3. **Create Migration**: Run `prisma migrate dev`
4. **Build Services**: Implement business logic
5. **Create API Routes**: Expose HTTP endpoints
6. **Build UI Components**: Create React components
7. **Test**: Manual testing and verification
8. **Seed**: Populate with realistic data

## Folder Structure Summary

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API route handlers
│   ├── returns/           # Return request pages
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Dashboard
├── components/            # React components
│   ├── ui/               # Reusable UI components
│   └── returns/          # Return-specific components
├── lib/                   # Shared utilities
│   ├── prisma.ts         # Prisma client singleton
│   └── utils.ts          # Helper functions
├── services/              # Business logic
│   ├── returnService.ts
│   ├── noteService.ts
│   └── statsService.ts
└── types/                 # TypeScript types
    └── index.ts

prisma/
├── schema.prisma          # Database schema
├── migrations/            # Migration history
└── seed.ts               # Seed data script
```

This architecture provides a solid foundation that is:
- ✅ Easy to understand for beginners
- ✅ Maintainable and testable
- ✅ Scalable for future growth
- ✅ Interview-ready with clear separation of concerns
