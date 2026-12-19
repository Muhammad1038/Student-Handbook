from django.contrib import admin
from .models import Module, Section, Quiz, Question, Option, QuizAttempt, StudentProgress

class SectionInline(admin.StackedInline):
    model = Section
    extra = 1

class OptionInline(admin.TabularInline):
    model = Option
    extra = 4

@admin.register(Module)
class ModuleAdmin(admin.ModelAdmin):
    list_display = ('order', 'title', 'estimated_minutes', 'is_published')
    list_editable = ('is_published',)
    inlines = [SectionInline]

@admin.register(Quiz)
class QuizAdmin(admin.ModelAdmin):
    list_display = ('title', 'module', 'pass_percentage', 'time_limit_seconds')

@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ('order', 'quiz', 'text')
    inlines = [OptionInline]

@admin.register(QuizAttempt)
class QuizAttemptAdmin(admin.ModelAdmin):
    list_display = ('student', 'quiz', 'score_percent', 'passed', 'attempt_number', 'attempted_at')
    list_filter = ('passed', 'quiz')
    search_fields = ('student__identifier', 'student__full_name')

@admin.register(StudentProgress)
class StudentProgressAdmin(admin.ModelAdmin):
    list_display = ('student', 'module', 'is_unlocked', 'is_completed', 'highest_score', 'completed_at')
    list_filter = ('is_unlocked', 'is_completed')
    search_fields = ('student__identifier', 'student__full_name')
