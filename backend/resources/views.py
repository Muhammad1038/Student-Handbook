import os
import re
import mimetypes
import docx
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
from .reader import build_document_reader_payload, get_mime_type
from gamification.models import PointTransaction
from accounts.models import StudentProfile
from accounts.serializers import DEPT_NAME_TO_CODE


class IsMatriculatedStudent(permissions.BasePermission):
    """
    Restricts Resource Vault (Past Questions, Course Descriptions, and Curriculum)
    to verified matriculated students (id_type == 'MATRIC') or staff.
    """
    message = (
        "Resource Vault (Past Questions, Course Descriptions, and Department Curriculum) "
        "is restricted to matriculated students. Please link your official Northwest University "
        "Matriculation Number first."
    )

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_staff:
            return True
        student = getattr(request.user, 'student_profile', None)
        return bool(student and student.id_type == StudentProfile.IdType.MATRIC)


def extract_document_preview(file_path, max_blocks=160):
    """
    Extracts readable preview blocks from .docx / .doc / .pdf files for in-app viewing.
    """
    ext = os.path.splitext(file_path)[1].lower()
    if ext == '.docx':
        blocks = []
        try:
            d = docx.Document(file_path)
            for p in d.paragraphs:
                txt = p.text.strip()
                if not txt:
                    continue
                is_heading = 'heading' in (p.style.name or '').lower() or (len(txt) <= 80 and txt.isupper())
                blocks.append({'type': 'heading' if is_heading else 'paragraph', 'text': txt})
                if len(blocks) >= max_blocks:
                    break
            if len(blocks) < max_blocks:
                for t in d.tables:
                    for row in t.rows:
                        row_txt = ' | '.join(c.text.strip().replace('\n', ' ') for c in row.cells if c.text.strip())
                        if row_txt:
                            blocks.append({'type': 'table_row', 'text': row_txt})
                            if len(blocks) >= max_blocks:
                                break
                    if len(blocks) >= max_blocks:
                        break
        except Exception:
            return {'file_type': 'docx', 'blocks': [], 'truncated': False}
        return {'file_type': 'docx', 'blocks': blocks, 'truncated': len(blocks) >= max_blocks}

    if ext == '.pdf':
        return {
            'file_type': 'pdf',
            'blocks': [
                {
                    'type': 'paragraph',
                    'text': 'This past question is stored as a formatted PDF document. Tap Download below to save and view the full PDF on your device.'
                }
            ],
            'truncated': False,
        }

    if ext == '.doc':
        # Extract printable ASCII/UTF-8 text runs from legacy binary .doc files
        blocks = []
        try:
            raw = open(file_path, 'rb').read()
            runs = re.findall(rb'[A-Za-z0-9][A-Za-z0-9 ,.;:()/\-\?\'"\n]{15,}', raw)
            seen = set()
            for r in runs:
                txt = r.decode('latin-1', errors='ignore').strip()
                txt = re.sub(r'\s+', ' ', txt)
                if len(txt) < 18 or txt in seen:
                    continue
                if any(noise in txt for noise in ('Microsoft', 'Normal.dot', 'Times New Roman', 'Calibri', 'Word.Document', 'Root Entry')):
                    continue
                seen.add(txt)
                blocks.append({'type': 'paragraph', 'text': txt})
                if len(blocks) >= 80:
                    break
        except Exception:
            pass
        return {'file_type': 'doc', 'blocks': blocks, 'truncated': len(blocks) >= 80}

    return {'file_type': ext.lstrip('.') or 'file', 'blocks': [], 'truncated': False}

class DepartmentListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated, IsMatriculatedStudent]
    serializer_class = DepartmentSerializer
    queryset = Department.objects.all().order_by('code')


class CourseListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated, IsMatriculatedStudent]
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
    permission_classes = [permissions.IsAuthenticated, IsMatriculatedStudent]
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
    permission_classes = [permissions.IsAuthenticated, IsMatriculatedStudent]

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


class PastQuestionPreviewView(APIView):
    """Returns in-app readable preview content for a Past Question document."""
    permission_classes = [permissions.IsAuthenticated, IsMatriculatedStudent]

    def get(self, request, pk):
        try:
            pq = PastQuestion.objects.select_related('course', 'course__department').get(pk=pk)
        except PastQuestion.DoesNotExist:
            raise Http404("Past question not found.")

        file_exists = bool(pq.file and os.path.exists(pq.file.path))
        file_url = request.build_absolute_uri(pq.file.url) if pq.file else None
        dark_mode = request.query_params.get('theme') == 'dark'
        title = pq.course.title if pq.course.title.upper().startswith(pq.course.code.upper()) else f"{pq.course.code} — {pq.course.title}"
        subtitle = f"{pq.course.department.code} • {pq.course.level} • {pq.session} • {pq.semester}"

        preview = extract_document_preview(pq.file.path) if file_exists else {'file_type': 'unknown', 'blocks': [], 'truncated': False}
        reader = (
            build_document_reader_payload(pq.file.path, title=title, subtitle=subtitle, file_url=file_url, dark=dark_mode)
            if file_exists
            else {'file_type': 'unknown', 'mime_type': 'application/octet-stream', 'html': ''}
        )

        return Response({
            'id': pq.id,
            'course_code': pq.course.code,
            'course_title': pq.course.title,
            'department_code': pq.course.department.code,
            'department_name': pq.course.department.name,
            'level': pq.course.level,
            'session': pq.session,
            'semester': pq.semester,
            'exam_type': pq.exam_type,
            'download_count': pq.download_count,
            'filename': os.path.basename(pq.file.name) if pq.file else None,
            'file_url': file_url,
            'file_type': reader['file_type'],
            'mime_type': reader['mime_type'],
            'html': reader['html'],
            'blocks': preview['blocks'],
            'truncated': preview['truncated'],
        }, status=status.HTTP_200_OK)


class CurriculumDocumentListView(generics.ListAPIView):
    """
    Returns curriculum documents strictly scoped to the logged-in student's own department.
    Staff/Admins may view all departments or filter via ?dept=.
    """
    permission_classes = [permissions.IsAuthenticated, IsMatriculatedStudent]
    serializer_class = CurriculumDocumentSerializer

    def get_queryset(self):
        queryset = CurriculumDocument.objects.select_related('department').all().order_by('department__code')
        student = getattr(self.request.user, 'student_profile', None)

        if student:
            dept_code = DEPT_NAME_TO_CODE.get(student.department)
            if dept_code:
                return queryset.filter(department__code__iexact=dept_code)
            return queryset.filter(department__name__iexact=student.department)

        dept = self.request.query_params.get('dept')
        if dept:
            queryset = queryset.filter(department__code__iexact=dept)
        return queryset


class CurriculumPreviewView(APIView):
    """Returns in-app readable preview content for the student's own department curriculum."""
    permission_classes = [permissions.IsAuthenticated, IsMatriculatedStudent]

    def get(self, request, pk):
        try:
            curr = CurriculumDocument.objects.select_related('department').get(pk=pk)
        except CurriculumDocument.DoesNotExist:
            raise Http404("Curriculum document not found.")

        student = getattr(request.user, 'student_profile', None)
        if student and not request.user.is_staff:
            expected_code = DEPT_NAME_TO_CODE.get(student.department)
            if expected_code and curr.department.code.upper() != expected_code:
                return Response({
                    'error': 'Department Access Restricted',
                    'detail': f'Curriculum view is restricted to your registered department ({student.department}).'
                }, status=status.HTTP_403_FORBIDDEN)

        file_exists = bool(curr.file and os.path.exists(curr.file.path))
        file_url = request.build_absolute_uri(curr.file.url) if curr.file else None
        dark_mode = request.query_params.get('theme') == 'dark'
        subtitle = f"{curr.department.name} ({curr.department.code})"

        preview = extract_document_preview(curr.file.path, max_blocks=220) if file_exists else {'file_type': 'unknown', 'blocks': [], 'truncated': False}
        reader = (
            build_document_reader_payload(curr.file.path, title=curr.title, subtitle=subtitle, file_url=file_url, dark=dark_mode)
            if file_exists
            else {'file_type': 'unknown', 'mime_type': 'application/octet-stream', 'html': ''}
        )

        return Response({
            'id': curr.id,
            'title': curr.title,
            'department_code': curr.department.code,
            'department_name': curr.department.name,
            'filename': os.path.basename(curr.file.name) if curr.file else None,
            'file_url': file_url,
            'file_type': reader['file_type'],
            'mime_type': reader['mime_type'],
            'html': reader['html'],
            'blocks': preview['blocks'],
            'truncated': preview['truncated'],
        }, status=status.HTTP_200_OK)


class CurriculumDownloadView(APIView):
    """Streams the student's own department curriculum file with attachment headers."""
    permission_classes = [permissions.IsAuthenticated, IsMatriculatedStudent]

    def get(self, request, pk):
        try:
            curr = CurriculumDocument.objects.select_related('department').get(pk=pk)
        except CurriculumDocument.DoesNotExist:
            raise Http404("Curriculum document not found.")

        student = getattr(request.user, 'student_profile', None)
        if student and not request.user.is_staff:
            expected_code = DEPT_NAME_TO_CODE.get(student.department)
            if expected_code and curr.department.code.upper() != expected_code:
                return Response({
                    'error': 'Department Access Restricted',
                    'detail': f'Curriculum download is restricted to your registered department ({student.department}).'
                }, status=status.HTTP_403_FORBIDDEN)

        if not curr.file or not os.path.exists(curr.file.path):
            raise Http404("Curriculum file missing.")

        content_type = PastQuestionDownloadView().get_content_type(curr.file.path)
        response = FileResponse(open(curr.file.path, 'rb'), content_type=content_type)
        response['Content-Disposition'] = f'attachment; filename="{os.path.basename(curr.file.name)}"'
        return response
