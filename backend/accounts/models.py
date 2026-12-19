from django.db import models
from django.contrib.auth.models import AbstractUser

class User(AbstractUser):
    class Role(models.TextChoices):
        STUDENT = 'STUDENT', 'Student'
        STUDENT_AFFAIRS = 'STUDENT_AFFAIRS', 'Student Affairs Staff'
        ADMIN = 'ADMIN', 'Superadmin'

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.STUDENT)

    def is_student(self):
        return self.role == self.Role.STUDENT

    def is_student_affairs(self):
        return self.role in [self.Role.STUDENT_AFFAIRS, self.Role.ADMIN] or self.is_staff


class StudentProfile(models.Model):
    class IdType(models.TextChoices):
        MATRIC = 'MATRIC', 'Matriculation Number'
        TEMP_ID = 'TEMP_ID', 'Temporary Admission / JAMB ID'

    class StudentCategory(models.TextChoices):
        FRESH = 'FRESH', 'Fresh Student'
        ACTIVE = 'ACTIVE', 'Active Student'
        SPILLOVER = 'SPILLOVER', 'Spill-Over Student'

    class DepartmentChoice(models.TextChoices):
        SE = 'Software Engineering', 'Software Engineering'
        CS = 'Computer Science', 'Computer Science'
        CYB = 'Cybersecurity', 'Cybersecurity'
        ICT = 'Information and Communication Technology', 'Information and Communication Technology'

    class LevelChoice(models.TextChoices):
        L100 = '100L', '100 Level'
        L200 = '200L', '200 Level'
        L300 = '300L', '300 Level'
        L400 = '400L', '400 Level'
        SPILL = 'Spill-Over', 'Spill-Over'

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='student_profile')
    id_type = models.CharField(max_length=20, choices=IdType.choices, default=IdType.TEMP_ID)
    identifier = models.CharField(max_length=60, unique=True, db_index=True)
    full_name = models.CharField(max_length=200)
    department = models.CharField(max_length=100, choices=DepartmentChoice.choices, default=DepartmentChoice.SE)
    level = models.CharField(max_length=20, choices=LevelChoice.choices, default=LevelChoice.L100)
    student_category = models.CharField(max_length=20, choices=StudentCategory.choices, default=StudentCategory.FRESH)

    # Gamification counters
    total_xp = models.PositiveIntegerField(default=0)
    current_streak = models.PositiveIntegerField(default=1)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.full_name} ({self.identifier}) - {self.department}"
