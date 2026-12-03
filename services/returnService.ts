// Return Request Service
// Core business logic for return request operations

import { prisma } from '@/lib/prisma'
import { ReturnStatus, ReturnReason, ResolutionType, Prisma } from '@prisma/client'
import {
  CreateRequestInput,
  UpdateRequestInput,
  ApproveRequestInput,
  ListRequestsParams,
  PaginatedResponse,
  ReturnRequestWithNotes,
} from '@/types'
import {
  validateStatusTransition,
  validateApproval,
  validateLockedFields,
  validateDelete,
  validateRequiredStatus,
} from './validationService'
import {
  NotFoundError,
  DuplicateError,
  ConflictError,
} from './errors'

/**
 * Generate unique reference code for return request
 * Format: RET-YYYY-NNNNNN
 */
async function generateReference(): Promise<string> {
  const year = new Date().getFullYear()
  
  // Get count of requests created this year
  const count = await prisma.returnRequest.count({
    where: {
      createdAt: {
        gte: new Date(`${year}-01-01`),
      },
    },
  })
  
  // Generate reference with padded counter
  const sequence = String(count + 1).padStart(6, '0')
  return `RET-${year}-${sequence}`
}

/**
 * Business Rule 4: Check for duplicate active return
 * Prevents duplicate returns for same customer/order/item when status is active
 */
async function checkDuplicateReturn(
  customerEmail: string,
  orderNumber: string,
  itemSku: string,
  excludeId?: string
): Promise<void> {
  const existing = await prisma.returnRequest.findFirst({
    where: {
      customerEmail,
      orderNumber,
      itemSku,
      isDeleted: false,
      status: {
        notIn: ['COMPLETED', 'REJECTED'], // Active statuses only
      },
      ...(excludeId && { id: { not: excludeId } }),
    },
  })
  
  if (existing) {
    throw new DuplicateError('An active return request already exists for this item')
  }
}

/**
 * Create a new return request
 * Business Rules: 4 (duplicate prevention)
 */
export async function createRequest(
  data: CreateRequestInput
): Promise<ReturnRequestWithNotes> {
  // Check for duplicates
  await checkDuplicateReturn(data.customerEmail, data.orderNumber, data.itemSku)
  
  // Generate unique reference
  const reference = await generateReference()
  
  // Create request with default status OPEN
  const request = await prisma.returnRequest.create({
    data: {
      ...data,
      reference,
      quantity: data.quantity || 1,
    },
    include: {
      notes: {
        orderBy: { createdAt: 'asc' },
      },
    },
  })
  
  return request
}

/**
 * List return requests with server-side filtering, search, sort, and pagination
 * Business Rule 11: All operations happen in the database
 */
export async function listRequests(
  params: ListRequestsParams
): Promise<PaginatedResponse<ReturnRequestWithNotes>> {
  const {
    page = 1,
    limit = 20,
    search,
    status,
    returnReason,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = params
  
  // Ensure valid pagination
  const validatedPage = Math.max(1, page)
  const validatedLimit = Math.min(Math.max(1, limit), 100) // Max 100 per page
  
  // Build where clause
  const where: Prisma.ReturnRequestWhereInput = {
    isDeleted: false, // Always exclude soft-deleted
    ...(status && { status }),
    ...(returnReason && { returnReason }),
    ...(search && {
      OR: [
        { customerName: { contains: search, mode: 'insensitive' } },
        { customerEmail: { contains: search, mode: 'insensitive' } },
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { reference: { contains: search, mode: 'insensitive' } },
      ],
    }),
  }
  
  // Execute queries in parallel
  const [items, total] = await Promise.all([
    prisma.returnRequest.findMany({
      where,
      include: {
        notes: {
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { [sortBy]: sortOrder },
      skip: (validatedPage - 1) * validatedLimit,
      take: validatedLimit,
    }),
    prisma.returnRequest.count({ where }),
  ])
  
  // Calculate pagination metadata
  const totalPages = Math.ceil(total / validatedLimit)
  
  return {
    items,
    pagination: {
      page: validatedPage,
      limit: validatedLimit,
      total,
      totalPages,
      hasNext: validatedPage < totalPages,
      hasPrev: validatedPage > 1,
    },
  }
}

/**
 * Get a single return request by ID
 * Business Rule 9: Soft-deleted requests return 404
 */
export async function getRequest(id: string): Promise<ReturnRequestWithNotes> {
  const request = await prisma.returnRequest.findFirst({
    where: {
      id,
      isDeleted: false, // Exclude soft-deleted
    },
    include: {
      notes: {
        orderBy: { createdAt: 'asc' },
      },
    },
  })
  
  if (!request) {
    throw new NotFoundError('Return request not found')
  }
  
  return request
}

/**
 * Update return request
 * Business Rules: 4 (duplicate check), 5 (locked fields)
 */
export async function updateRequest(
  id: string,
  data: UpdateRequestInput
): Promise<ReturnRequestWithNotes> {
  // Get current request
  const current = await getRequest(id)
  
  // Check if trying to update locked fields
  const updateFields = Object.keys(data)
  validateLockedFields(current.status, updateFields)
  
  // If status is being changed, validate transition
  if (data.status && data.status !== current.status) {
    validateStatusTransition(current.status, data.status)
  }
  
  // If changing key fields, check for duplicates
  if (
    data.customerEmail ||
    data.orderNumber ||
    data.itemSku
  ) {
    await checkDuplicateReturn(
      data.customerEmail || current.customerEmail,
      data.orderNumber || current.orderNumber,
      data.itemSku || current.itemSku,
      id // Exclude current request
    )
  }
  
  // Update request
  const updated = await prisma.returnRequest.update({
    where: { id },
    data,
    include: {
      notes: {
        orderBy: { createdAt: 'asc' },
      },
    },
  })
  
  return updated
}

/**
 * Approve a return request with resolution details
 * Business Rules: 1 (status), 2 (resolution required), 3 (refund validation)
 */
export async function approveRequest(
  id: string,
  input: ApproveRequestInput
): Promise<ReturnRequestWithNotes> {
  const { resolutionType, refundAmount } = input
  
  // Get current request
  const current = await getRequest(id)
  
  // Must be IN_REVIEW status
  validateRequiredStatus(current.status, 'IN_REVIEW', 'approve')
  
  // Validate resolution and refund amount
  validateApproval(resolutionType, refundAmount)
  
  // Update request and add note in a transaction
  const updated = await prisma.$transaction(async (tx) => {
    // Update request with approval
    const request = await tx.returnRequest.update({
      where: { id },
      data: {
        status: 'APPROVED',
        resolutionType,
        refundAmount: refundAmount || null,
      },
      include: {
        notes: {
          orderBy: { createdAt: 'asc' },
        },
      },
    })
    
    // Add system note
    await tx.note.create({
      data: {
        returnRequestId: id,
        content: `Request approved with ${resolutionType} resolution${
          refundAmount ? ` for $${(refundAmount / 100).toFixed(2)}` : ''
        }`,
      },
    })
    
    return request
  })
  
  // Fetch updated request with new note
  return getRequest(id)
}

/**
 * Reject a return request
 * Business Rule: 1 (status transition)
 */
export async function rejectRequest(
  id: string,
  reason?: string
): Promise<ReturnRequestWithNotes> {
  // Get current request
  const current = await getRequest(id)
  
  // Must be IN_REVIEW status
  validateRequiredStatus(current.status, 'IN_REVIEW', 'reject')
  
  // Update request and optionally add note in a transaction
  await prisma.$transaction(async (tx) => {
    // Update status to REJECTED
    await tx.returnRequest.update({
      where: { id },
      data: { status: 'REJECTED' },
    })
    
    // Add note if reason provided
    if (reason) {
      await tx.note.create({
        data: {
          returnRequestId: id,
          content: `Request rejected: ${reason}`,
        },
      })
    }
  })
  
  // Return updated request
  return getRequest(id)
}

/**
 * Complete an approved return request
 * Business Rule: 1 (status transition)
 */
export async function completeRequest(
  id: string,
  note?: string
): Promise<ReturnRequestWithNotes> {
  // Get current request
  const current = await getRequest(id)
  
  // Must be APPROVED status
  validateRequiredStatus(current.status, 'APPROVED', 'complete')
  
  // Update request and optionally add note in a transaction
  await prisma.$transaction(async (tx) => {
    // Update status to COMPLETED
    await tx.returnRequest.update({
      where: { id },
      data: { status: 'COMPLETED' },
    })
    
    // Add note if provided
    if (note) {
      await tx.note.create({
        data: {
          returnRequestId: id,
          content: note,
        },
      })
    }
  })
  
  // Return updated request
  return getRequest(id)
}

/**
 * Soft delete a return request
 * Business Rules: 7 (eligibility), 8 (soft delete), 9 (hide from normal queries)
 * Note: Preserves data and notes (cascade is for hard delete only, never used)
 */
export async function deleteRequest(id: string): Promise<void> {
  // Get current request (throws if not found or already deleted)
  const current = await getRequest(id)
  
  // Validate deletion is allowed
  validateDelete(current.status)
  
  // Soft delete - set flags, preserve data
  await prisma.returnRequest.update({
    where: { id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
    },
  })
  
  // Notes are preserved (we never hard delete)
}
