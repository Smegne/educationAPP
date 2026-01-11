// app/api/student/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const studentId = params.id;

    // Get student profile
    const [student] = await query<any[]>(
      `SELECT s.*, u.email, u.first_name, u.last_name 
       FROM students s
       JOIN users u ON s.user_id = u.id
       WHERE s.id = ? OR s.user_id = ?`,
      [studentId, studentId]
    );

    if (!student) {
      return NextResponse.json(
        { error: 'Student not found' },
        { status: 404 }
      );
    }

    // Get student's tasks/progress
    const tasks = await query<any[]>(
      `SELECT 
        t.id,
        t.title as topic,
        t.description,
        t.course,
        t.subject,
        t.grade_level as grade,
        t.duration_minutes,
        t.difficulty,
        st.status,
        st.score,
        st.time_spent_minutes as timeSpent,
        st.started_at,
        st.completed_at
       FROM tasks t
       LEFT JOIN student_tasks st ON t.id = st.task_id 
         AND st.student_id = ?
       WHERE t.grade_level = ? OR t.grade_level = ?
       ORDER BY t.priority DESC, t.created_at DESC`,
      [student.id, student.grade, student.grade + 1]
    );

    // Calculate statistics
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    const totalTasks = tasks.length;
    const avgScore = completedTasks > 0 
      ? Math.round(tasks.reduce((sum, t) => sum + (t.score || 0), 0) / completedTasks)
      : 0;
    
    // Get streak (you might need a separate query for this)
    const [streakData] = await query<any[]>(
      `SELECT COUNT(DISTINCT DATE(completed_at)) as streak
       FROM student_tasks
       WHERE student_id = ? 
         AND completed_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
         AND status = 'completed'`,
      [student.id]
    );

    const stats = {
      completedTasks,
      totalTasks,
      avgScore,
      streak: streakData?.streak || 0,
      points: student.points || 0
    };

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        userId: student.user_id,
        name: student.name || `${student.first_name} ${student.last_name}`,
        email: student.email,
        grade: student.grade,
        age: student.age,
        school: student.school,
        subjects: student.subjects ? JSON.parse(student.subjects) : [],
        points: student.points || 0
      },
      tasks,
      stats
    });

  } catch (error) {
    console.error('Error fetching student data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch student data' },
      { status: 500 }
    );
  }
}