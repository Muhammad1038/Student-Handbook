from django.db import models

class Department(models.Model):
    code = models.CharField(max_length=10, unique=True) # SEN, CSC, CYB, ICT
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True, default='')

    def __str__(self):
        return f"{self.name} ({self.code})"


class Course(models.Model):
    class SemesterChoice(models.TextChoices):
        HARMATTAN = 'Harmattan', 'Harmattan Semester (First)'
        RAIN = 'Rain', 'Rain Semester (Second)'

    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='courses')
    code = models.CharField(max_length=20, db_index=True) # e.g. SEN 201, CYB 104
    title = models.CharField(max_length=200)
    level = models.CharField(max_length=10, db_index=True) # 100L, 200L, 300L, 400L
    semester = models.CharField(max_length=20, choices=SemesterChoice.choices, default=SemesterChoice.HARMATTAN)
    credit_units = models.PositiveSmallIntegerField(default=2)
    synopsis = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['code']

    def __str__(self):
        return f"{self.code}: {self.title} ({self.level})"


class PastQuestion(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='past_questions')
    session = models.CharField(max_length=20, default='2024/2025') # e.g. 2024/2025
    semester = models.CharField(max_length=20, default='Harmattan')
    exam_type = models.CharField(max_length=50, blank=True, default='Final Examination')
    file = models.FileField(upload_to='past_questions/')
    download_count = models.PositiveIntegerField(default=0)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.course.code} ({self.session}) - {self.exam_type}"


class CurriculumDocument(models.Model):
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='curricula')
    title = models.CharField(max_length=200)
    file = models.FileField(upload_to='curricula/')
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.department.code} - {self.title}"
