import os
import mimetypes
from django.db.models import Q, F
from django.http import FileResponse, Http404
from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import Department, Course, PastQuestion, CurriculumDocument
from .serializers import (
    DepartmentSerializer, CourseSerializer,
    PastQuestionSerializer, CurriculumDocumentSerializer
)
from gamification.models import PointTransaction

class DepartmentListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = DepartmentSerializer
    queryset = Department.objects.all().order_by('code')


class CourseListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = CourseSerializer

    def get_queryset(self):
        queryset = Course.objects.select_related('department').all().order_by('code')

        dept = self.request.query_params.get('dept')
        if dept:
            queryset = queryset.filter(department__code__iexact=dept)

        level = self.request.query_params.get('level')
        if level:
            queryset = queryset.filter(level__iexact=level)

        semester = self.request.query_params.get('semester')
        if semester:
            queryset = queryset.filter(semester__iexact=semester)

        q = self.request.query_params.get('q')
        if q:
            queryset = queryset.filter(
                Q(code__icontains=q) |
                Q(title__icontains=q) |
                Q(synopsis__icontains=q)
            )

        return queryset


class PastQuestionListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = PastQuestionSerializer

    def get_queryset(self):
        queryset = PastQuestion.objects.select_related('course', 'course__department').all().order_by('-session', 'course__code')

        dept = self.request.query_params.get('dept')
        if dept:
            queryset = queryset.filter(course__department__code__iexact=dept)

        level = self.request.query_params.get('level')
        if level:
            queryset = queryset.filter(course__level__iexact=level)

        course_code = self.request.query_params.get('course')
        if course_code:
            queryset = queryset.filter(course__code__icontains=course_code)

        session = self.request.query_params.get('session')
        if session:
            queryset = queryset.filter(session__icontains=session)

        q = self.request.query_params.get('q')
        if q:
            queryset = queryset.filter(
                Q(course__code__icontains=q) |
                Q(course__title__icontains=q) |
                Q(exam_type__icontains=q)
            )

        return queryset


class PastQuestionDownloadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    EXTENSION_MIME_TYPES = {
        '.pdf': 'application/pdf',
        '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        '.doc': 'application/msword',
    }

    def get_content_type(self, file_path):
        ext = os.path.splitext(file_path)[1].lower()
        if ext in self.EXTENSION_MIME_TYPES:
            return self.EXTENSION_MIME_TYPES[ext]
        guessed, _ = mimetypes.guess_type(file_path)
        return guessed or 'application/octet-stream'

    def get(self, request, pk):
        try:
            pq = PastQuestion.objects.select_related('course').get(pk=pk)
        except PastQuestion.DoesNotExist:
            raise Http404("Past question not found.")

        # Increment download counter atomically
        PastQuestion.objects.filter(pk=pk).update(download_count=F('download_count') + 1)
        pq.refresh_from_db(fields=['download_count'])

        # Award gamified XP for academic study (+15 Vault XP)
        student = getattr(request.user, 'student_profile', None)
        if student:
            PointTransaction.objects.create(
                student=student,
                points=15,
                reason=f"Vault Study XP: Downloaded {pq.course.code} exam paper"
            )
            student.total_xp += 15
            student.save(update_fields=['total_xp'])

        file_exists = bool(pq.file and os.path.exists(pq.file.path))
        file_url = request.build_absolute_uri(pq.file.url) if pq.file else None

        if request.query_params.get('mode') == 'meta' or not file_exists:
            return Response({
                'message': f'Download registered for {pq.course.code} ({pq.session})',
                'download_count': pq.download_count,
                'xp_awarded': 15,
                'file_available': file_exists,
                'file_url': file_url,
                'filename': os.path.basename(pq.file.name) if pq.file else None,
                'content_type': self.get_content_type(pq.file.path) if file_exists else None,
            }, status=status.HTTP_200_OK)

        content_type = self.get_content_type(pq.file.path)
        response = FileResponse(open(pq.file.path, 'rb'), content_type=content_type)
        response['Content-Disposition'] = f'attachment; filename="{os.path.basename(pq.file.name)}"'
        return response


class CurriculumDocumentListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = CurriculumDocumentSerializer

    def get_queryset(self):
        queryset = CurriculumDocument.objects.select_related('department').all().order_by('department__code')
        dept = self.request.query_params.get('dept')
        if dept:
            queryset = queryset.filter(department__code__iexact=dept)
        return queryset
