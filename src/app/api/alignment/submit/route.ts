import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../../lib/auth'
import { AlignmentService, AlignmentPoint } from '../../../../lib/services/alignment'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { x, y, groupId }: { x: number; y: number; groupId?: string } = body

    // Validate input
    if (typeof x !== 'number' || typeof y !== 'number') {
      return NextResponse.json(
        { error: 'Invalid coordinates. x and y must be numbers.' },
        { status: 400 }
      )
    }

    const point: AlignmentPoint = { x, y }
    const result = await AlignmentService.submitAlignment(
      session.user.id,
      point,
      groupId
    )

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      submission: result.submission
    })

  } catch (error) {
    console.error('Error in alignment submission:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 