from django.utils import timezone
from decimal import Decimal
from rest_framework import generics, status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import Module, Section, Quiz, Question, Option, QuizAttempt, StudentProgress
from .serializers import (
    ModuleListSerializer, ModuleDetailSerializer,
    QuizDetailSerializer, QuizSubmissionSerializer, QuizAttemptSerializer
)
from accounts.models import StudentProfile
from gamification.models import Badge, StudentBadge, PointTransaction

class ModuleListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ModuleListSerializer

    def get_queryset(self):
        return Module.objects.filter(is_published=True).order_by('order')


class ModuleDetailView(generics.RetrieveAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ModuleDetailSerializer
    queryset = Module.objects.filter(is_published=True)
    lookup_field = 'id'

    def retrieve(self, request, *args, **kwargs):
        module = self.get_object()
        student = getattr(request.user, 'student_profile', None)

        if not student:
            return Response({'error': 'Student profile required.'}, status=status.HTTP_403_FORBIDDEN)

        # STRICT GATING: Temporary ID cannot progress past Module 2!
        if module.order > 2 and student.id_type == StudentProfile.IdType.TEMP_ID:
            return Response({
                'error': 'Official Matriculation Number Required',
                'code': 'MATRIC_UPGRADE_REQUIRED',
                'detail': 'You have completed the orientation introductory modules on your Temporary ID. To unlock Module 3 (Examination Regulations) and continue your Handbook Quest, please update your profile with your official Northwest University Matriculation Number.'
            }, status=status.HTTP_403_FORBIDDEN)

        # Module 1 is always unlocked; other modules require is_unlocked=True in StudentProgress
        if module.order > 1:
            progress = StudentProgress.objects.filter(student=student, module=module).first()
            if not progress or not progress.is_unlocked:
                return Response({
                    'error': f'Module {module.order} is currently locked.',
                    'detail': f'You must pass Module {module.order - 1} quiz with at least 70% to unlock this module.'
                }, status=status.HTTP_403_FORBIDDEN)

        serializer = self.get_serializer(module)
        return Response(serializer.data)


class QuizDetailView(generics.RetrieveAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = QuizDetailSerializer
    lookup_field = 'module_id'

    def get_object(self):
        module_id = self.kwargs.get('module_id')
        try:
            module = Module.objects.get(id=module_id, is_published=True)
        except Module.DoesNotExist:
            return None

        student = getattr(self.request.user, 'student_profile', None)
        if not student:
            return None

        # Check Temporary ID block on Module 3+
        if module.order > 2 and student.id_type == StudentProfile.IdType.TEMP_ID:
            return None

        # Verify module is unlocked
        if module.order > 1:
            progress = StudentProgress.objects.filter(student=student, module=module).first()
            if not progress or not progress.is_unlocked:
                return None

        return getattr(module, 'quiz', None)

    def retrieve(self, request, *args, **kwargs):
        quiz = self.get_object()
        if not quiz:
            student = getattr(request.user, 'student_profile', None)
            module_id = self.kwargs.get('module_id')
            mod = Module.objects.filter(id=module_id).first()
            if mod and mod.order > 2 and student and student.id_type == StudentProfile.IdType.TEMP_ID:
                return Response({
                    'error': 'Official Matriculation Number Required',
                    'code': 'MATRIC_UPGRADE_REQUIRED',
                    'detail': 'Module 3 quiz is locked until you link your official Northwest University Matriculation Number.'
                }, status=status.HTTP_403_FORBIDDEN)

            return Response({
                'error': 'Quiz not found or module is currently locked.'
            }, status=status.HTTP_403_FORBIDDEN)

        serializer = self.get_serializer(quiz)
        return Response(serializer.data)


class QuizAnswerCheckView(APIView):
    """
    Immediate per-question validation endpoint for MOOC-style quiz feedback.
    Evaluates a single selected option without leaking answer keys on quiz fetch.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, module_id):
        student = getattr(request.user, 'student_profile', None)
        if not student:
            return Response({'error': 'Student profile required.'}, status=status.HTTP_403_FORBIDDEN)

        try:
            module = Module.objects.get(id=module_id, is_published=True)
            quiz = module.quiz
        except (Module.DoesNotExist, Quiz.DoesNotExist):
            return Response({'error': 'Module or quiz not found.'}, status=status.HTTP_404_NOT_FOUND)

        if module.order > 2 and student.id_type == StudentProfile.IdType.TEMP_ID:
            return Response({
                'error': 'Official Matriculation Number Required',
                'code': 'MATRIC_UPGRADE_REQUIRED',
                'detail': 'Module 3+ quiz is locked until you link your official Matriculation Number.'
            }, status=status.HTTP_403_FORBIDDEN)

        if module.order > 1:
            prog = StudentProgress.objects.filter(student=student, module=module).first()
            if not prog or not prog.is_unlocked:
                return Response({'error': 'Cannot check answers for a locked module.'}, status=status.HTTP_403_FORBIDDEN)

        question_id = request.data.get('question_id')
        selected_option_id = request.data.get('selected_option_id')

        if not question_id or not selected_option_id:
            return Response({'error': 'question_id and selected_option_id are required.'}, status=status.HTTP_400_BAD_REQUEST)

        question = Question.objects.filter(id=question_id, quiz=quiz).prefetch_related('options').first()
        if not question:
            return Response({'error': 'Question not found in this quiz.'}, status=status.HTTP_404_NOT_FOUND)

        selected_opt = question.options.filter(id=selected_option_id).first()
        if not selected_opt:
            return Response({'error': 'Selected option does not belong to this question.'}, status=status.HTTP_400_BAD_REQUEST)

        correct_opt = question.options.filter(is_correct=True).first()
        is_correct = bool(correct_opt and correct_opt.id == selected_opt.id)

        reason = question.explanation.strip() if question.explanation else (
            f"The correct answer is {correct_opt.label}: {correct_opt.text}." if correct_opt else ""
        )

        return Response({
            'question_id': question.id,
            'selected_option_id': selected_opt.id,
            'is_correct': is_correct,
            'correct_option_id': correct_opt.id if correct_opt else None,
            'correct_label': correct_opt.label if correct_opt else None,
            'correct_text': correct_opt.text if correct_opt else None,
            'explanation': reason,
        }, status=status.HTTP_200_OK)


class QuizSubmitView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, module_id):
        student = getattr(request.user, 'student_profile', None)
        if not student:
            return Response({'error': 'Student profile required.'}, status=status.HTTP_403_FORBIDDEN)

        try:
            module = Module.objects.get(id=module_id, is_published=True)
            quiz = module.quiz
        except (Module.DoesNotExist, Quiz.DoesNotExist):
            return Response({'error': 'Module or quiz not found.'}, status=status.HTTP_404_NOT_FOUND)

        # Block quiz submission for Module 3+ if still on Temporary ID
        if module.order > 2 and student.id_type == StudentProfile.IdType.TEMP_ID:
            return Response({
                'error': 'Official Matriculation Number Required',
                'code': 'MATRIC_UPGRADE_REQUIRED',
                'detail': 'You cannot take Module 3 quiz on a Temporary ID. Please link your official Northwest University Matriculation Number to proceed.'
            }, status=status.HTTP_403_FORBIDDEN)

        # Verify module is unlocked
        if module.order > 1:
            prog = StudentProgress.objects.filter(student=student, module=module).first()
            if not prog or not prog.is_unlocked:
                return Response({'error': 'Cannot submit quiz for locked module.'}, status=status.HTTP_403_FORBIDDEN)

        serializer = QuizSubmissionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        answers = serializer.validated_data['answers']

        # Grade the submission
        questions = quiz.questions.all().prefetch_related('options')
        total_questions = questions.count()

        if total_questions == 0:
            return Response({'error': 'Quiz contains no questions.'}, status=status.HTTP_400_BAD_REQUEST)

        correct_count = 0
        answer_map = {item['question_id']: item['selected_option_id'] for item in answers}

        for q in questions:
            selected_opt_id = answer_map.get(q.id)
            if selected_opt_id:
                correct_opt = q.options.filter(is_correct=True).first()
                if correct_opt and correct_opt.id == selected_opt_id:
                    correct_count += 1

        score_percent = round((Decimal(correct_count) / Decimal(total_questions)) * Decimal(100.0), 2)
        passed = (score_percent >= quiz.pass_percentage)

        # Log attempt
        attempt_count = QuizAttempt.objects.filter(student=student, quiz=quiz).count() + 1
        attempt = QuizAttempt.objects.create(
            student=student,
            quiz=quiz,
            score_percent=score_percent,
            passed=passed,
            attempt_number=attempt_count
        )

        # Update StudentProgress for current module
        progress, _ = StudentProgress.objects.get_or_create(student=student, module=module)
        if score_percent > progress.highest_score:
            progress.highest_score = score_percent

        xp_awarded = 0
        badges_earned = []
        next_module_unlocked = False
        requires_matric_upgrade = False
        feedback_message = ""

        if passed:
            progress.is_completed = True
            progress.completed_at = timezone.now()
            progress.save()

            # Award standard pass XP
            pass_xp = 25
            xp_awarded += pass_xp
            PointTransaction.objects.create(
                student=student,
                points=pass_xp,
                reason=f"Passed {module.title} Quiz ({score_percent}%)"
            )

            # Bonus XP for passing on first attempt!
            if attempt_count == 1:
                bonus_xp = 25
                xp_awarded += bonus_xp
                PointTransaction.objects.create(
                    student=student,
                    points=bonus_xp,
                    reason=f"First-attempt mastery bonus on {module.title}!"
                )

            # GATING DECISION: Does the student have a Matric Number to unlock Module 3?
            if module.order == 2 and student.id_type == StudentProfile.IdType.TEMP_ID:
                requires_matric_upgrade = True
                next_module_unlocked = False
                feedback_message = "Module 2 completed! Orientation Phase 1 is accomplished. To unlock Module 3 (Examination Regulations) and qualify for certification, please update your profile with your official Northwest University Matriculation Number."
            else:
                # Unlock Next Module in sequence
                next_mod = Module.objects.filter(order=module.order + 1, is_published=True).first()
                if next_mod:
                    next_prog, _ = StudentProgress.objects.get_or_create(student=student, module=next_mod)
                    next_prog.is_unlocked = True
                    next_prog.save()
                    next_module_unlocked = True
                feedback_message = "Mastery achieved! Next module unlocked."

            # Evaluate milestone badges
            # 1. Module 1 completion -> 'FIRST_STEP'
            if module.order == 1:
                b = Badge.objects.filter(code='FIRST_STEP').first()
                if b and not StudentBadge.objects.filter(student=student, badge=b).exists():
                    StudentBadge.objects.create(student=student, badge=b)
                    badges_earned.append(b.name)
                    xp_awarded += b.xp_value

            # 2. Module 3 (Exam rules) perfect score -> 'EXAM_ACE'
            if module.order == 3 and score_percent >= Decimal(100.0):
                b = Badge.objects.filter(code='EXAM_ACE').first()
                if b and not StudentBadge.objects.filter(student=student, badge=b).exists():
                    StudentBadge.objects.create(student=student, badge=b)
                    badges_earned.append(b.name)
                    xp_awarded += b.xp_value

            # 3. Check if all published modules are completed -> 'HANDBOOK_SCHOLAR'
            total_pub = Module.objects.filter(is_published=True).count()
            completed_count = StudentProgress.objects.filter(student=student, is_completed=True).count()
            if total_pub > 0 and completed_count == total_pub:
                b = Badge.objects.filter(code='HANDBOOK_SCHOLAR').first()
                if b and not StudentBadge.objects.filter(student=student, badge=b).exists():
                    StudentBadge.objects.create(student=student, badge=b)
                    badges_earned.append(b.name)
                    xp_awarded += b.xp_value

            # Update student total XP
            student.total_xp += xp_awarded
            student.save(update_fields=['total_xp'])

        else:
            progress.save()
            feedback_message = 'Score below 70% threshold. Please re-read the module regulations before retrying.'

        return Response({
            'score_percent': float(score_percent),
            'passed': passed,
            'pass_threshold': float(quiz.pass_percentage),
            'correct_count': correct_count,
            'total_questions': total_questions,
            'attempt_number': attempt_count,
            'next_module_unlocked': next_module_unlocked,
            'requires_matric_upgrade': requires_matric_upgrade,
            'xp_awarded': xp_awarded,
            'badges_earned': badges_earned,
            'message': feedback_message
        }, status=status.HTTP_200_OK)


class ProgressSummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        student = getattr(request.user, 'student_profile', None)
        if not student:
            return Response({'error': 'Student profile required.'}, status=status.HTTP_403_FORBIDDEN)

        total_modules = Module.objects.filter(is_published=True).count()
        completed_count = StudentProgress.objects.filter(student=student, is_completed=True).count()

        if total_modules > 0:
            overall_progress_percent = round((completed_count / total_modules) * 100.0, 1)
        else:
            overall_progress_percent = 0.0

        badges_count = StudentBadge.objects.filter(student=student).count()
        requires_matric_to_continue = (student.id_type == StudentProfile.IdType.TEMP_ID and completed_count >= 2)

        return Response({
            'total_modules': total_modules,
            'completed_modules': completed_count,
            'overall_progress_percent': overall_progress_percent,
            'is_fully_completed': (completed_count == total_modules and total_modules > 0),
            'eligible_for_certificate': (completed_count == total_modules and total_modules > 0 and student.id_type == StudentProfile.IdType.MATRIC),
            'id_type': student.id_type,
            'identifier': student.identifier,
            'requires_matric_to_continue': requires_matric_to_continue,
            'total_xp': student.total_xp,
            'current_streak': student.current_streak,
            'badges_count': badges_count
        })
