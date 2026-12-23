import re
from rest_framework import serializers
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import RefreshToken
from .models import StudentProfile
from handbook.models import Module, StudentProgress

User = get_user_model()

DEPT_CODE_TO_NAME = {
    'SEN': 'Software Engineering',
    'CSC': 'Computer Science',
    'CYB': 'Cybersecurity',
    'ICT': 'Information and Communication Technology',
}
DEPT_NAME_TO_CODE = {v: k for k, v in DEPT_CODE_TO_NAME.items()}

MATRIC_REGEX = re.compile(r'^UG\d{2}(SEN|CSC|CYB|ICT)\d{4}$')
TEMP_ID_REGEX = re.compile(r'^\d{12}[A-Z]{2}$')


def validate_matric_and_department(matric_value, department_name):
    val = matric_value.strip().upper()
    match = MATRIC_REGEX.match(val)
    if not match:
        raise serializers.ValidationError(
            "Invalid Matriculation Number format. Expected e.g. UG22SEN1031, UG22CSC1031, UG22CYB1031, or UG22ICT1031."
        )
    code = match.group(1)
    expected_dept = DEPT_CODE_TO_NAME[code]
    if department_name and department_name != 'Pending Matriculation' and expected_dept != department_name:
        expected_code = DEPT_NAME_TO_CODE.get(department_name, code)
        raise serializers.ValidationError(
            f"Registration number {val} belongs to {expected_dept} ({code}), not {department_name} ({expected_code}). "
            f"Please align your department with your registration number."
        )
    return val

class StudentProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentProfile
        fields = [
            'id', 'id_type', 'identifier', 'full_name',
            'department', 'level', 'student_category',
            'total_xp', 'current_streak', 'created_at'
        ]


class RegisterSerializer(serializers.ModelSerializer):
    id_type = serializers.ChoiceField(choices=StudentProfile.IdType.choices, default=StudentProfile.IdType.TEMP_ID)
    identifier = serializers.CharField(max_length=60)
    full_name = serializers.CharField(max_length=200)
    department = serializers.CharField(max_length=100, required=False, allow_blank=True, default='')
    level = serializers.CharField(max_length=20, required=False, allow_blank=True, default='100L')
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ['identifier', 'id_type', 'full_name', 'department', 'level', 'password']

    def validate_identifier(self, value):
        val = value.strip().upper()
        if StudentProfile.objects.filter(identifier__iexact=val).exists():
            raise serializers.ValidationError("An account with this identifier already exists. Please log in.")
        return val

    def validate(self, attrs):
        id_type = attrs.get('id_type')
        identifier = attrs.get('identifier', '').strip().upper()
        department = attrs.get('department', '').strip()

        if id_type == StudentProfile.IdType.TEMP_ID:
            if not TEMP_ID_REGEX.match(identifier):
                raise serializers.ValidationError({
                    'identifier': "Invalid JAMB Registration Number format. Expected 12 digits followed by 2 letters (e.g., 202652587398JA)."
                })
            # Fresh students do not select department yet; auto-assigned upon matriculation
            attrs['department'] = department or 'Pending Matriculation'
            attrs['level'] = attrs.get('level') or '100L'
        elif id_type == StudentProfile.IdType.MATRIC:
            if not department:
                raise serializers.ValidationError({'department': "Department is required for matriculated students."})
            if not attrs.get('level'):
                raise serializers.ValidationError({'level': "Academic level is required for matriculated students."})
            try:
                identifier = validate_matric_and_department(identifier, department)
            except serializers.ValidationError as exc:
                raise serializers.ValidationError({'identifier': exc.detail})

        attrs['identifier'] = identifier
        return attrs

    def create(self, validated_data):
        identifier = validated_data['identifier']
        password = validated_data['password']
        id_type = validated_data['id_type']
        full_name = validated_data['full_name']
        department = validated_data['department']
        level = validated_data['level']

        # Determine category
        if id_type == StudentProfile.IdType.TEMP_ID or level == '100L':
            category = StudentProfile.StudentCategory.FRESH
        elif 'Spill' in level:
            category = StudentProfile.StudentCategory.SPILLOVER
        else:
            category = StudentProfile.StudentCategory.ACTIVE

        # Create auth user using identifier as username
        user = User.objects.create_user(
            username=identifier,
            password=password,
            first_name=full_name.split()[0] if full_name else '',
            role=User.Role.STUDENT
        )

        profile = StudentProfile.objects.create(
            user=user,
            id_type=id_type,
            identifier=identifier,
            full_name=full_name,
            department=department,
            level=level,
            student_category=category,
            total_xp=0,
            current_streak=1
        )

        # Unlock Module 1 for this new student automatically
        first_mod = Module.objects.filter(is_published=True).order_by('order').first()
        if first_mod:
            StudentProgress.objects.create(
                student=profile,
                module=first_mod,
                is_unlocked=True,
                is_completed=False
            )

        return user


class UpgradeMatricSerializer(serializers.Serializer):
    matric_number = serializers.CharField(max_length=60)

    def validate_matric_number(self, value):
        val = value.strip().upper()
        if not val:
            raise serializers.ValidationError("Matriculation number cannot be blank.")

        student = self.context.get('student')
        department_name = student.department if student else None
        val = validate_matric_and_department(val, department_name)

        # Check if already taken by someone else
        if StudentProfile.objects.filter(identifier__iexact=val).exists():
            raise serializers.ValidationError("This matriculation number is already linked to an existing account.")

        return val
