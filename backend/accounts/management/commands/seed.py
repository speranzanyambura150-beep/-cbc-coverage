from datetime import date, timedelta
import random

from django.core.management.base import BaseCommand
from django.utils import timezone

from accounts.models import User
from curriculum.models import Grade, LearningArea, Strand, SubStrand, LearningOutcome
from curriculum.cbc_data import CURRICULUM
from coverage.models import Term, Stream, TeacherAssignment, Scheme, LessonRecord
from coverage.services import rebuild_all


class Command(BaseCommand):
    help = "Seed demo users, CBC curriculum, term, streams, assignments and sample lessons"

    def handle(self, *args, **options):
        if User.objects.filter(username="grace").exists() and LessonRecord.objects.exists():
            self.stdout.write(self.style.SUCCESS("Database already seeded, skipping."))
            return

        admin, _ = User.objects.get_or_create(
            username="grace", defaults={"email": "grace@shule.ac.ke",
            "first_name": "Grace", "last_name": "Wanjiru", "role": User.Role.ADMIN})
        admin.role = User.Role.ADMIN
        admin.is_staff = True
        admin.is_superuser = True
        admin.set_password("password")
        admin.save()

        teacher, _ = User.objects.get_or_create(
            username="david", defaults={"email": "david@shule.ac.ke",
            "first_name": "David", "last_name": "Otieno", "role": User.Role.TEACHER})
        teacher.set_password("password")
        teacher.save()

        all_levels = sorted(set(
            level for area_data in CURRICULUM.values() for level in area_data.keys()
        ))
        grades = {lvl: Grade.objects.get_or_create(level=lvl, defaults={"name": f"Grade {lvl}"})[0]
                  for lvl in all_levels}

        areas = {
            "MATH": "Mathematics", "ENG": "English", "KIS": "Kiswahili",
            "SCI": "Science & Technology", "SST": "Social Studies", "ART": "Creative Arts",
        }
        area_objs = {code: LearningArea.objects.get_or_create(code=code, defaults={"name": name})[0]
                     for code, name in areas.items()}

        sub_strand_index = []
        for code, by_grade in CURRICULUM.items():
            area = area_objs[code]
            for level, strands in by_grade.items():
                grade = grades[level]
                for strand_name, sub_strands in strands.items():
                    strand, _ = Strand.objects.get_or_create(
                        learning_area=area, grade=grade, name=strand_name)
                    for sub_name, outcomes in sub_strands.items():
                        sub, _ = SubStrand.objects.get_or_create(strand=strand, name=sub_name)
                        sub_strand_index.append((grade, area, sub))
                        for desc in outcomes:
                            LearningOutcome.objects.get_or_create(sub_strand=sub, description=desc)

        from coverage.models import School
        School.objects.get_or_create(defaults={
            "name": "Shule Junior School", "county": "Nairobi",
            "sub_county": "Westlands", "head_teacher": "Grace Wanjiru"})

        today = date.today()
        term, _ = Term.objects.get_or_create(
            name="Term 1", year=today.year,
            defaults={"start_date": today - timedelta(days=35),
                      "end_date": today + timedelta(days=56), "total_weeks": 13})
        from coverage.models import TermBreak
        TermBreak.objects.get_or_create(
            term=term, name="Mid-term break",
            defaults={"start_date": today - timedelta(days=7),
                      "end_date": today - timedelta(days=5)})

        streams = {4: Stream.objects.get_or_create(grade=grades[4], name="East")[0],
                   5: Stream.objects.get_or_create(grade=grades[5], name="East")[0],
                   6: Stream.objects.get_or_create(grade=grades[6], name="East")[0],
                   7: Stream.objects.get_or_create(grade=grades[7], name="East")[0]}

        TeacherAssignment.objects.get_or_create(
            teacher=teacher, learning_area=area_objs["MATH"], grade=grades[4])
        TeacherAssignment.objects.get_or_create(
            teacher=teacher, learning_area=area_objs["SCI"], grade=grades[4])

        random.seed(42)
        start = term.start_date
        if not LessonRecord.objects.filter(term=term).exists():
            for grade, area, sub in sub_strand_index:
                if grade.level in streams and random.random() < 0.4:
                    LessonRecord.objects.create(
                        teacher=teacher, stream=streams[grade.level], sub_strand=sub,
                        term=term, date=start + timedelta(days=random.randint(0, 33)))

        rebuild_all(term_id=term.id)
        from coverage.alerts import generate_alerts
        generate_alerts(term)
        self.stdout.write(self.style.SUCCESS("Seeded curriculum, lessons, coverage and alerts"))