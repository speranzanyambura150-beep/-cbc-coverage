from django.core.management.base import BaseCommand

from coverage.services import rebuild_all


class Command(BaseCommand):
    help = "Recompute all CoverageStat rows from lesson records"

    def add_argument(self, parser):
        parser.add_argument("--term", type=int, default=None)

    def handle(self, *args, **options):
        rebuild_all(term_id=options.get("term"))
        self.stdout.write(self.style.SUCCESS("Coverage rebuilt"))
