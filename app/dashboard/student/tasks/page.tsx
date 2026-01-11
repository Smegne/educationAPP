// app/dashboard/student/tasks/page.tsx - UPDATED VERSION
"use client"

import { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar, FileText, HelpCircle, Play, Loader2, AlertCircle, Database, RefreshCw, Clock, Award } from "lucide-react"
import { TaskDetailModal } from "@/components/task-detail-modal"
import { useAuth } from "@/lib/providers/auth-provider"
import { useToast } from "@/hooks/use-toast"

interface Task {
  id: string
  title: string
  description: string
  subject: string
  grade_level: number
  difficulty: string
  estimated_time_minutes: number
  note_content?: string
  video_link?: string
  images?: string[]
  parent_visibility: boolean
  created_at: string
  created_by: string
  created_by_name?: string
  status: 'not_started' | 'in_progress' | 'completed'
  score?: number
  time_spent?: number
  completed_at?: string
  started_at?: string
  questions?: any[]
}

export default function StudentTasksPage() {
  const { user, loading: authLoading, isAuthenticated } = useAuth()
  const { toast } = useToast()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [usingMockData, setUsingMockData] = useState(false)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [dbStatus, setDbStatus] = useState<{
    connected: boolean
    tablesExist: boolean
  } | null>(null)

  useEffect(() => {
    if (!authLoading) {
      if (isAuthenticated && user) {
        fetchStudentTasks()
      } else if (!authLoading && !isAuthenticated) {
        // Redirect to login if not authenticated
        window.location.href = '/login'
      }
    }
  }, [authLoading, isAuthenticated, user])

  const fetchStudentTasks = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Wait for auth to be ready
      if (authLoading || !isAuthenticated || !user) {
        console.log('Auth not ready:', { authLoading, isAuthenticated, user })
        return
      }
      
      // Debug: Check auth state
      console.log('Auth state:', {
        user,
        token: localStorage.getItem('accessToken')
      })
      
      // Get token from localStorage
      const token = localStorage.getItem('accessToken')
      
      if (!token) {
        console.error('No access token found')
        window.location.href = '/login'
        return
      }
      
      // Get student ID
      const studentId = user.studentId || user.id
      
      if (!studentId) {
        throw new Error('Student ID not found')
      }
      
      console.log('Fetching tasks for student:', studentId)
      
      // First, test database connection
      try {
        const testResponse = await fetch('/api/test-db', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
        const testData = await testResponse.json()
        
        setDbStatus({
          connected: testData.success && testData.connection,
          tablesExist: testData.tables?.student_tasks || testData.tables?.tasks
        })
        
        if (!testData.success || !testData.connection) {
          throw new Error('Database not connected')
        }
      } catch (dbError) {
        console.log('Database connection test failed, using mock data')
        setUsingMockData(true)
        setTasks(getMockTasks())
        setLoading(false)
        return
      }
      
      // Fetch student tasks from API
      const response = await fetch(`/api/student-tasks?studentId=${studentId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (response.status === 401) {
        // Token expired
        console.log('Token expired, redirecting to login')
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
        window.location.href = '/login'
        return
      }
      
      if (response.status === 403) {
        throw new Error('You do not have permission to view these tasks')
      }
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('API error response:', errorText)
        throw new Error(`API error: ${response.status}`)
      }
      
      const data = await response.json()
      console.log('Tasks API response:', data)
      
      if (Array.isArray(data)) {
        setTasks(data)
        setUsingMockData(false)
        
        if (data.length === 0) {
          toast({
            title: "No Tasks Found",
            description: "You don't have any assigned tasks yet. Check back later!",
            variant: "default"
          })
        }
      } else if (data.error) {
        throw new Error(data.error)
      } else {
        throw new Error('Invalid response format')
      }
    } catch (error) {
      console.error('Error fetching student tasks:', error)
      setError(error instanceof Error ? error.message : 'Failed to load tasks')
      setUsingMockData(true)
      setTasks(getMockTasks())
      
      toast({
        title: "Using Demo Data",
        description: "Could not connect to database. Showing sample tasks.",
        variant: "warning"
      })
    } finally {
      setLoading(false)
    }
  }

  const getMockTasks = (): Task[] => {
    return [
      {
        id: "1",
        title: "Mathematics Practice",
        description: "Complete the algebra exercises on page 45",
        subject: "math_g7",
        grade_level: 7,
        difficulty: "intermediate",
        estimated_time_minutes: 45,
        note_content: "Focus on solving linear equations. Practice makes perfect!",
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        created_by: "tutor_001",
        created_by_name: "Mr. Johnson",
        status: "not_started"
      },
      {
        id: "2",
        title: "English Essay Writing",
        description: "Write a 500-word essay about climate change",
        subject: "english_g7",
        grade_level: 7,
        difficulty: "beginner",
        estimated_time_minutes: 60,
        video_link: "https://www.youtube.com/watch?v=example",
        created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        created_by: "tutor_001",
        created_by_name: "Ms. Williams",
        status: "in_progress",
        started_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
      },
      {
        id: "3",
        title: "Science Experiment Report",
        description: "Document your observations from the chemistry lab",
        subject: "general_science_g7",
        grade_level: 7,
        difficulty: "advanced",
        estimated_time_minutes: 90,
        note_content: "Include hypothesis, procedure, observations, and conclusion.",
        created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        created_by: "tutor_002",
        created_by_name: "Dr. Brown",
        status: "completed",
        score: 88,
        time_spent: 75,
        completed_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        started_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
      }
    ]
  }

  const refreshData = () => {
    fetchStudentTasks()
  }

  const pendingTasks = tasks.filter(task => 
    task.status === 'not_started' || task.status === 'in_progress'
  )
  const completedTasks = tasks.filter(task => task.status === 'completed')
  const allTasks = tasks

  const getCourseLabel = (subject: string): string => {
    // Extract course name from subject (e.g., "math_g5" -> "Mathematics")
    const courseMap: Record<string, string> = {
      'math': 'Mathematics',
      'english': 'English',
      'amharic': 'Amharic',
      'science': 'Science',
      'general_science': 'General Science',
      'social_science': 'Social Science',
      'citizenship': 'Citizenship',
      'pva': 'PVA',
      'hpe': 'HPE',
      'it': 'IT',
      'ሂሳብ': 'Mathematics',
      'እንግሊዝኛ': 'English',
      'አማርኛ': 'Amharic',
      'አካባቢ_ሳይንስ': 'Environmental Science',
      'ስነምግባር': 'Citizenship',
      'ስነጥበብ': 'Arts',
      'ስፖርት': 'Sports'
    }

    // Remove grade suffix (e.g., "_g5")
    const baseSubject = subject.replace(/_(g\d+|g\d+)$/, '').split('_')[0]
    return courseMap[baseSubject] || subject.replace('_', ' ').toUpperCase()
  }

  const getTaskType = (task: Task): string => {
    if (task.note_content && task.questions && task.questions.length > 0) {
      return "both"
    } else if (task.note_content) {
      return "note"
    } else if (task.questions && task.questions.length > 0) {
      return "question"
    }
    return "task"
  }

  const getTaskIcon = (task: Task) => {
    const taskType = getTaskType(task)
    switch (taskType) {
      case "note":
        return <FileText className="h-4 w-4" />
      case "question":
        return <HelpCircle className="h-4 w-4" />
      case "both":
        return <FileText className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const getTaskTypeLabel = (task: Task): string => {
    const taskType = getTaskType(task)
    return taskType.charAt(0).toUpperCase() + taskType.slice(1)
  }

  const isTaskOverdue = (task: Task): boolean => {
    // Check if task was created more than 7 days ago and not completed
    const createdDate = new Date(task.created_at)
    const now = new Date()
    const daysDiff = Math.floor((now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24))
    
    return daysDiff > 7 && task.status !== 'completed'
  }

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const TaskCard = ({ task }: { task: Task }) => {
    const overdue = isTaskOverdue(task)
    const courseLabel = getCourseLabel(task.subject)

    return (
      <Card className="hover:shadow-md transition-shadow hover:border-primary/50">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <CardTitle className="text-lg">{task.title}</CardTitle>
              <CardDescription>
                <div className="flex items-center gap-2">
                  <span>{courseLabel}</span>
                  <span>•</span>
                  <span>Grade {task.grade_level}</span>
                  {task.created_by_name && (
                    <>
                      <span>•</span>
                      <span>By {task.created_by_name}</span>
                    </>
                  )}
                </div>
              </CardDescription>
            </div>
            <Badge 
              variant={
                task.status === "completed" ? "secondary" : 
                overdue ? "destructive" : 
                task.status === "in_progress" ? "default" : "outline"
              }
            >
              {task.status === "completed" ? "Completed" : 
               overdue ? "Overdue" : 
               task.status === "in_progress" ? "In Progress" : "Not Started"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              {formatDate(task.created_at)}
            </div>
            <div className="flex items-center gap-1">
              {getTaskIcon(task)}
              {getTaskTypeLabel(task)}
            </div>
            {task.difficulty && (
              <Badge variant="outline" className="text-xs capitalize">
                {task.difficulty}
              </Badge>
            )}
          </div>

          {task.description && (
            <p className="text-sm text-muted-foreground line-clamp-2">
              {task.description}
            </p>
          )}

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>Estimated: {task.estimated_time_minutes} min</span>
            {task.time_spent && (
              <>
                <span>•</span>
                <span>Actual: {task.time_spent} min</span>
              </>
            )}
          </div>

          {task.status === "completed" && (
            <div className="bg-secondary/20 rounded-lg p-3">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-secondary" />
                  <span className="text-muted-foreground">Score</span>
                </div>
                <span className="font-bold text-secondary text-lg">
                  {task.score !== undefined ? `${task.score}%` : 'Not scored'}
                </span>
              </div>
              {task.completed_at && (
                <div className="flex items-center justify-between text-sm mt-2">
                  <span className="text-muted-foreground">Completed on</span>
                  <span className="font-medium">
                    {formatDate(task.completed_at)}
                  </span>
                </div>
              )}
            </div>
          )}

          <Button
            className="w-full"
            variant={task.status === "completed" ? "outline" : "default"}
            onClick={() => setSelectedTask(task)}
          >
            <Play className="h-4 w-4 mr-2" />
            {task.status === "completed" ? "Review" : 
             task.status === "in_progress" ? "Continue" : "Start Task"}
          </Button>
        </CardContent>
      </Card>
    )
  }

  const getStatusStats = () => {
    return {
      total: tasks.length,
      completed: completedTasks.length,
      inProgress: tasks.filter(t => t.status === 'in_progress').length,
      notStarted: tasks.filter(t => t.status === 'not_started').length,
      averageScore: completedTasks.length > 0 
        ? Math.round(completedTasks.reduce((sum, t) => sum + (t.score || 0), 0) / completedTasks.length)
        : 0
    }
  }

  if (authLoading) {
    return (
      <DashboardLayout role="student" studentName={user?.firstName}>
        <div className="flex items-center justify-center min-h-[calc(100vh-200px)]">
          <div className="text-center space-y-4">
            <Loader2 className="h-10 w-10 animate-spin mx-auto text-primary" />
            <div>
              <p className="text-lg font-medium">Checking authentication...</p>
              <p className="text-sm text-muted-foreground mt-2">
                Verifying your login session
              </p>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (!isAuthenticated && !authLoading) {
    return (
      <DashboardLayout role="student">
        <div className="flex items-center justify-center min-h-[calc(100vh-200px)]">
          <div className="text-center max-w-md space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-destructive/10">
              <AlertCircle className="h-8 w-8 text-destructive" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Authentication Required</h3>
              <p className="text-muted-foreground mt-2">Please login to view your tasks</p>
            </div>
            <div className="flex gap-3 justify-center pt-4">
              <Button onClick={() => window.location.href = '/login'}>
                Go to Login
              </Button>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (loading) {
    return (
      <DashboardLayout role="student" studentName={user?.firstName}>
        <div className="flex items-center justify-center min-h-[calc(100vh-200px)]">
          <div className="text-center space-y-4">
            <Loader2 className="h-10 w-10 animate-spin mx-auto text-primary" />
            <div>
              <p className="text-lg font-medium">Loading your tasks...</p>
              <p className="text-sm text-muted-foreground mt-2">
                {dbStatus ? (
                  dbStatus.connected ? "Connected to database" : "Checking database connection..."
                ) : "Initializing..."}
              </p>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (error && !usingMockData) {
    return (
      <DashboardLayout role="student" studentName={user?.firstName}>
        <div className="flex items-center justify-center min-h-[calc(100vh-200px)]">
          <div className="text-center max-w-md space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-destructive/10">
              <AlertCircle className="h-8 w-8 text-destructive" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Unable to Load Tasks</h3>
              <p className="text-muted-foreground mt-2">{error}</p>
            </div>
            <div className="flex gap-3 justify-center pt-4">
              <Button onClick={refreshData} className="gap-2">
                <RefreshCw className="h-4 w-4" />
                Try Again
              </Button>
              <Button variant="outline" onClick={() => {
                setUsingMockData(true)
                setError(null)
                setTasks(getMockTasks())
              }}>
                Use Demo Data
              </Button>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const stats = getStatusStats()

  return (
    <DashboardLayout role="student" studentName={user?.firstName}>
      {/* Database Status Banner */}
      {usingMockData && (
        <div className="bg-yellow-50 border border-yellow-200 p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-yellow-100">
                <Database className="h-4 w-4 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-yellow-800">Using demo data</p>
                <p className="text-xs text-yellow-600">
                  {dbStatus?.connected 
                    ? "Database connected but no task data found" 
                    : "Database not connected - showing demo tasks"}
                </p>
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={refreshData}
              className="h-8 gap-2 text-yellow-700 border-yellow-300 hover:bg-yellow-100"
            >
              <RefreshCw className="h-3 w-3" />
              Retry Connection
            </Button>
          </div>
        </div>
      )}

      <div className="p-6 md:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-balance">My Tasks</h1>
            <p className="text-muted-foreground">Manage and complete your assigned tasks</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-sm text-muted-foreground">
              {stats.total} task{stats.total !== 1 ? 's' : ''}
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={refreshData}
              className="gap-2"
            >
              <RefreshCw className="h-3 w-3" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="p-4">
              <div className="text-sm text-blue-700 mb-1">Total Tasks</div>
              <div className="text-2xl font-bold text-blue-900">{stats.total}</div>
            </CardContent>
          </Card>
          <Card className="bg-green-50 border-green-200">
            <CardContent className="p-4">
              <div className="text-sm text-green-700 mb-1">Completed</div>
              <div className="text-2xl font-bold text-green-900">{stats.completed}</div>
            </CardContent>
          </Card>
          <Card className="bg-orange-50 border-orange-200">
            <CardContent className="p-4">
              <div className="text-sm text-orange-700 mb-1">In Progress</div>
              <div className="text-2xl font-bold text-orange-900">{stats.inProgress}</div>
            </CardContent>
          </Card>
          <Card className="bg-purple-50 border-purple-200">
            <CardContent className="p-4">
              <div className="text-sm text-purple-700 mb-1">Avg. Score</div>
              <div className="text-2xl font-bold text-purple-900">{stats.averageScore}%</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="pending" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="pending">
              Pending <Badge className="ml-2">{pendingTasks.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="completed">
              Completed <Badge className="ml-2">{completedTasks.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="all">
              All Tasks <Badge className="ml-2">{allTasks.length}</Badge>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="mt-6">
            {pendingTasks.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No pending tasks</h3>
                  <p className="text-muted-foreground text-center">
                    Great job! You're all caught up. Check back later for new assignments.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {pendingTasks.map((task) => (
                  <TaskCard key={task.id} task={task} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="completed" className="mt-6">
            {completedTasks.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No completed tasks yet</h3>
                  <p className="text-muted-foreground text-center">
                    Start working on your pending tasks to build your learning record.
                  </p>
                  <Button 
                    variant="outline" 
                    className="mt-4"
                    onClick={() => {
                      const pendingTab = document.querySelector('[data-value="pending"]')
                      if (pendingTab) {
                        (pendingTab as HTMLElement).click()
                      }
                    }}
                  >
                    View Pending Tasks
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {completedTasks.map((task) => (
                  <TaskCard key={task.id} task={task} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="all" className="mt-6">
            {allTasks.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No tasks assigned yet</h3>
                  <p className="text-muted-foreground text-center">
                    Your tutor hasn't assigned any tasks yet. Check back later!
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {allTasks.map((task) => (
                  <TaskCard key={task.id} task={task} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {selectedTask && (
          <TaskDetailModal 
            task={selectedTask} 
            studentId={user?.studentId || user?.id || "student_001"}
            open={!!selectedTask} 
            onClose={() => {
              setSelectedTask(null)
              // Refresh data after task completion
              fetchStudentTasks()
            }} 
          />
        )}
      </div>
    </DashboardLayout>
  )
}