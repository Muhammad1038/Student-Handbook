from django.db import models
from accounts.models import StudentProfile

class Module(models.Model):
    order = models.PositiveIntegerField(unique=True)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default='')
    estimated_minutes = models.PositiveIntegerField(default=5)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"Module {self.order}: {self.title}"


class Section(models.Model):
    module = models.ForeignKey(Module, on_delete=models.CASCADE, related_name='sections')
    order = models.PositiveIntegerField()
    title = models.CharField(max_length=200)
    content = models.TextField()

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"{self.module.title} - Section {self.order}: {self.title}"


class Quiz(models.Model):
    module = models.OneToOneField(Module, on_delete=models.CASCADE, related_name='quiz')
    title = models.CharField(max_length=200)
    pass_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=70.00)
    time_limit_seconds = models.PositiveIntegerField(default=300)

    def __str__(self):
        return f"Quiz for {self.module.title} (Pass threshold: {self.pass_percentage}%)"


class Question(models.Model):
    quiz = models.ForeignKey(Quiz, on_delete=models.CASCADE, related_name='questions')
    order = models.PositiveIntegerField()
    text = models.TextField()
    explanation = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"Q{self.order}: {self.text[:50]}"


class Option(models.Model):
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name='options')
    label = models.CharField(max_length=2) # 'A', 'B', 'C', 'D'
    text = models.CharField(max_length=400)
    is_correct = models.BooleanField(default=False)

    class Meta:
        ordering = ['label']

    def __str__(self):
        return f"{self.label}: {self.text}"


class QuizAttempt(models.Model):
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name='quiz_attempts')
    quiz = models.ForeignKey(Quiz, on_delete=models.CASCADE, related_name='attempts')
    score_percent = models.DecimalField(max_digits=5, decimal_places=2)
    passed = models.BooleanField()
    attempt_number = models.PositiveIntegerField(default=1)
    attempted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-attempted_at']

    def __str__(self):
        status = "PASSED" if self.passed else "FAILED"
        return f"{self.student.identifier} - {self.quiz.module.title} ({self.score_percent}% - {status})"


class StudentProgress(models.Model):
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name='progress')
    module = models.ForeignKey(Module, on_delete=models.CASCADE, related_name='student_progress')
    is_unlocked = models.BooleanField(default=False)
    is_completed = models.BooleanField(default=False)
    highest_score = models.DecimalField(max_digits=5, decimal_places=2, default=0.00)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ('student', 'module')
        ordering = ['module__order']

    def __str__(self):
        status = "Completed" if self.is_completed else ("Unlocked" if self.is_unlocked else "Locked")
        return f"{self.student.identifier} - {self.module.title} [{status}]"
