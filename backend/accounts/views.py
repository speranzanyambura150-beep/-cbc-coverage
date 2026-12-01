from rest_framework import viewsets, mixins
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import User
from .permissions import get_school, is_admin, is_super_admin, scope_to_school
from .serializers import UserSerializer, TeacherCreateSerializer


class UserViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin,
                  mixins.CreateModelMixin, mixins.DestroyModelMixin,
                  viewsets.GenericViewSet):
    queryset = User.objects.select_related("school").order_by("first_name")
    serializer_class = UserSerializer

    def get_queryset(self):
        # Everyone only sees people in their own school.
        # The super admin sees everyone, or one school's people once it is opened.
        return scope_to_school(super().get_queryset(), self.request, "school")

    def get_serializer_class(self):
        if self.action == "create":
            return TeacherCreateSerializer
        return UserSerializer

    def create(self, request, *args, **kwargs):
        if not is_admin(request.user):
            return Response(status=403)
        if get_school(request) is None:
            return Response(
                {"detail": "Open a school first. Teachers are added inside a school."},
                status=400)
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        # A new teacher always lands in the school the admin is working in.
        serializer.save(school=get_school(self.request))

    def destroy(self, request, *args, **kwargs):
        if not is_admin(request.user):
            return Response(status=403)
        target = self.get_object()
        if target.pk == request.user.pk:
            return Response({"detail": "You cannot delete your own account."}, status=400)
        if is_super_admin(target):
            return Response({"detail": "The super admin account cannot be deleted."}, status=400)
        return super().destroy(request, *args, **kwargs)

    @action(detail=False)
    def me(self, request):
        return Response(UserSerializer(request.user).data)

    @action(detail=True, methods=["post"])
    def reset_password(self, request, pk=None):
        if not is_admin(request.user):
            return Response(status=403)
        new = request.data.get("new_password")
        if not new or len(new) < 8:
            return Response({"detail": "new_password must be at least 8 characters"}, status=400)
        user = self.get_object()
        if is_super_admin(user) and not is_super_admin(request.user):
            return Response(status=403)
        user.set_password(new)
        user.save()
        return Response({"detail": "password reset"})

    @action(detail=False)
    def teachers(self, request):
        qs = self.get_queryset().filter(role=User.Role.TEACHER)
        return Response(UserSerializer(qs, many=True).data)
