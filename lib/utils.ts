// Utility functions

/**
 * Format date to readable string
 */
export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Format currency (cents to dollars)
 */
export function formatCurrency(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

/**
 * Format return status to display name
 */
export function formatStatus(status: string): string {
  const statusMap: Record<string, string> = {
    OPEN: 'Open',
    IN_REVIEW: 'In Review',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    COMPLETED: 'Completed',
  }
  return statusMap[status] || status
}

/**
 * Format return reason to display name
 */
export function formatReason(reason: string): string {
  const reasonMap: Record<string, string> = {
    DAMAGED: 'Damaged',
    WRONG_ITEM: 'Wrong Item',
    SIZE_ISSUE: 'Size Issue',
    NOT_AS_DESCRIBED: 'Not As Described',
    CHANGED_MIND: 'Changed Mind',
  }
  return reasonMap[reason] || reason
}

/**
 * Get status badge color classes
 */
export function getStatusColor(status: string): string {
  const colorMap: Record<string, string> = {
    OPEN: 'bg-blue-100 text-blue-800',
    IN_REVIEW: 'bg-yellow-100 text-yellow-800',
    APPROVED: 'bg-green-100 text-green-800',
    REJECTED: 'bg-red-100 text-red-800',
    COMPLETED: 'bg-gray-100 text-gray-800',
  }
  return colorMap[status] || 'bg-gray-100 text-gray-800'
}

/**
 * Combine class names
 */
export function cn(...classes: (string | boolean | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}
