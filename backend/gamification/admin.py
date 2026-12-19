from django.contrib import admin
from .models import Badge, StudentBadge, PointTransaction

@admin.register(Badge)
class BadgeAdmin(admin.ModelAdmin):
    list_display = ('code', 'name', 'xp_value', 'icon_name')

@admin.register(StudentBadge)
class StudentBadgeAdmin(admin.ModelAdmin):
    list_display = ('student', 'badge', 'awarded_at')
    search_fields = ('student__identifier', 'badge__name')

@admin.register(PointTransaction)
class PointTransactionAdmin(admin.ModelAdmin):
    list_display = ('student', 'points', 'reason', 'created_at')
    search_fields = ('student__identifier', 'reason')
