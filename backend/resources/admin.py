from django.contrib import admin
from .models import Department, Course, PastQuestion, CurriculumDocument

@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ('code', 'name')
    search_fields = ('code', 'name')

@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ('code', 'title', 'department', 'level', 'semester', 'credit_units')
    list_filter = ('department', 'level', 'semester')
    search_fields = ('code', 'title')

@admin.register(PastQuestion)
class PastQuestionAdmin(admin.ModelAdmin):
    list_display = ('course', 'session', 'semester', 'exam_type', 'download_count', 'uploaded_at')
    list_filter = ('course__department', 'session', 'semester')
    search_fields = ('course__code', 'course__title', 'session')

@admin.register(CurriculumDocument)
class CurriculumDocumentAdmin(admin.ModelAdmin):
    list_display = ('department', 'title', 'uploaded_at')
    list_filter = ('department',)
