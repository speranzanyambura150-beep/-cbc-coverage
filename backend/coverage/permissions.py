from rest_framework.permissions import BasePermission, SAFE_METHODS

# The role/school helpers live in accounts so both apps share one definition.
# They are re-exported here so existing `from .permissions import is_admin` keeps working.
from accounts.permissions import (  # noqa: F401
    get_school, is_admin, is_super_admin, scope_to_school, IsSuperAdmin,
)


class IsAdminOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        return request.method in SAFE_METHODS or is_admin(request.user)
