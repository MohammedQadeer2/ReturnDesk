// Business rule validation service
// All validation logic for ReturnDesk business rules

import { ReturnStatus, ResolutionType } from '@prisma/client'
import { ValidationError, InvalidStateTransitionError, ConflictError } from './errors'

// Valid status transitions map
const VALID_TRANSITIONS: Record<ReturnStatus, ReturnStatus[]> = {
  OPEN: ['IN_REVIEW'],
  IN_REVIEW: ['APPROVED', 'REJECTED'],
  APPROVED: ['COMPLETED'],
  REJECTED: [],
  COMPLETED: [],
}

/**
 * Business Rule 1: Validate status transition
 * Only allows valid state transitions per the documented lifecycle
 */
export function validateStatusTransition(from: ReturnStatus, to: ReturnStatus): void {
  const allowedTransitions = VALID_TRANSITIONS[from]
  
  if (!allowedTransitions.includes(to)) {
    throw new InvalidStateTransitionError(from, to)
  }
}

/**
 * Business Rule 2 & 3: Validate approval with resolution
 * - Resolution type is required
 * - Refund requires amount > 0
 * - Non-refund resolutions must not have refund amount
 */
export function validateApproval(
  resolutionType: ResolutionType,
  refundAmount?: number | null
): void {
  if (resolutionType === 'REFUND') {
    // Refund REQUIRES an amount > 0
    if (!refundAmount || refundAmount <= 0) {
      throw new ValidationError('Refund amount must be greater than zero when resolution type is REFUND')
    }
  } else {
    // REPLACEMENT and STORE_CREDIT must NOT have refund amount
    if (refundAmount !== null && refundAmount !== undefined) {
      throw new ValidationError(`Refund amount should not be provided for ${resolutionType} resolution type`)
    }
  }
}

/**
 * Business Rule 5: Check if fields can be edited
 * Customer and item fields are locked after approval, rejection, or completion
 */
export function canEditFields(status: ReturnStatus): boolean {
  return status === 'OPEN' || status === 'IN_REVIEW'
}

/**
 * Business Rule 5: Validate that locked fields are not being updated
 */
export function validateLockedFields(
  currentStatus: ReturnStatus,
  updateFields: string[]
): void {
  const lockedFields = [
    'customerName',
    'customerEmail',
    'orderNumber',
    'itemName',
    'itemSku',
    'quantity',
    'returnReason',
  ]
  
  const isUpdatingLockedField = updateFields.some(field => lockedFields.includes(field))
  
  if (!canEditFields(currentStatus) && isUpdatingLockedField) {
    throw new ConflictError(
      'Cannot edit request details after it has been approved, rejected, or completed',
      'LOCKED_FIELDS'
    )
  }
}

/**
 * Business Rule 7: Check if request can be soft deleted
 * Only OPEN or REJECTED requests can be deleted
 */
export function canDelete(status: ReturnStatus): boolean {
  return status === 'OPEN' || status === 'REJECTED'
}

/**
 * Business Rule 7: Validate soft delete eligibility
 */
export function validateDelete(status: ReturnStatus): void {
  if (!canDelete(status)) {
    throw new ConflictError(
      'Cannot delete return request in current status. Only OPEN or REJECTED requests can be deleted.',
      'INVALID_OPERATION'
    )
  }
}

/**
 * Validate that a request is in the required status for an operation
 */
export function validateRequiredStatus(
  currentStatus: ReturnStatus,
  requiredStatus: ReturnStatus,
  operation: string
): void {
  if (currentStatus !== requiredStatus) {
    throw new ConflictError(
      `Return request must be in ${requiredStatus} status to ${operation}`,
      'INVALID_STATE_TRANSITION'
    )
  }
}
