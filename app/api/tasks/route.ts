// app/api/tasks/route.ts - UPDATED WITH CORRECT IMPORTS
import { NextRequest, NextResponse } from 'next/server'
import { query, transaction } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('Task creation request:', JSON.stringify(body, null, 2))

    const {
      title,
      description,
      subject,
      grade,
      difficulty,
      estimatedTimeMinutes,
      tutorId,
      studentIds = [],
      noteContent,
      questionData,
      parentVisibility = false,
      videoLink,
      images = []
    } = body

    // VALIDATION
    console.log('Validation check:', {
      hasTitle: !!title,
      hasTutorId: !!tutorId,
      title,
      tutorId,
      studentIds,
      subject,
      grade
    })

    if (!title || !tutorId) {
      return NextResponse.json(
        { error: 'Title and tutor ID are required', received: { title, tutorId } },
        { status: 400 }
      )
    }

    // Use transaction helper for database operations
    try {
      const result = await transaction(async (connection) => {
        // Insert task
        const insertResult = await connection.execute(
          `INSERT INTO tasks (
            title, 
            description, 
            subject, 
            grade_level, 
            difficulty, 
            estimated_time_minutes, 
            created_by,
            note_content,
            video_link,
            images,
            parent_visibility,
            status,
            priority,
            created_at,
            updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'medium', NOW(), NOW())`,
          [
            title,
            description || null,
            subject || null,
            grade ? parseInt(grade) : null,
            difficulty || 'beginner',
            estimatedTimeMinutes || 30,
            tutorId,
            noteContent || null,
            videoLink || null,
            images.length > 0 ? JSON.stringify(images) : null,
            parentVisibility ? 1 : 0
          ]
        )

        // Get the inserted task ID
        const taskId = (insertResult as any)[0].insertId
        console.log('Task created with ID:', taskId)

        // Assign to selected students
        if (studentIds && studentIds.length > 0) {
          // Prepare student assignments
          for (const studentId of studentIds) {
            await connection.execute(
              `INSERT INTO student_tasks (task_id, student_id, status, created_at, updated_at) 
               VALUES (?, ?, 'pending', NOW(), NOW())`,
              [taskId, studentId]
            )
          }
        }

        // Get the newly created task with complete details
        const [taskRows] = await connection.execute(
          `SELECT t.*,
            COUNT(DISTINCT st.student_id) as assigned_count
           FROM tasks t
           LEFT JOIN student_tasks st ON t.id = st.task_id
           WHERE t.id = ?
           GROUP BY t.id`,
          [taskId]
        )

        const task = (taskRows as any[])[0]

        return {
          success: true,
          message: 'Task created successfully',
          taskId: taskId,
          task: {
            id: taskId.toString(),
            title: task.title,
            description: task.description,
            subject: task.subject,
            grade_level: task.grade_level,
            difficulty: task.difficulty,
            estimated_time_minutes: task.estimated_time_minutes,
            note_content: task.note_content,
            video_link: task.video_link,
            images: task.images ? JSON.parse(task.images) : [],
            parent_visibility: task.parent_visibility,
            created_at: task.created_at,
            created_by: task.created_by,
            assigned_count: task.assigned_count || 0
          }
        }
      })

      return NextResponse.json(result)

    } catch (error) {
      console.error('Database operation failed:', error)
      
      // Detailed error logging
      if (error instanceof Error) {
        console.error('Error details:', {
          message: error.message,
          stack: error.stack,
          code: (error as any).code,
          sqlMessage: (error as any).sqlMessage
        })
      }
      
      return NextResponse.json(
        { 
          success: false,
          error: 'Database insertion failed',
          details: error instanceof Error ? error.message : 'Unknown database error',
          code: (error as any).code || 'UNKNOWN'
        },
        { status: 500 }
      )
    }

  } catch (error: any) {
    console.error('Error creating task:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to create task',
        details: error.message,
        step: 'Request parsing/validation'
      },
      { status: 500 }
    )
  }
}

// GET endpoint - updated to use query function
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url)
    const limit = url.searchParams.get('limit') || '10'
    
    // Use the query helper function
    const tasks = await query<any[]>(
      `SELECT 
        t.*,
        COUNT(DISTINCT st.student_id) as assigned_count,
        COUNT(DISTINCT CASE WHEN st.status = 'completed' THEN st.student_id END) as completed_count
       FROM tasks t
       LEFT JOIN student_tasks st ON t.id = st.task_id
       GROUP BY t.id
       ORDER BY t.created_at DESC
       LIMIT ?`,
      [parseInt(limit)]
    )
    
    const formattedTasks = tasks.map((task: any) => ({
      id: task.id.toString(),
      title: task.title,
      description: task.description,
      subject: task.subject,
      grade_level: task.grade_level,
      difficulty: task.difficulty,
      estimated_time_minutes: task.estimated_time_minutes,
      note_content: task.note_content,
      video_link: task.video_link,
      images: task.images ? JSON.parse(task.images) : [],
      parent_visibility: task.parent_visibility,
      created_at: task.created_at,
      created_by: task.created_by,
      assigned_count: task.assigned_count || 0,
      completed_count: task.completed_count || 0
    }))
    
    return NextResponse.json({
      success: true,
      tasks: formattedTasks,
      count: formattedTasks.length
    })
  } catch (error: any) {
    console.error('Error fetching tasks:', error)
    return NextResponse.json({
      success: false,
      error: error.message
    }, { status: 500 })
  }
}