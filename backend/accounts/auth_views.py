from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User
from .permissions import is_admin, scope_to_school


class SchoolAwareTokenSerializer(TokenObtainPairSerializer):
    """Same login as before, but people at a deactivated school cannot sign in."""

    def validate(self, attrs):
        data = super().validate(attrs)
        school = getattr(self.user, "school", None)
        if school is not None and not school.is_active:
            raise AuthenticationFailed(
                "This school's account is inactive. Please contact the platform administrator.")
        return data


class ThrottledLoginView(TokenObtainPairView):
    throttle_scope = "login"
    serializer_class = SchoolAwareTokenSerializer


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def change_password(request):
    current = request.data.get("current_password")
    new = request.data.get("new_password")
    if not request.user.check_password(current or ""):
        return Response({"detail": "Current password is incorrect."}, status=400)
    if not new or len(new) < 8:
        return Response({"detail": "New password must be at least 8 characters."}, status=400)
    request.user.set_password(new)
    request.user.save()
    return Response({"detail": "Password changed."})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def reset_teacher_password(request, user_id):
    if not is_admin(request.user):
        return Response(status=403)
    try:
        # A school admin can only reset passwords for teachers in their own school.
        teacher = scope_to_school(User.objects.all(), request, "school").get(
            id=user_id, role=User.Role.TEACHER)
    except User.DoesNotExist:
        return Response(status=404)
    new = request.data.get("new_password", "password")
    teacher.set_password(new)
    teacher.save()
    return Response({"detail": "Password reset."})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout(request):
    token = request.data.get("refresh")
    if not token:
        return Response({"detail": "refresh token required"}, status=400)
    try:
        RefreshToken(token).blacklist()
    except Exception:
        return Response({"detail": "invalid token"}, status=400)
    return Response(status=status.HTTP_205_RESET_CONTENT)
