from rest_framework import serializers
from .models import Badge, StudentBadge, PointTransaction
from accounts.models import StudentProfile

class BadgeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Badge
        fields = ['id', 'code', 'name', 'description', 'icon_name', 'xp_value']


class StudentBadgeSerializer(serializers.ModelSerializer):
    badge = BadgeSerializer(read_only=True)

    class Meta:
        model = StudentBadge
        fields = ['id', 'badge', 'awarded_at']


class PointTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = PointTransaction
        fields = ['id', 'points', 'reason', 'created_at']


class LeaderboardSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentProfile
        fields = ['id', 'identifier', 'full_name', 'department', 'level', 'total_xp', 'current_streak']

