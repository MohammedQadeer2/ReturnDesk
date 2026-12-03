// API error handling utilities

import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import {
  ValidationError,
  NotFoundError,
  DuplicateError,
  ConflictError,
} from '@/services/errors'

/**
 * Handle errors and return appropriate HTTP response
 */
export function handleApiError(error: unknown): NextResponse {
  console.error('API Error:', error)
  
  // Zod validation errors
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          message: 'Validation failed',
          code: 'VALIDATION_ERROR',
          details: error.errors,
        },
      },
      { status: 400 }
    )
  }
  
  // Custom validation errors
  if (error instanceof ValidationError) {
    return NextResponse.json(
      {
        error: {
          message: error.message,
          code: error.code,
        },
      },
      { status: 400 }
    )
  }
  
  // Not found errors
  if (error instanceof NotFoundError) {
    return NextResponse.json(
      {
        error: {
          message: error.message,
          code: error.code,
        },
      },
      { status: 404 }
    )
  }
  
  // Duplicate errors
  if (error instanceof DuplicateError) {
    return NextResponse.json(
      {
        error: {
          message: error.message,
          code: error.code,
        },
      },
      { status: 409 }
    )
  }
  
  // Conflict errors (business rule violations)
  if (error instanceof ConflictError) {
    return NextResponse.json(
      {
        error: {
          message: error.message,
          code: error.code,
        },
      },
      { status: 409 }
    )
  }
  
  // Generic errors
  return NextResponse.json(
    {
      error: {
        message: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
    },
    { status: 500 }
  )
}
