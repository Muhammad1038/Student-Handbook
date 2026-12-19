from rest_framework import generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import Badge, StudentBadge, PointTransaction
from .serializers import BadgeSerializer, PointTransactionSerializer, LeaderboardSerializer
from accounts.models import StudentProfile

class BadgeListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        student = getattr(request.user, 'student_profile', None)
        all_badges = Badge.objects.all().order_by('xp_value')

        earned_badge_ids = set()
        if student:
            earned_badge_ids = set(StudentBadge.objects.filter(student=student).values_list('badge_id', flat=True))

        data = []
        for b in all_badges:
            data.append({
                'id': b.id,
                'code': b.code,
                'name': b.name,
                'description': b.description,
                'icon_name': b.icon_name,
                'xp_value': b.xp_value,
                'is_earned': b.id in earned_badge_ids
            })

        return Response(data)


class PointTransactionListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = PointTransactionSerializer

    def get_queryset(self):
        student = getattr(self.request.user, 'student_profile', None)
        if not student:
            return PointTransaction.objects.none()
        return PointTransaction.objects.filter(student=student).order_by('-created_at')


class LeaderboardView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = LeaderboardSerializer

    def get_queryset(self):
        return StudentProfile.objects.all().order_by('-total_xp')[:20]
