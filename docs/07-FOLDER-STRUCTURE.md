# Folder Structure

## Project Root

```
ReturnDesk/
├── .next/                      # Next.js build output (auto-generated)
├── node_modules/               # Dependencies (auto-generated)
├── prisma/                     # Database layer
│   ├── migrations/             # Database migration history
│   ├── schema.prisma           # Database schema definition
│   └── seed.ts                 # Seed data script
├── public/                     # Static assets
│   └── (icons, images, etc.)
├── src/                        # Application source code
│   ├── app/                    # Next.js App Router
│   ├── components/             # React components
│   ├── lib/                    # Shared utilities
│   ├── services/               # Business logic layer
│   └── types/                  # TypeScript type definitions
├── docs/                       # Architecture documentation
├── .env                        # Environment variables (not committed)
├── .env.example                # Example environment variables
├── .gitignore                  # Git ignore rules
├── next.config.js              # Next.js configuration
├── package.json                # Dependencies and scripts
├── tsconfig.json               # TypeScript configuration
├── tailwind.config.ts          # Tailwind CSS configuration
├── postcss.config.js           # PostCSS configuration
└── README.md                   # Project overview
```

---

## Detailed Source Structure

### `/src/app/` - Next.js App Router

```
src/app/
├── layout.tsx                  # Root layout (HTML structure, global providers)
├── page.tsx                    # Dashboard page (/)
├── globals.css                 # Global styles and Tailwind imports
│
├── api/                        # API routes (backend)
│   ├── returns/
│   │   ├── route.ts            # POST (create), GET (list)
│   │   └── [id]/
│   │       ├── route.ts        # GET (detail), PATCH (update), DELETE (soft delete)
│   │       ├── approve/
│   │       │   └── route.ts    # POST (approve request)
│   │       ├── reject/
│   │       │   └── route.ts    # POST (reject request)
│   │       ├── complete/
│   │       │   └── route.ts    # POST (complete request)
│   │       └── notes/
│   │           └── route.ts    # POST (add note)
│   └── stats/
│       └── route.ts            # GET (dashboard statistics)
│
└── returns/                    # Return request pages (frontend)
    ├── page.tsx                # List page with search/filter
    ├── new/
    │   └── page.tsx            # Create new request form
    └── [id]/
        ├── page.tsx            # Request details view
        └── edit/
            └── page.tsx        # Edit request form
```

**Responsibilities**:
- **layout.tsx**: HTML wrapper, global providers, metadata
- **page.tsx**: Dashboard with statistics cards
- **api/**: Backend endpoints (RESTful routes)
- **returns/**: Frontend pages for return management

---

### `/src/components/` - React Components

```
src/components/
├── ui/                         # Reusable UI components
│   ├── Button.tsx              # Styled button component
│   ├── Badge.tsx               # Status/reason badges
│   ├── Input.tsx               # Form input field
│   ├── Select.tsx              # Dropdown select
│   ├── Textarea.tsx            # Multi-line text input
│   ├── Modal.tsx               # Modal dialog
│   ├── Card.tsx                # Card container
│   ├── Table.tsx               # Table component
│   ├── Pagination.tsx          # Pagination controls
│   ├── Loading.tsx             # Loading spinner
│   └── ErrorMessage.tsx        # Error display component
│
├── returns/                    # Return-specific components
│   ├── ReturnRequestTable.tsx  # Table of return requests
│   ├── ReturnRequestCard.tsx   # Card view of single request
│   ├── ReturnFilters.tsx       # Search and filter controls
│   ├── ReturnForm.tsx          # Create/edit form
│   ├── ApprovalModal.tsx       # Approval dialog with resolution
│   ├── RejectionModal.tsx      # Rejection dialog
│   ├── CompletionModal.tsx     # Completion dialog
│   ├── DeleteModal.tsx         # Delete confirmation
│   ├── NotesList.tsx           # Chronological notes display
│   ├── AddNoteForm.tsx         # Note input form
│   └── StatusBadge.tsx         # Status-specific badge
│
└── dashboard/                  # Dashboard-specific components
    ├── StatsCard.tsx           # Statistic card
    ├── StatusChart.tsx         # Status distribution chart
    └── ReasonChart.tsx         # Reason distribution chart
```

**Responsibilities**:
- **ui/**: Generic, reusable components (can be used anywhere)
- **returns/**: Domain-specific components for return management
- **dashboard/**: Dashboard visualization components

**Component Guidelines**:
- Keep components small and focused
- Use TypeScript for props
- Extract reusable UI patterns to `/ui`
- Domain logic stays in services, not components

---

### `/src/lib/` - Shared Utilities

```
src/lib/
├── prisma.ts                   # Prisma client singleton
├── utils.ts                    # Helper functions
├── constants.ts                # App-wide constants
├── formatters.ts               # Data formatting utilities
└── validators.ts               # Shared validation helpers
```

**File Purposes**:

#### `prisma.ts`
Singleton Prisma client to avoid connection issues in development.

```typescript
import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
```

#### `utils.ts`
General helper functions.

```typescript
export function cn(...classes: string[]) {
  return classes.filter(Boolean).join(' ');
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}
```

#### `constants.ts`
App-wide constants.

```typescript
export const RETURN_REASONS = {
  DAMAGED: 'Damaged',
  WRONG_ITEM: 'Wrong Item',
  SIZE_ISSUE: 'Size Issue',
  NOT_AS_DESCRIBED: 'Not As Described',
  CHANGED_MIND: 'Changed Mind'
} as const;

export const RETURN_STATUSES = {
  OPEN: 'Open',
  IN_REVIEW: 'In Review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  COMPLETED: 'Completed'
} as const;

export const RESOLUTION_TYPES = {
  REFUND: 'Refund',
  REPLACEMENT: 'Replacement',
  STORE_CREDIT: 'Store Credit'
} as const;
```

#### `formatters.ts`
Data formatting utilities.

```typescript
export function formatCurrency(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function formatReference(id: number): string {
  return `RET-${new Date().getFullYear()}-${String(id).padStart(6, '0')}`;
}
```

---

### `/src/services/` - Business Logic Layer

```
src/services/
├── returnService.ts            # Core return request operations
├── noteService.ts              # Note management
├── statsService.ts             # Dashboard statistics
├── validationService.ts        # Business rule validation
└── errors.ts                   # Custom error classes
```

**File Purposes**:

#### `returnService.ts`
All return request business logic.

```typescript
export async function createRequest(data: CreateRequestInput): Promise<ReturnRequest>
export async function listRequests(params: ListParams): Promise<{ items: ReturnRequest[], pagination: Pagination }>
export async function getRequest(id: string): Promise<ReturnRequest>
export async function updateRequest(id: string, data: UpdateRequestInput): Promise<ReturnRequest>
export async function approveRequest(id: string, resolution: Resolution): Promise<ReturnRequest>
export async function rejectRequest(id: string, reason?: string): Promise<ReturnRequest>
export async function completeRequest(id: string, note?: string): Promise<ReturnRequest>
export async function deleteRequest(id: string): Promise<void>
```

#### `noteService.ts`
Note-related operations.

```typescript
export async function addNote(returnRequestId: string, content: string): Promise<Note>
export async function getNotes(returnRequestId: string): Promise<Note[]>
```

#### `statsService.ts`
Statistics aggregation.

```typescript
export async function getStats(): Promise<DashboardStats>
```

#### `validationService.ts`
Business rule validation logic.

```typescript
export function validateStatusTransition(from: Status, to: Status): void
export function validateRefund(resolutionType: ResolutionType, refundAmount?: number): void
export function canEditFields(status: Status): boolean
export function canDelete(status: Status): boolean
export async function checkDuplicateReturn(data: CheckDuplicateInput): Promise<boolean>
```

#### `errors.ts`
Custom error classes for consistent error handling.

```typescript
export class ValidationError extends Error { code = 'VALIDATION_ERROR' }
export class NotFoundError extends Error { code = 'NOT_FOUND' }
export class DuplicateError extends Error { code = 'DUPLICATE_RETURN' }
export class ConflictError extends Error { code: string }
```

**Service Layer Guidelines**:
- All business logic lives here
- Services call Prisma, never called by Prisma
- Services throw typed errors
- Services are stateless (no instance state)
- Services can call other services

---

### `/src/types/` - TypeScript Types

```
src/types/
└── index.ts                    # Shared type definitions
```

**Example Types**:

```typescript
// API request/response types
export interface CreateRequestInput {
  customerName: string;
  customerEmail: string;
  orderNumber: string;
  itemName: string;
  itemSku: string;
  returnReason: ReturnReason;
}

export interface ListParams {
  page: number;
  limit: number;
  search?: string;
  status?: ReturnStatus;
  returnReason?: ReturnReason;
  sortBy: 'createdAt' | 'status' | 'customerName';
  sortOrder: 'asc' | 'desc';
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// Extend Prisma types when needed
export type ReturnRequestWithNotes = Prisma.ReturnRequestGetPayload<{
  include: { notes: true }
}>;
```

---

### `/prisma/` - Database Layer

```
prisma/
├── migrations/                 # Migration history (auto-generated)
│   ├── 20241203_init/
│   │   └── migration.sql
│   └── migration_lock.toml
├── schema.prisma               # Database schema
└── seed.ts                     # Seed data script
```

**File Purposes**:

#### `schema.prisma`
Complete database schema (see Database Design doc).

#### `seed.ts`
Script to populate database with test data.

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Create 30+ return requests
  // Distribute across statuses and reasons
  // Add notes to some requests
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
```

Run with: `npm run seed`

---

## How Layers Connect

### Frontend → API
```typescript
// In React component
const response = await fetch('/api/returns', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(formData)
});
const { data } = await response.json();
```

### API → Service
```typescript
// In /src/app/api/returns/route.ts
import { createRequest } from '@/services/returnService';

export async function POST(request: Request) {
  const body = await request.json();
  const validated = schema.parse(body); // Zod validation
  const result = await createRequest(validated);
  return NextResponse.json({ data: result }, { status: 201 });
}
```

### Service → Prisma
```typescript
// In /src/services/returnService.ts
import { prisma } from '@/lib/prisma';

export async function createRequest(data: CreateRequestInput) {
  // Business logic
  const reference = generateReference();
  await checkDuplicate(data);
  
  // Database operation
  const request = await prisma.returnRequest.create({
    data: { ...data, reference }
  });
  
  return request;
}
```

### Prisma → Database
```typescript
// Prisma generates and executes SQL
// Developer sees type-safe TypeScript API
await prisma.returnRequest.create({ data });

// Becomes SQL:
// INSERT INTO return_requests (id, reference, customer_name, ...) 
// VALUES (...)
```

---

## Import Path Aliases

Configure in `tsconfig.json`:

```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"],
      "@/components/*": ["./src/components/*"],
      "@/services/*": ["./src/services/*"],
      "@/lib/*": ["./src/lib/*"],
      "@/types/*": ["./src/types/*"]
    }
  }
}
```

**Usage**:
```typescript
// Instead of: import { Button } from '../../components/ui/Button'
import { Button } from '@/components/ui/Button';

// Instead of: import { prisma } from '../../lib/prisma'
import { prisma } from '@/lib/prisma';
```

---

## Environment Variables

### `.env` (not committed)
```env
DATABASE_URL="postgresql://user:password@localhost:5432/returndesk"
```

### `.env.example` (committed)
```env
DATABASE_URL="postgresql://user:password@localhost:5432/returndesk"
```

**Access in code**:
```typescript
const dbUrl = process.env.DATABASE_URL;
```

---

## Configuration Files

### `next.config.js`
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Add configuration as needed
};

module.exports = nextConfig;
```

### `tailwind.config.ts`
```typescript
import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // Custom theme extensions
    },
  },
  plugins: [],
};

export default config;
```

### `tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

---

## NPM Scripts

In `package.json`:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "db:generate": "prisma generate",
    "db:migrate": "prisma migrate dev",
    "db:push": "prisma db push",
    "db:studio": "prisma studio",
    "db:seed": "tsx prisma/seed.ts",
    "db:reset": "prisma migrate reset && npm run db:seed"
  }
}
```

**Usage**:
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run db:migrate` - Create migration and apply
- `npm run db:seed` - Populate database with seed data
- `npm run db:studio` - Open Prisma Studio GUI

---

## File Naming Conventions

### React Components
- **PascalCase**: `ReturnRequestTable.tsx`, `Button.tsx`
- **Collocate styles**: If needed, `Button.module.css`

### Services and Utilities
- **camelCase**: `returnService.ts`, `formatters.ts`

### API Routes
- **lowercase**: `route.ts` (Next.js convention)
- **Dynamic segments**: `[id]/route.ts`

### Type Files
- **lowercase**: `index.ts`, `types.ts`

### Database Files
- **lowercase**: `schema.prisma`, `seed.ts`

---

## Growth Considerations

### Adding New Features
1. **New entity**: Add to `schema.prisma`, create migration
2. **New service**: Add file in `/src/services`
3. **New API endpoint**: Add route in `/src/app/api`
4. **New page**: Add page in `/src/app`
5. **New component**: Add to appropriate `/src/components` subfolder

### Code Organization Principles
- **Separation of Concerns**: Each layer has clear responsibility
- **Colocation**: Related files are near each other
- **Discoverability**: Clear folder names indicate purpose
- **Scalability**: Structure supports growth without reorganization

---

## Documentation Location

All architecture and planning docs in `/docs`:
- Keeps documentation close to code
- Version controlled alongside implementation
- Easy to reference during development

---

## What This Structure Provides

✅ **Clear Separation**: Each layer has distinct responsibility  
✅ **Easy Navigation**: Intuitive folder names and organization  
✅ **Type Safety**: TypeScript throughout with proper imports  
✅ **Scalability**: Structure supports growth  
✅ **Maintainability**: Related code stays together  
✅ **Interview-Ready**: Easy to explain and diagram  
✅ **Best Practices**: Follows Next.js App Router conventions  

This folder structure is:
- Simple enough for a beginner to understand
- Professional enough for production
- Well-organized for a 24-hour assessment
- Clear enough to explain in an interview
