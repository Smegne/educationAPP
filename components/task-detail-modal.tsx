"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, BookOpen, Clock, Trophy } from "lucide-react"
import { type Task, completeStudentTask } from "@/lib/data/mock-database"
import { useToast } from "@/hooks/use-toast"

interface TaskDetailModalProps {
  task: Task
  studentId: string
  open: boolean
  onClose: () => void
}

export function TaskDetailModal({ task, studentId, open, onClose }: TaskDetailModalProps) {
  const { toast } = useToast()
  const [currentStep, setCurrentStep] = useState<"view" | "question" | "complete">("view")
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [startTime] = useState(Date.now())

  const hasQuestions =
    task.taskType === "question" || (task.taskType === "both" && task.questions && task.questions.length > 0)
  const hasNote = task.taskType === "note" || (task.taskType === "both" && task.note)

  const handleStart = () => {
    if (hasQuestions) {
      setCurrentStep("question")
    } else {
      handleComplete()
    }
  }

  const handleComplete = () => {
    // Calculate time spent (in minutes)
    const timeSpent = Math.round((Date.now() - startTime) / 1000 / 60)

    // Calculate score if there are questions
    let score: number | undefined
    if (hasQuestions && task.questions) {
      const correctAnswers = task.questions.filter((q) => {
        if (q.type === "multiple-choice") {
          return answers[q.id] === q.correctAnswer
        }
        return true // For short answer, we'll give credit
      }).length
      score = Math.round((correctAnswers / task.questions.length) * 100)
    }

    // Mark task as completed
    completeStudentTask(task.id, studentId, score, timeSpent)

    setCurrentStep("complete")

    toast({
      title: "Task Completed!",
      description: `Great job! ${score ? `You scored ${score}%` : "Keep up the good work!"}`,
    })

    // Close modal after showing completion
    setTimeout(() => {
      onClose()
    }, 2000)
  }

  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answer }))
  }

  const allQuestionsAnswered = hasQuestions && task.questions ? task.questions.every((q) => answers[q.id]) : true

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        {currentStep === "view" && (
          <>
            <DialogHeader>
              <div className="flex items-center gap-3 mb-2">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center">
                  <BookOpen className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <DialogTitle className="text-2xl">{task.topic}</DialogTitle>
                  <div className="text-sm text-muted-foreground">
                    Grade {task.grade} • {task.course}
                  </div>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-6">
              {hasNote && (
                <Card>
                  <CardContent className="pt-6">
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                      <BookOpen className="h-4 w-4" />
                      Study Material
                    </h3>
                    <div
                      className="text-muted-foreground leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: task.note || "" }}
                    />
                  </CardContent>
                </Card>
              )}

              {hasQuestions && (
                <Card className="border-secondary/50 bg-secondary/5">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold">Questions</h3>
                      <Badge variant="secondary">{task.questions?.length || 0} questions</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      You'll answer {task.questions?.length || 0} questions to complete this task.
                    </p>
                  </CardContent>
                </Card>
              )}

              <div className="flex gap-3">
                <Button className="flex-1 bg-secondary hover:bg-secondary/90" onClick={handleStart}>
                  {hasQuestions ? "Start Questions" : "Complete Task"}
                </Button>
                <Button variant="outline" onClick={onClose}>
                  Cancel
                </Button>
              </div>
            </div>
          </>
        )}

        {currentStep === "question" && hasQuestions && task.questions && (
          <>
            <DialogHeader>
              <DialogTitle>Answer the Questions</DialogTitle>
              <div className="text-sm text-muted-foreground">Take your time and do your best!</div>
            </DialogHeader>

            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="font-medium">
                    {Object.keys(answers).length}/{task.questions.length}
                  </span>
                </div>
                <Progress value={(Object.keys(answers).length / task.questions.length) * 100} />
              </div>

              {task.questions.map((question, index) => (
                <Card key={question.id}>
                  <CardContent className="pt-6 space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="h-6 w-6 rounded-full bg-secondary/20 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-semibold text-secondary">{index + 1}</span>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium mb-3">{question.question}</p>

                        {question.type === "multiple-choice" && question.options ? (
                          <RadioGroup
                            value={answers[question.id]}
                            onValueChange={(value) => handleAnswerChange(question.id, value)}
                          >
                            {question.options.map((option, optIndex) => (
                              <div
                                key={optIndex}
                                className="flex items-center space-x-2 p-3 rounded-lg hover:bg-muted/50 transition-colors"
                              >
                                <RadioGroupItem value={option} id={`${question.id}-${optIndex}`} />
                                <Label htmlFor={`${question.id}-${optIndex}`} className="cursor-pointer flex-1">
                                  {option}
                                </Label>
                              </div>
                            ))}
                          </RadioGroup>
                        ) : (
                          <Textarea
                            placeholder="Type your answer here..."
                            value={answers[question.id] || ""}
                            onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                            className="min-h-24"
                          />
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              <div className="flex gap-3">
                <Button
                  className="flex-1 bg-secondary hover:bg-secondary/90"
                  onClick={handleComplete}
                  disabled={!allQuestionsAnswered}
                >
                  Submit Answers
                </Button>
                <Button variant="outline" onClick={onClose}>
                  Cancel
                </Button>
              </div>
            </div>
          </>
        )}

        {currentStep === "complete" && (
          <div className="text-center py-8 space-y-6">
            <div className="h-20 w-20 rounded-full bg-secondary/20 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-10 w-10 text-secondary" />
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-2">Task Completed!</h3>
              <p className="text-muted-foreground">Great job! Keep up the excellent work.</p>
            </div>
            <div className="flex items-center justify-center gap-8">
              <div className="text-center">
                <div className="flex items-center gap-2 mb-1 justify-center">
                  <Trophy className="h-5 w-5 text-secondary" />
                  <span className="text-2xl font-bold">+10</span>
                </div>
                <p className="text-sm text-muted-foreground">Points Earned</p>
              </div>
              {hasQuestions && task.questions && (
                <div className="text-center">
                  <div className="flex items-center gap-2 mb-1 justify-center">
                    <Clock className="h-5 w-5 text-primary" />
                    <span className="text-2xl font-bold">{Math.round((Date.now() - startTime) / 1000 / 60)} min</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Time Spent</p>
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
