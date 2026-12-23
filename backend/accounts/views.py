from rest_framework import generics, status, permissions, serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from .serializers import (
    RegisterSerializer, StudentProfileSerializer, UpgradeMatricSerializer,
    DEPT_CODE_TO_NAME, MATRIC_REGEX
)
from .models import StudentProfile
from handbook.models import Module, StudentProgress
from gamification.models import PointTransaction

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        username = attrs.get('username', '').strip()
        password = attrs.get('password', '')

        user = authenticate(username=username, password=password)
        if not user:
            # Fallback: Check if identifier exists in StudentProfile
            prof = StudentProfile.objects.filter(identifier__iexact=username).first()
            if prof:
                user = authenticate(username=prof.user.username, password=password)

        if not user:
            raise serializers.ValidationError("Invalid credentials. Please verify your identifier and password.")

        refresh = RefreshToken.for_user(user)
        data = {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'user': {
                'id': user.id,
                'username': user.username,
                'role': user.role,
                'is_staff': user.is_staff
            }
        }

        if hasattr(user, 'student_profile'):
            data['student_profile'] = StudentProfileSerializer(user.student_profile).data

        return data


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Generate JWT immediately upon registration
        refresh = RefreshToken.for_user(user)
        profile_data = StudentProfileSerializer(user.student_profile).data

        return Response({
            'message': 'Student registration successful. Welcome to HandbookNWU!',
            'tokens': {
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            },
            'student_profile': profile_data
        }, status=status.HTTP_201_CREATED)


class StudentProfileView(generics.RetrieveAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = StudentProfileSerializer

    def get_object(self):
        return getattr(self.request.user, 'student_profile', None)

    def retrieve(self, request, *args, **kwargs):
        profile = self.get_object()
        if not profile:
            return Response({'error': 'No student profile associated with this user.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = self.get_serializer(profile)
        return Response(serializer.data)


class UpgradeMatricView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        student = getattr(request.user, 'student_profile', None)
        if not student:
            return Response({'error': 'Student profile required.'}, status=status.HTTP_403_FORBIDDEN)

        if student.id_type == StudentProfile.IdType.MATRIC:
            return Response({
                'message': 'Profile is already verified with an official Matriculation Number.',
                'identifier': student.identifier,
                'is_upgraded': True
            }, status=status.HTTP_200_OK)

        serializer = UpgradeMatricSerializer(data=request.data, context={'student': student})
        serializer.is_valid(raise_exception=True)
        new_matric = serializer.validated_data['matric_number']

        old_identifier = student.identifier

        # Update profile and auth user (auto-assign department from Matriculation Number code)
        match = MATRIC_REGEX.match(new_matric)
        if match and match.group(1) in DEPT_CODE_TO_NAME:
            student.department = DEPT_CODE_TO_NAME[match.group(1)]

        student.identifier = new_matric
        student.id_type = StudentProfile.IdType.MATRIC
        student.student_category = StudentProfile.StudentCategory.ACTIVE
        student.save()

        user = student.user
        user.username = new_matric
        user.save(update_fields=['username'])

        # Award Milestone XP for matriculation (+50 XP)
        PointTransaction.objects.create(
            student=student,
            points=50,
            reason=f"Matriculation Milestone: Upgraded from {old_identifier} to official {new_matric}"
        )
        student.total_xp += 50
        student.save(update_fields=['total_xp'])

        # Check if Module 3 was completed while on temporary ID -> If so, unlock Module 4 now!
        mod3 = Module.objects.filter(order=3, is_published=True).first()
        mod4_unlocked = False
        if mod3:
            p3 = StudentProgress.objects.filter(student=student, module=mod3, is_completed=True).first()
            if p3:
                mod4 = Module.objects.filter(order=4, is_published=True).first()
                if mod4:
                    p4, _ = StudentProgress.objects.get_or_create(student=student, module=mod4)
                    p4.is_unlocked = True
                    p4.save()
                    mod4_unlocked = True

        # Refresh tokens
        refresh = RefreshToken.for_user(user)

        return Response({
            'message': f'Successfully updated to official Matriculation Number: {new_matric}!',
            'old_identifier': old_identifier,
            'new_identifier': new_matric,
            'xp_awarded': 50,
            'module_4_unlocked': mod4_unlocked,
            'student_profile': StudentProfileSerializer(student).data,
            'tokens': {
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            }
        }, status=status.HTTP_200_OK)
