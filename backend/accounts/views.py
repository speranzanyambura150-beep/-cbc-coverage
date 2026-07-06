from rest_framework import viewsets, mixins
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import User
from .serializers import UserSerializer, TeacherCreateSerializer


class IsAdmin:
    pass


class UserViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin,
                  mixins.CreateModelMixin, mixins.DestroyModelMixin,
                  viewsets.GenericViewSet):
    queryset = User.objects.all().order_by("first_name")
    serializer_class = UserSerializer

    def get_serializer_class(self):
        if self.action == "create":
            return TeacherCreateSerializer
        return UserSerializer

    def create(self, request, *args, **kwargs):
        if getattr(request.user, "role", None) != "admin":
            return Response(status=403)
        return super().create(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        if getattr(request.user, "role", None) != "admin":
            return Response(status=403)
        return super().destroy(request, *args, **kwargs)

    @action(detail=False)
    def me(self, request):
        return Response(UserSerializer(request.user).data)

    @action(detail=True, methods=["post"])
    def reset_password(self, request, pk=None):
        if getattr(request.user, "role", None) != "admin":
            return Response(status=403)
        new = request.data.get("new_password")
        if not new or len(new) < 8:
            return Response({"detail": "new_password must be at least 8 characters"}, status=400)
        user = self.get_object()
        user.set_password(new)
        user.save()
        return Response({"detail": "password reset"})

    @action(detail=False)
    def teachers(self, request):
        qs = self.queryset.filter(role=User.Role.TEACHER)
        return Response(UserSerializer(qs, many=True).data)