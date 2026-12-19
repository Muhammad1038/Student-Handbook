from rest_framework import serializers
from .models import Department, Course, PastQuestion, CurriculumDocument

class DepartmentSerializer(serializers.ModelSerializer):
    courses_count = serializers.IntegerField(source='courses.count', read_only=True)
    past_questions_count = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = ['id', 'code', 'name', 'description', 'courses_count', 'past_questions_count']

    def get_past_questions_count(self, obj):
        return PastQuestion.objects.filter(course__department=obj).count()


class CourseSerializer(serializers.ModelSerializer):
    department_code = serializers.CharField(source='department.code', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    past_questions_count = serializers.IntegerField(source='past_questions.count', read_only=True)

    class Meta:
        model = Course
        fields = [
            'id', 'code', 'title', 'department_code', 'department_name',
            'level', 'semester', 'credit_units', 'synopsis', 'past_questions_count'
        ]


class PastQuestionSerializer(serializers.ModelSerializer):
    course_code = serializers.CharField(source='course.code', read_only=True)
    course_title = serializers.CharField(source='course.title', read_only=True)
    department_code = serializers.CharField(source='course.department.code', read_only=True)
    level = serializers.CharField(source='course.level', read_only=True)
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = PastQuestion
        fields = [
            'id', 'course_code', 'course_title', 'department_code', 'level',
            'session', 'semester', 'exam_type', 'file_url', 'download_count', 'uploaded_at'
        ]

    def get_file_url(self, obj):
        request = self.context.get('request')
        if obj.file:
            return request.build_absolute_uri(obj.file.url) if request else obj.file.url
        return None


class CurriculumDocumentSerializer(serializers.ModelSerializer):
    department_code = serializers.CharField(source='department.code', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = CurriculumDocument
        fields = ['id', 'department_code', 'department_name', 'title', 'file_url', 'uploaded_at']

    def get_file_url(self, obj):
        request = self.context.get('request')
        if obj.file:
            return request.build_absolute_uri(obj.file.url) if request else obj.file.url
        return None

