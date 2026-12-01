"""
Shared role + school helpers.

The rule of thumb everywhere in the API:

    is_admin(user)        -> a school admin OR the super admin (existing checks keep working)
    is_super_admin(user)  -> the platform owner only
    get_school(request)   -> which school this request is about
"""
from django.apps import apps
from rest_framework.permissions import BasePermission

SCHOOL_HEADER = "X-School-Id"


def is_admin(user):
    return getattr(user, "role", None) == "admin"


def is_super_admin(user):
    return bool(getattr(user, "is_superuser", False)) and is_admin(user)


def get_school(request):
    """
    The school the request is working inside.

    * Teachers and school admins: always their own school (the header is ignored).
    * Super admin: the school they have "opened" (sent as the X-School-Id header),
      or None when they are on the platform-wide "All schools" view.
    """
    user = request.user
    if is_super_admin(user):
        raw = request.headers.get(SCHOOL_HEADER)
        if raw and raw.isdigit():
            School = apps.get_model("coverage", "School")
            return School.objects.filter(pk=int(raw)).first()
        return None
    return getattr(user, "school", None)


def scope_to_school(qs, request, lookup):
    """
    Filter a queryset down to the request's school.

    `lookup` is the path from the model to its school, e.g. "teacher__school".
    The super admin with no school opened sees everything; anyone else who has
    no school (not set up yet) sees nothing rather than everything.
    """
    school = get_school(request)
    if school is not None:
        return qs.filter(**{lookup: school})
    if is_super_admin(request.user):
        return qs
    return qs.none()


class IsSuperAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and is_super_admin(request.user))
