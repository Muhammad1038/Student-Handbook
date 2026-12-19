from rest_framework import serializers
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import RefreshToken
from .models import StudentProfile
from handbook.models import Module, StudentProgress

User = get_user_model()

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
    department = serializers.CharField(max_length=100)
    level = serializers.CharField(max_length=20)
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ['identifier', 'id_type', 'full_name', 'department', 'level', 'password']

    def validate_identifier(self, value):
        val = value.strip()
        if StudentProfile.objects.filter(identifier__iexact=val).exists():
            raise serializers.ValidationError("An account with this identifier already exists. Please log in.")
        return val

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
        
        # Check if already taken by someone else
        if StudentProfile.objects.filter(identifier__iexact=val).exists():
            raise serializers.ValidationError("This matriculation number is already linked to an existing account.")
        
        return val
