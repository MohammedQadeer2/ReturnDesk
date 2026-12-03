// Note Service
// Business logic for note operations

import { prisma } from '@/lib/prisma'
import { Note } from '@prisma/client'
import { AddNoteInput } from '@/types'
import { NotFoundError } from './errors'

/**
 * Add a note to a return request
 * Business Rule 6: Notes are append-only (immutable after creation)
 */
export async function addNote(
  returnRequestId: string,
  input: AddNoteInput
): Promise<Note> {
  // Verify return request exists and is not deleted
  const request = await prisma.returnRequest.findFirst({
    where: {
      id: returnRequestId,
      isDeleted: false,
    },
  })
  
  if (!request) {
    throw new NotFoundError('Return request not found')
  }
  
  // Create note
  const note = await prisma.note.create({
    data: {
      returnRequestId,
      content: input.content,
    },
  })
  
  return note
}

/**
 * Get all notes for a return request in chronological order
 */
export async function getNotes(returnRequestId: string): Promise<Note[]> {
  const notes = await prisma.note.findMany({
    where: { returnRequestId },
    orderBy: { createdAt: 'asc' },
  })
  
  return notes
}
