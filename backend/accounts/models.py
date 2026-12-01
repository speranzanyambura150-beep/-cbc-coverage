from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """
    Three kinds of people use the platform:

    * Super admin   -> role="admin", is_superuser=True, school=None
                       (sees every school, creates schools and school admins)
    * School admin  -> role="admin", school=<their school>
                       (the headteacher; adds teachers, approves schemes, ...)
    * Teacher       -> role="teacher", school=<their school>
    """

    class Role(models.TextChoices):
        ADMIN = "admin", "Administrator"
        TEACHER = "teacher", "Teacher"

    role = models.CharField(max_length=16, choices=Role.choices, default=Role.TEACHER)
    school = models.ForeignKey(
        "coverage.School",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="users",
    )

    @property
    def is_super_admin(self):
        return bool(self.is_superuser and self.role == self.Role.ADMIN)

    def __str__(self):
        return f"{self.get_full_name() or self.username} ({self.role})"
