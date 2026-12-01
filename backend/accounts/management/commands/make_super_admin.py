from getpass import getpass

from django.core.management.base import BaseCommand, CommandError

from accounts.models import User


class Command(BaseCommand):
    help = ("Create (or promote) the platform super admin: sees every school, "
            "creates schools and school admins.")

    def add_arguments(self, parser):
        parser.add_argument("username")
        parser.add_argument("--email", default="")
        parser.add_argument("--password", default=None,
                            help="Leave out to be prompted (recommended).")

    def handle(self, *args, **opts):
        username = opts["username"].strip()
        user = User.objects.filter(username__iexact=username).first()
        created = user is None
        if created:
            password = opts["password"] or getpass("Password: ")
            if len(password) < 8:
                raise CommandError("Password must be at least 8 characters.")
            user = User(username=username, email=opts["email"] or username)
            user.set_password(password)
        elif opts["password"]:
            user.set_password(opts["password"])
        if opts["email"]:
            user.email = opts["email"]

        user.role = User.Role.ADMIN
        user.is_superuser = True
        user.is_staff = True
        user.school = None          # the super admin belongs to no single school
        user.save()
        self.stdout.write(self.style.SUCCESS(
            f"{'Created' if created else 'Promoted'} super admin: {user.username}"))
