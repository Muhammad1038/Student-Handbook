from django.db import models
from accounts.models import StudentProfile

class Badge(models.Model):
    code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=100)
    description = models.TextField()
    icon_name = models.CharField(max_length=50, default='military_tech')
    xp_value = models.PositiveIntegerField(default=50)

    def __str__(self):
        return f"{self.name} (+{self.xp_value} XP)"


class StudentBadge(models.Model):
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name='badges')
    badge = models.ForeignKey(Badge, on_delete=models.CASCADE)
    awarded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('student', 'badge')
        ordering = ['-awarded_at']

    def __str__(self):
        return f"{self.student.identifier} earned {self.badge.name}"


class PointTransaction(models.Model):
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name='point_transactions')
    points = models.IntegerField()
    reason = models.CharField(max_length=200)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        sign = "+" if self.points > 0 else ""
        return f"{self.student.identifier}: {sign}{self.points} XP ({self.reason})"
