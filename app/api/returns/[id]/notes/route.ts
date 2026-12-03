// POST /api/returns/[id]/notes - Add note to return request

import { NextRequest, NextResponse } from 'next/server'
import { addNote } from '@/services/noteService'
import { AddNoteSchema } from '@/lib/schemas'
import { handleApiError } from '@/lib/apiError'

/**
 * POST /api/returns/[id]/notes
 * Add a note to a return request
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    
    // Validate request body
    const validated = AddNoteSchema.parse(body)
    
    // Add note
    const result = await addNote(id, validated)
    
    return NextResponse.json({ data: result }, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
