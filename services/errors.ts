// Custom error classes for consistent error handling

export class ValidationError extends Error {
  code = 'VALIDATION_ERROR'
  constructor(message: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

export class NotFoundError extends Error {
  code = 'NOT_FOUND'
  constructor(message: string = 'Resource not found') {
    super(message)
    this.name = 'NotFoundError'
  }
}

export class DuplicateError extends Error {
  code = 'DUPLICATE_RETURN'
  constructor(message: string = 'An active return request already exists for this item') {
    super(message)
    this.name = 'DuplicateError'
  }
}

export class ConflictError extends Error {
  code: string
  constructor(message: string, code: string = 'INVALID_OPERATION') {
    super(message)
    this.name = 'ConflictError'
    this.code = code
  }
}

export class LockedFieldsError extends ConflictError {
  constructor(message: string = 'Cannot edit request details after it has been approved, rejected, or completed') {
    super(message, 'LOCKED_FIELDS')
    this.name = 'LockedFieldsError'
  }
}

export class InvalidStateTransitionError extends ConflictError {
  constructor(from: string, to: string) {
    super(`Invalid status transition from ${from} to ${to}`, 'INVALID_STATE_TRANSITION')
    this.name = 'InvalidStateTransitionError'
  }
}
