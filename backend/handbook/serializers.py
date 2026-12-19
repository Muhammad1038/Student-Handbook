from rest_framework import serializers
from .models import Module, Section, Quiz, Question, Option, QuizAttempt, StudentProgress
from accounts.models import StudentProfile
from gamification.models import Badge

class SectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Section
        fields = ['id', 'order', 'title', 'content']


class OptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Option
        # SECURITY: Do NOT expose 'is_correct' to students taking the quiz!
        fields = ['id', 'label', 'text']


class QuestionSerializer(serializers.ModelSerializer):
    options = OptionSerializer(many=True, read_only=True)

    class Meta:
        model = Question
        fields = ['id', 'order', 'text', 'options']


class QuizDetailSerializer(serializers.ModelSerializer):
    questions = QuestionSerializer(many=True, read_only=True)

    class Meta:
        model = Quiz
        fields = ['id', 'title', 'pass_percentage', 'time_limit_seconds', 'questions']


class ModuleListSerializer(serializers.ModelSerializer):
    is_unlocked = serializers.SerializerMethodField()
    is_completed = serializers.SerializerMethodField()
    highest_score = serializers.SerializerMethodField()
    requires_matric_upgrade = serializers.SerializerMethodField()

    class Meta:
        model = Module
        fields = [
            'id', 'order', 'title', 'description',
            'estimated_minutes', 'is_unlocked',
            'is_completed', 'highest_score', 'requires_matric_upgrade'
        ]

    def _get_student(self):
        request = self.context.get('request')
        if not request or not hasattr(request.user, 'student_profile'):
            return None
        return request.user.student_profile

    def _get_student_progress(self, obj):
        student = self._get_student()
        if not student:
            return None
        return StudentProgress.objects.filter(student=student, module=obj).first()

    def get_requires_matric_upgrade(self, obj):
        student = self._get_student()
        if not student:
            return False
        # If student is still on Temporary ID and this is Module 3 or higher
        return (student.id_type == StudentProfile.IdType.TEMP_ID and obj.order > 2)

    def get_is_unlocked(self, obj):
        student = self._get_student()
        # If on Temp ID, Module 3+ is strictly locked until matric upgrade
        if student and student.id_type == StudentProfile.IdType.TEMP_ID and obj.order > 2:
            return False

        # Module 1 is always unlocked for any valid student
        if obj.order == 1:
            return True

        progress = self._get_student_progress(obj)
        return progress.is_unlocked if progress else False

    def get_is_completed(self, obj):
        progress = self._get_student_progress(obj)
        return progress.is_completed if progress else False

    def get_highest_score(self, obj):
        progress = self._get_student_progress(obj)
        return float(progress.highest_score) if progress else 0.0


class ModuleDetailSerializer(serializers.ModelSerializer):
    sections = SectionSerializer(many=True, read_only=True)
    has_quiz = serializers.SerializerMethodField()
    quiz_id = serializers.SerializerMethodField()

    class Meta:
        model = Module
        fields = [
            'id', 'order', 'title', 'description',
            'estimated_minutes', 'sections', 'has_quiz', 'quiz_id'
        ]

    def get_has_quiz(self, obj):
        return hasattr(obj, 'quiz')

    def get_quiz_id(self, obj):
        return obj.quiz.id if hasattr(obj, 'quiz') else None


class AnswerSubmissionItem(serializers.Serializer):
    question_id = serializers.IntegerField()
    selected_option_id = serializers.IntegerField()


class QuizSubmissionSerializer(serializers.Serializer):
    answers = AnswerSubmissionItem(many=True)


class QuizAttemptSerializer(serializers.ModelSerializer):
    quiz_title = serializers.CharField(source='quiz.title', read_only=True)

    class Meta:
        model = QuizAttempt
        fields = ['id', 'quiz_title', 'score_percent', 'passed', 'attempt_number', 'attempted_at']
