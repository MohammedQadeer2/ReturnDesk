// Zod validation schemas for API requests

import { z } from 'zod'

// Return reasons enum
export const ReturnReasonSchema = z.enum([
  'DAMAGED',
  'WRONG_ITEM',
  'SIZE_ISSUE',
  'NOT_AS_DESCRIBED',
  'CHANGED_MIND',
])

// Return status enum
export const ReturnStatusSchema = z.enum([
  'OPEN',
  'IN_REVIEW',
  'APPROVED',
  'REJECTED',
  'COMPLETED',
])

// Resolution type enum
export const ResolutionTypeSchema = z.enum([
  'REFUND',
  'REPLACEMENT',
  'STORE_CREDIT',
])

// Create return request schema
export const CreateRequestSchema = z.object({
  customerName: z.string().min(1, 'Customer name is required').max(200),
  customerEmail: z.string().email('Valid email is required'),
  phoneNumber: z.string().min(1, 'Phone number is required').max(20),
  orderNumber: z.string().min(1, 'Order number is required').max(100),
  purchaseDate: z.string().min(1, 'Purchase date is required'), // ISO date string
  itemName: z.string().min(1, 'Item name is required').max(500),
  itemSku: z.string().min(1, 'Item SKU is required').max(100),
  quantity: z.number().int().positive().optional().default(1),
  purchasePrice: z.number().int().positive('Purchase price must be greater than 0'), // in cents
  returnReason: ReturnReasonSchema,
  description: z.string().min(1, 'Description is required').max(2000),
})

// Update return request schema (all fields optional)
export const UpdateRequestSchema = z.object({
  customerName: z.string().min(1).max(200).optional(),
  customerEmail: z.string().email().optional(),
  phoneNumber: z.string().min(1).max(20).optional(),
  orderNumber: z.string().min(1).max(100).optional(),
  purchaseDate: z.string().optional(),
  itemName: z.string().min(1).max(500).optional(),
  itemSku: z.string().min(1).max(100).optional(),
  quantity: z.number().int().positive().optional(),
  purchasePrice: z.number().int().positive().optional(),
  returnReason: ReturnReasonSchema.optional(),
  description: z.string().min(1).max(2000).optional(),
  status: z.enum(['OPEN', 'IN_REVIEW']).optional(), // Only allow these transitions via update
})

// Approve request schema
export const ApproveRequestSchema = z.object({
  resolutionType: ResolutionTypeSchema,
  refundAmount: z.number().int().positive().optional(),
})

// Reject request schema
export const RejectRequestSchema = z.object({
  reason: z.string().max(1000).optional(),
})

// Complete request schema
export const CompleteRequestSchema = z.object({
  note: z.string().max(1000).optional(),
})

// Add note schema
export const AddNoteSchema = z.object({
  content: z.string().min(1, 'Note content is required').max(1000, 'Note content cannot exceed 1000 characters'),
})

// List query parameters schema
export const ListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  status: ReturnStatusSchema.optional(),
  returnReason: ReturnReasonSchema.optional(),
  sortBy: z.enum(['createdAt', 'status', 'customerName']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})
