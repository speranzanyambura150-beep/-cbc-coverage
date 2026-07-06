from datetime import date

from django.core.management.base import BaseCommand

from coverage.models import Term
from coverage.alerts import generate_alerts


class Command(BaseCommand):
    help = "Generate prescriptive alerts for a term"

    def add_arguments(self, parser):
        parser.add_argument("--term", type=int, default=None)
        parser.add_argument("--as-of", type=str, default=None)

    def handle(self, *args, **options):
        term = Term.objects.get(id=options["term"]) if options["term"] else Term.objects.first()
        as_of = date.fromisoformat(options["as_of"]) if options["as_of"] else None
        n = generate_alerts(term, as_of=as_of)
        self.stdout.write(self.style.SUCCESS(f"Generated {n} alerts for {term}"))
