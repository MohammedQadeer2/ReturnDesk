// TypeScript type definitions for ReturnDesk

import { ReturnRequest, Note, ReturnStatus, ReturnReason, ResolutionType } from '@prisma/client'

// API request types
export interface CreateRequestInput {
  customerName: string
  customerEmail: string
  phoneNumber: string
  orderNumber: string
  purchaseDate: string
  itemName: string
  itemSku: string
  quantity?: number
  purchasePrice: number
  returnReason: ReturnReason
  description: string
}

export interface UpdateRequestInput {
  customerName?: string
  customerEmail?: string
  phoneNumber?: string
  orderNumber?: string
  purchaseDate?: string
  itemName?: string
  itemSku?: string
  quantity?: number
  purchasePrice?: number
  returnReason?: ReturnReason
  description?: string
  status?: ReturnStatus
}

export interface ApproveRequestInput {
  resolutionType: ResolutionType
  refundAmount?: number
}

export interface RejectRequestInput {
  reason?: string
}

export interface CompleteRequestInput {
  note?: string
}

export interface AddNoteInput {
  content: string
}

// List/filter parameters
export interface ListRequestsParams {
  page?: number
  limit?: number
  search?: string
  status?: ReturnStatus
  returnReason?: ReturnReason
  sortBy?: 'createdAt' | 'status' | 'customerName'
  sortOrder?: 'asc' | 'desc'
}

// Pagination metadata
export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

// API response types
export interface PaginatedResponse<T> {
  items: T[]
  pagination: PaginationMeta
}

export type ReturnRequestWithNotes = ReturnRequest & {
  notes: Note[]
}

// Dashboard statistics
export interface DashboardStats {
  byStatus: Record<string, number>
  byReason: Record<string, number>
  total: number
  recentRequests: number
}
