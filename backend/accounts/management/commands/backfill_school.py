from django.core.management.base import BaseCommand

from accounts.models import User
from coverage.models import School


class Command(BaseCommand):
    help = ("One-off, safe to re-run: put every existing (non super-admin) user "
            "into your original school so nothing disappears after the multi-school upgrade.")

    def add_arguments(self, parser):
        parser.add_argument("--name", default=None,
                            help="Name to use if no school exists yet.")
        parser.add_argument("--code", default=None,
                            help="Short code for the school, e.g. KGH.")

    def handle(self, *args, **opts):
        school = School.objects.order_by("id").first()
        if school is None:
            school = School.objects.create(name=opts["name"] or "My School")
            self.stdout.write(f"Created school: {school.name}")
        else:
            self.stdout.write(f"Using existing school: {school.name} (id {school.id})")

        if opts["code"]:
            school.code = opts["code"].upper()[:10]
            school.save(update_fields=["code"])
        elif not school.code:
            school.code = "".join(w[0] for w in school.name.split() if w)[:6].upper()
            school.save(update_fields=["code"])

        n = User.objects.filter(school__isnull=True, is_superuser=False).update(school=school)
        self.stdout.write(self.style.SUCCESS(f"Assigned {n} user(s) to {school.name}."))
