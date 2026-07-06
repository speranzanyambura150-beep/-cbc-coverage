import sqlite3
from datetime import datetime
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Create a consistent online backup of the SQLite database"

    def add_arguments(self, parser):
        parser.add_argument("--out", type=str, default=None)

    def handle(self, *args, **options):
        src = str(settings.DATABASES["default"]["NAME"])
        out_dir = Path(options["out"] or (Path(src).parent / "backups"))
        out_dir.mkdir(parents=True, exist_ok=True)
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        dest = out_dir / f"backup-{stamp}.sqlite3"

        source = sqlite3.connect(src)
        target = sqlite3.connect(str(dest))
        with target:
            source.backup(target)
        target.close()
        source.close()
        self.stdout.write(self.style.SUCCESS(f"Backup written to {dest}"))
