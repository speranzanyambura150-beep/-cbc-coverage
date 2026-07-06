from rest_framework.permissions import BasePermission, SAFE_METHODS


def is_admin(user):
    return getattr(user, "role", None) == "admin"


class IsAdminOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        return request.method in SAFE_METHODS or is_admin(request.user)
