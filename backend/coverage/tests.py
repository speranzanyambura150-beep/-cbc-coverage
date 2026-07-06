from datetime import date

from django.test import TestCase

from accounts.models import User
from curriculum.models import Grade, LearningArea, Strand, SubStrand
from coverage.models import Term, Stream, LessonRecord, CoverageStat, Alert, TeacherAssignment
from coverage.services import recompute_stat, rebuild_all


class CoverageEngineTests(TestCase):
    def setUp(self):
        self.teacher = User.objects.create(username="t", role=User.Role.TEACHER)
        self.grade = Grade.objects.create(name="Grade 4", level=4)
        self.area = LearningArea.objects.create(name="Mathematics", code="MATH")
        self.strand = Strand.objects.create(learning_area=self.area, grade=self.grade, name="Numbers")
        self.subs = [SubStrand.objects.create(strand=self.strand, name=f"S{i}") for i in range(4)]
        self.term = Term.objects.create(
            name="Term 1", year=2026, start_date=date(2026, 1, 6), end_date=date(2026, 4, 3))
        self.stream = Stream.objects.create(grade=self.grade, name="East")

    def _log(self, sub):
        return LessonRecord.objects.create(
            teacher=self.teacher, stream=self.stream, sub_strand=sub,
            term=self.term, date=date(2026, 1, 10))

    def stat(self, stream=None):
        return CoverageStat.objects.get(
            grade=self.grade, learning_area=self.area, term=self.term, stream=stream)

    def test_total_reflects_sub_strands(self):
        rebuild_all(term_id=self.term.id)
        self.assertEqual(self.stat().total_count, 4)
        self.assertEqual(self.stat().covered_count, 0)

    def test_logging_moves_coverage(self):
        self._log(self.subs[0])
        self.assertEqual(self.stat().covered_count, 1)
        self.assertEqual(self.stat().percent, 25)

    def test_duplicate_sub_strand_counts_once(self):
        self._log(self.subs[0])
        self._log(self.subs[0])
        self.assertEqual(self.stat().covered_count, 1)

    def test_delete_recomputes(self):
        l1 = self._log(self.subs[0])
        self._log(self.subs[1])
        self.assertEqual(self.stat().covered_count, 2)
        with self.captureOnCommitCallbacks(execute=True):
            l1.delete()
        self.assertEqual(self.stat().covered_count, 1)

    def test_delete_stream_with_lessons(self):
        self._log(self.subs[0])
        self._log(self.subs[1])
        self.assertEqual(self.stat(stream=None).covered_count, 2)
        stream_id = self.stream.id
        with self.captureOnCommitCallbacks(execute=True):
            self.stream.delete()
        self.assertFalse(Stream.objects.filter(id=stream_id).exists())
        self.assertFalse(CoverageStat.objects.filter(stream_id=stream_id).exists())
        self.assertEqual(self.stat(stream=None).covered_count, 0)

    def test_stream_and_grade_rows_both_update(self):
        self._log(self.subs[0])
        self.assertEqual(self.stat(stream=self.stream).covered_count, 1)
        self.assertEqual(self.stat(stream=None).covered_count, 1)

    def test_grade_aggregates_across_streams(self):
        other = Stream.objects.create(grade=self.grade, name="West")
        self._log(self.subs[0])
        LessonRecord.objects.create(
            teacher=self.teacher, stream=other, sub_strand=self.subs[1],
            term=self.term, date=date(2026, 1, 12))
        self.assertEqual(self.stat(stream=None).covered_count, 2)


from rest_framework.test import APITestCase, APITransactionTestCase


class TeacherLoggingTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create(username="admin", role=User.Role.ADMIN)
        self.teacher = User.objects.create(username="teach", role=User.Role.TEACHER)
        self.other = User.objects.create(username="other", role=User.Role.TEACHER)
        self.grade = Grade.objects.create(name="Grade 4", level=4)
        self.area = LearningArea.objects.create(name="Mathematics", code="MATH")
        self.area2 = LearningArea.objects.create(name="English", code="ENG")
        self.strand = Strand.objects.create(learning_area=self.area, grade=self.grade, name="Numbers")
        self.sub = SubStrand.objects.create(strand=self.strand, name="Whole Numbers")
        self.term = Term.objects.create(
            name="Term 1", year=2026, start_date=date(2026, 1, 6), end_date=date(2026, 4, 3))
        self.stream = Stream.objects.create(grade=self.grade, name="East")
        from coverage.models import TeacherAssignment
        TeacherAssignment.objects.create(teacher=self.teacher, learning_area=self.area, grade=self.grade)

    def _log_payload(self):
        return {"stream": self.stream.id, "sub_strand": self.sub.id,
                "term": self.term.id, "date": "2026-01-10"}

    def test_teacher_logs_assigned_area(self):
        self.client.force_authenticate(self.teacher)
        r = self.client.post("/api/lessons/", self._log_payload())
        self.assertEqual(r.status_code, 201)
        self.assertEqual(LessonRecord.objects.get().teacher, self.teacher)
        stat = CoverageStat.objects.get(
            grade=self.grade, learning_area=self.area, term=self.term, stream__isnull=True)
        self.assertEqual(stat.covered_count, 1)

    def test_teacher_blocked_from_unassigned_area(self):
        strand2 = Strand.objects.create(learning_area=self.area2, grade=self.grade, name="Reading")
        sub2 = SubStrand.objects.create(strand=strand2, name="Comprehension")
        self.client.force_authenticate(self.teacher)
        r = self.client.post("/api/lessons/", {
            "stream": self.stream.id, "sub_strand": sub2.id,
            "term": self.term.id, "date": "2026-01-10"})
        self.assertEqual(r.status_code, 400)

    def test_teacher_sees_only_own_lessons(self):
        LessonRecord.objects.create(
            teacher=self.teacher, stream=self.stream, sub_strand=self.sub,
            term=self.term, date=date(2026, 1, 10))
        LessonRecord.objects.create(
            teacher=self.other, stream=self.stream, sub_strand=self.sub,
            term=self.term, date=date(2026, 1, 11))
        self.client.force_authenticate(self.teacher)
        r = self.client.get("/api/lessons/")
        self.assertEqual(r.data["count"], 1)

    def test_admin_sees_all_lessons(self):
        LessonRecord.objects.create(
            teacher=self.teacher, stream=self.stream, sub_strand=self.sub,
            term=self.term, date=date(2026, 1, 10))
        LessonRecord.objects.create(
            teacher=self.other, stream=self.stream, sub_strand=self.sub,
            term=self.term, date=date(2026, 1, 11))
        self.client.force_authenticate(self.admin)
        r = self.client.get("/api/lessons/")
        self.assertEqual(r.data["count"], 2)

    def test_teacher_cannot_create_stream(self):
        self.client.force_authenticate(self.teacher)
        r = self.client.post("/api/streams/", {"grade": self.grade.id, "name": "West"})
        self.assertEqual(r.status_code, 403)

    def test_teacher_dashboard(self):
        self.client.force_authenticate(self.teacher)
        self.client.post("/api/lessons/", self._log_payload())
        r = self.client.get(f"/api/teacher/dashboard/?term={self.term.id}")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.data["assignments"]), 1)
        self.assertEqual(r.data["assignments"][0]["lessons"], 1)


class ReportTests(APITestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()
        self.admin = User.objects.create(username="admin2", role=User.Role.ADMIN)
        self.teacher = User.objects.create(username="t2", role=User.Role.TEACHER)
        self.grade = Grade.objects.create(name="Grade 4", level=4)
        self.area = LearningArea.objects.create(name="Mathematics", code="MATH")
        self.strand = Strand.objects.create(learning_area=self.area, grade=self.grade, name="Numbers")
        self.subs = [SubStrand.objects.create(strand=self.strand, name=f"S{i}") for i in range(4)]
        self.term = Term.objects.create(
            name="Term 1", year=2026, start_date=date(2026, 1, 6), end_date=date(2026, 4, 3))
        self.stream = Stream.objects.create(grade=self.grade, name="East")
        from coverage.models import TeacherAssignment
        TeacherAssignment.objects.create(teacher=self.teacher, learning_area=self.area, grade=self.grade)
        LessonRecord.objects.create(teacher=self.teacher, stream=self.stream,
                                    sub_strand=self.subs[0], term=self.term, date=date(2026, 1, 10))
        self.client.force_authenticate(self.admin)

    def test_grade_comparison(self):
        r = self.client.get(f"/api/reports/grade-comparison/?term={self.term.id}")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data[0]["percent"], 25)

    def test_by_learning_area(self):
        r = self.client.get(f"/api/reports/by-learning-area/?term={self.term.id}")
        self.assertEqual(r.data[0]["learning_area"], "Mathematics")
        self.assertEqual(r.data[0]["percent"], 25)

    def test_strand_drilldown_marks_covered(self):
        r = self.client.get(
            f"/api/reports/strands/?term={self.term.id}&grade={self.grade.id}&learning_area={self.area.id}")
        subs = r.data[0]["sub_strands"]
        covered = [s for s in subs if s["covered"]]
        self.assertEqual(len(covered), 1)
        self.assertEqual(r.data[0]["covered"], 1)
        self.assertEqual(r.data[0]["total"], 4)

    def test_strand_drilldown_requires_params(self):
        r = self.client.get(f"/api/reports/strands/?term={self.term.id}")
        self.assertEqual(r.status_code, 400)

    def test_teacher_activity(self):
        r = self.client.get(f"/api/reports/teacher-activity/?term={self.term.id}")
        row = next(x for x in r.data if x["name"] == "t2")
        self.assertEqual(row["lessons"], 1)
        self.assertEqual(row["coverage"], 25)

    def test_needs_attention_flags_low_coverage(self):
        r = self.client.get(f"/api/reports/needs-attention/?term={self.term.id}&threshold=50")
        self.assertTrue(any(i["type"] == "grade" for i in r.data))

    def test_term_trend_length(self):
        r = self.client.get(f"/api/reports/term-trend/?term={self.term.id}")
        self.assertEqual(len(r.data), self.term.total_weeks)


from coverage.pace import expected_percent, projected_finish, teaching_span
from coverage.models import TermBreak
from coverage.alerts import generate_alerts


class PaceTests(TestCase):
    def test_expected_pace_midterm(self):
        from datetime import timedelta
        today = date.today()
        term = Term.objects.create(
            name="T", year=today.year, start_date=today - timedelta(days=35),
            end_date=today + timedelta(days=56), total_weeks=13)
        exp = expected_percent(term, as_of=today)
        self.assertTrue(30 <= exp <= 50)

    def test_break_excluded_from_pace(self):
        from datetime import timedelta
        today = date.today()
        term = Term.objects.create(
            name="T2", year=today.year, start_date=today - timedelta(days=20),
            end_date=today + timedelta(days=20))
        no_break = expected_percent(term, as_of=today)
        TermBreak.objects.create(term=term, start_date=today - timedelta(days=10),
                                 end_date=today - timedelta(days=1))
        with_break = expected_percent(term, as_of=today)
        self.assertLess(with_break, no_break)

    def test_projected_finish_returns_date_or_none(self):
        from datetime import timedelta
        today = date.today()
        term = Term.objects.create(
            name="T3", year=today.year, start_date=today - timedelta(days=30),
            end_date=today + timedelta(days=30))
        self.assertIsNone(projected_finish(term, 0, 10, as_of=today))
        d = projected_finish(term, 5, 10, as_of=today)
        self.assertIsNotNone(d)
        self.assertGreater(d, today)


class AlertGenerationTests(TestCase):
    def setUp(self):
        from datetime import timedelta
        self.today = date.today()
        self.teacher = User.objects.create(username="ta", first_name="Test", role=User.Role.TEACHER)
        self.grade = Grade.objects.create(name="Grade 4", level=4)
        self.area = LearningArea.objects.create(name="Mathematics", code="MATH")
        self.strand = Strand.objects.create(learning_area=self.area, grade=self.grade, name="Numbers")
        self.subs = [SubStrand.objects.create(strand=self.strand, name=f"S{i}") for i in range(10)]
        self.term = Term.objects.create(
            name="Term 1", year=self.today.year,
            start_date=self.today - timedelta(days=35), end_date=self.today + timedelta(days=56))
        self.stream = Stream.objects.create(grade=self.grade, name="East")
        from coverage.models import TeacherAssignment
        TeacherAssignment.objects.create(teacher=self.teacher, learning_area=self.area, grade=self.grade)
        LessonRecord.objects.create(teacher=self.teacher, stream=self.stream,
                                    sub_strand=self.subs[0], term=self.term, date=self.today)

    def test_generates_behind_alert_with_prescription(self):
        n = generate_alerts(self.term, as_of=self.today)
        self.assertGreater(n, 0)
        a = Alert.objects.filter(grade=self.grade, learning_area=self.area,
                                 title__contains="behind").first()
        self.assertIsNotNone(a)
        self.assertEqual(a.teacher, self.teacher)
        self.assertTrue(len(a.priority_sub_strands) > 0)
        self.assertTrue(a.recommendation)

    def test_missing_scheme_alert(self):
        generate_alerts(self.term, as_of=self.today)
        self.assertTrue(Alert.objects.filter(title__contains="Scheme of work missing").exists())

    def test_regeneration_is_idempotent(self):
        generate_alerts(self.term, as_of=self.today)
        first = Alert.objects.filter(auto_generated=True, resolved=False).count()
        generate_alerts(self.term, as_of=self.today)
        second = Alert.objects.filter(auto_generated=True, resolved=False).count()
        self.assertEqual(first, second)

    def test_resolved_alerts_survive_regeneration(self):
        generate_alerts(self.term, as_of=self.today)
        a = Alert.objects.filter(auto_generated=True).first()
        a.resolved = True
        a.save()
        generate_alerts(self.term, as_of=self.today)
        self.assertTrue(Alert.objects.filter(id=a.id, resolved=True).exists())


class Phase5Tests(APITransactionTestCase):
    def setUp(self):
        from datetime import timedelta
        self.admin = User.objects.create(username="admin5", role=User.Role.ADMIN)
        self.teacher = User.objects.create(username="t5", first_name="Tee", role=User.Role.TEACHER)
        self.grade = Grade.objects.create(name="Grade 4", level=4)
        self.areas = [LearningArea.objects.create(name=f"A{i}", code=f"A{i}") for i in range(4)]
        self.term = Term.objects.create(
            name="Term 1", year=date.today().year,
            start_date=date.today() - timedelta(days=20), end_date=date.today() + timedelta(days=40))
        self.client.force_authenticate(self.admin)

    def test_assignment_max_three(self):
        for i in range(3):
            r = self.client.post("/api/assignments/", {
                "teacher": self.teacher.id, "learning_area": self.areas[i].id, "grade": self.grade.id})
            self.assertEqual(r.status_code, 201)
        r = self.client.post("/api/assignments/", {
            "teacher": self.teacher.id, "learning_area": self.areas[3].id, "grade": self.grade.id})
        self.assertEqual(r.status_code, 400)

    def test_admin_creates_teacher(self):
        r = self.client.post("/api/users/", {
            "username": "newteacher", "email": "n@shule.ac.ke",
            "first_name": "New", "last_name": "Teacher", "password": "pw"})
        self.assertEqual(r.status_code, 201)
        self.assertEqual(User.objects.get(username="newteacher").role, "teacher")

    def test_teacher_cannot_create_teacher(self):
        self.client.force_authenticate(self.teacher)
        r = self.client.post("/api/users/", {"username": "x", "first_name": "X"})
        self.assertEqual(r.status_code, 403)

    def test_school_current_get_and_update(self):
        r = self.client.get("/api/schools/current/")
        self.assertEqual(r.status_code, 200)
        r = self.client.patch("/api/schools/current/", {"name": "New Name"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["name"], "New Name")

    def test_excel_export(self):
        r = self.client.get(f"/api/reports/export/excel/?term={self.term.id}")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r["Content-Type"].endswith("spreadsheetml.sheet"))
        self.assertEqual(r.content[:2], b"PK")

    def test_pdf_export(self):
        r = self.client.get(f"/api/reports/export/pdf/?term={self.term.id}")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r["Content-Type"], "application/pdf")
        self.assertEqual(r.content[:4], b"%PDF")


import tempfile
from django.core.cache import cache
from django.core.management import call_command


class HardeningTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.teacher = User.objects.create(username="hard_t", role=User.Role.TEACHER)
        self.teacher.set_password("password123")
        self.teacher.save()
        self.admin = User.objects.create(username="hard_a", role=User.Role.ADMIN)
        self.admin.set_password("password123")
        self.admin.save()

    def test_change_password(self):
        self.client.force_authenticate(self.teacher)
        r = self.client.post("/api/auth/change-password/",
                             {"current_password": "password123", "new_password": "brandnew123"})
        self.assertEqual(r.status_code, 200)
        self.teacher.refresh_from_db()
        self.assertTrue(self.teacher.check_password("brandnew123"))

    def test_change_password_wrong_current(self):
        self.client.force_authenticate(self.teacher)
        r = self.client.post("/api/auth/change-password/",
                             {"current_password": "wrong", "new_password": "brandnew123"})
        self.assertEqual(r.status_code, 400)

    def test_admin_resets_teacher_password(self):
        self.client.force_authenticate(self.admin)
        r = self.client.post(f"/api/users/{self.teacher.id}/reset-password/", {"new_password": "reset123x"})
        self.assertEqual(r.status_code, 200)
        self.teacher.refresh_from_db()
        self.assertTrue(self.teacher.check_password("reset123x"))

    def test_teacher_cannot_reset_password(self):
        self.client.force_authenticate(self.teacher)
        r = self.client.post(f"/api/users/{self.admin.id}/reset-password/", {"new_password": "x"})
        self.assertIn(r.status_code, (403, 404))

    def test_login_throttled(self):
        codes = []
        for _ in range(12):
            r = self.client.post("/api/auth/login/", {"username": "hard_a", "password": "wrong"})
            codes.append(r.status_code)
        self.assertIn(429, codes)

    def test_refresh_rotation_blacklists_old(self):
        cache.clear()
        login = self.client.post("/api/auth/login/", {"username": "hard_a", "password": "password123"})
        refresh = login.data["refresh"]
        first = self.client.post("/api/auth/refresh/", {"refresh": refresh})
        self.assertEqual(first.status_code, 200)
        second = self.client.post("/api/auth/refresh/", {"refresh": refresh})
        self.assertEqual(second.status_code, 401)

    def test_backup_command(self):
        import sqlite3
        from pathlib import Path
        from django.conf import settings
        with tempfile.TemporaryDirectory() as d:
            src = Path(d) / "source.sqlite3"
            con = sqlite3.connect(str(src))
            con.execute("CREATE TABLE t (id INTEGER)")
            con.commit()
            con.close()
            out = Path(d) / "backups"
            db = {**settings.DATABASES}
            db["default"] = {**settings.DATABASES["default"], "NAME": str(src)}
            with self.settings(DATABASES=db):
                call_command("backup_db", out=str(out))
            self.assertEqual(len(list(out.glob("backup-*.sqlite3"))), 1)


class CurriculumCrudTests(APITestCase):
    def setUp(self):
        from datetime import timedelta
        self.admin = User.objects.create(username="cadmin", role=User.Role.ADMIN)
        self.teacher = User.objects.create(username="cteacher", role=User.Role.TEACHER)
        self.grade = Grade.objects.create(name="Grade 4", level=4)
        self.term = Term.objects.create(
            name="Term 1", year=date.today().year,
            start_date=date.today() - timedelta(days=10), end_date=date.today() + timedelta(days=40))
        self.client.force_authenticate(self.admin)

    def test_admin_creates_learning_area(self):
        r = self.client.post("/api/learning-areas/", {"name": "Music", "code": "MUS"})
        self.assertEqual(r.status_code, 201)

    def test_teacher_cannot_create_learning_area(self):
        self.client.force_authenticate(self.teacher)
        r = self.client.post("/api/learning-areas/", {"name": "Music", "code": "MUS"})
        self.assertEqual(r.status_code, 403)

    def test_build_curriculum_hierarchy(self):
        a = self.client.post("/api/learning-areas/", {"name": "Music", "code": "MUS"}).data
        s = self.client.post("/api/strands/", {"learning_area": a["id"], "grade": self.grade.id, "name": "Rhythm"}).data
        ss = self.client.post("/api/sub-strands/", {"strand": s["id"], "name": "Beat"}).data
        o = self.client.post("/api/outcomes/", {"sub_strand": ss["id"], "description": "Clap a steady beat"})
        self.assertEqual(o.status_code, 201)
        self.assertEqual(SubStrand.objects.filter(strand_id=s["id"]).count(), 1)

    def test_adding_sub_strand_updates_total(self):
        from curriculum.models import Strand as S
        a = self.client.post("/api/learning-areas/", {"name": "Music", "code": "MUS"}).data
        s = self.client.post("/api/strands/", {"learning_area": a["id"], "grade": self.grade.id, "name": "Rhythm"}).data
        self.client.post("/api/sub-strands/", {"strand": s["id"], "name": "Beat"})
        stat = CoverageStat.objects.get(
            grade=self.grade, learning_area_id=a["id"], term=self.term, stream__isnull=True)
        self.assertEqual(stat.total_count, 1)
        self.client.post("/api/sub-strands/", {"strand": s["id"], "name": "Tempo"})
        stat.refresh_from_db()
        self.assertEqual(stat.total_count, 2)

    def test_delete_sub_strand_with_lesson(self):
        a = LearningArea.objects.create(name="Music", code="MUS")
        s = Strand.objects.create(learning_area=a, grade=self.grade, name="Rhythm")
        ss = SubStrand.objects.create(strand=s, name="Beat")
        stream = Stream.objects.create(grade=self.grade, name="East")
        LessonRecord.objects.create(teacher=self.teacher, stream=stream, sub_strand=ss,
                                    term=self.term, date=date.today())
        sub_id = ss.id
        with self.captureOnCommitCallbacks(execute=True):
            r = self.client.delete(f"/api/sub-strands/{sub_id}/")
        self.assertEqual(r.status_code, 204)
        self.assertFalse(SubStrand.objects.filter(id=sub_id).exists())
        self.assertFalse(LessonRecord.objects.filter(sub_strand_id=sub_id).exists())


class SchemeWorkflowTests(APITestCase):
    def setUp(self):
        from datetime import timedelta
        self.admin = User.objects.create(username="hadmin", role=User.Role.ADMIN)
        self.teacher = User.objects.create(username="hteacher", role=User.Role.TEACHER)
        self.grade = Grade.objects.create(name="Grade 4", level=4)
        self.area = LearningArea.objects.create(name="Math", code="MATH")
        self.strand = Strand.objects.create(learning_area=self.area, grade=self.grade, name="Numbers")
        self.subs = [SubStrand.objects.create(strand=self.strand, name=f"S{i}") for i in range(4)]
        self.term = Term.objects.create(
            name="Term 1", year=date.today().year,
            start_date=date.today() - timedelta(days=30), end_date=date.today() + timedelta(days=60),
            total_weeks=13)
        TeacherAssignment.objects.create(teacher=self.teacher, grade=self.grade, learning_area=self.area)
        self.stream = Stream.objects.create(grade=self.grade, name="East")

    def _scheme(self):
        from coverage.models import Scheme
        return Scheme.objects.create(teacher=self.teacher, grade=self.grade,
                                     learning_area=self.area, term=self.term)

    def test_teacher_creates_and_submits_scheme(self):
        self.client.force_authenticate(self.teacher)
        r = self.client.post("/api/schemes/", {"grade": self.grade.id, "learning_area": self.area.id, "term": self.term.id})
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.data["status"], "draft")
        sid = r.data["id"]
        i = self.client.post("/api/scheme-items/", {"scheme": sid, "week_number": 1, "lesson_number": 1, "sub_strand": self.subs[0].id})
        self.assertEqual(i.status_code, 201)
        s = self.client.post(f"/api/schemes/{sid}/submit/")
        self.assertEqual(s.status_code, 200)
        self.assertEqual(s.data["status"], "submitted")

    def test_cannot_submit_empty_scheme(self):
        self.client.force_authenticate(self.teacher)
        sid = self._scheme().id
        r = self.client.post(f"/api/schemes/{sid}/submit/")
        self.assertEqual(r.status_code, 400)

    def test_locked_after_submit_until_returned(self):
        from coverage.models import Scheme
        sc = self._scheme()
        from coverage.models import SchemeItem
        SchemeItem.objects.create(scheme=sc, sub_strand=self.subs[0])
        self.client.force_authenticate(self.teacher)
        self.client.post(f"/api/schemes/{sc.id}/submit/")
        r = self.client.post("/api/scheme-items/", {"scheme": sc.id, "week_number": 2, "lesson_number": 1, "sub_strand": self.subs[1].id})
        self.assertEqual(r.status_code, 400)
        self.client.force_authenticate(self.admin)
        ret = self.client.post(f"/api/schemes/{sc.id}/review_return/", {"note": "Add more detail"})
        self.assertEqual(ret.status_code, 200)
        self.assertEqual(ret.data["status"], "returned")
        self.client.force_authenticate(self.teacher)
        r2 = self.client.post("/api/scheme-items/", {"scheme": sc.id, "week_number": 2, "lesson_number": 1, "sub_strand": self.subs[1].id})
        self.assertEqual(r2.status_code, 201)

    def test_admin_approves(self):
        sc = self._scheme()
        from coverage.models import SchemeItem
        SchemeItem.objects.create(scheme=sc, sub_strand=self.subs[0])
        self.client.force_authenticate(self.teacher)
        self.client.post(f"/api/schemes/{sc.id}/submit/")
        self.client.force_authenticate(self.admin)
        r = self.client.post(f"/api/schemes/{sc.id}/approve/", {"note": "Good"})
        self.assertEqual(r.data["status"], "approved")
        self.assertEqual(r.data["reviewed_by_name"], self.admin.username)

    def test_teacher_unassigned_area_blocked(self):
        other = LearningArea.objects.create(name="Sci", code="SCI")
        self.client.force_authenticate(self.teacher)
        r = self.client.post("/api/schemes/", {"grade": self.grade.id, "learning_area": other.id, "term": self.term.id})
        self.assertEqual(r.status_code, 400)

    def test_teacher_cannot_edit_others_scheme(self):
        other = User.objects.create(username="other", role=User.Role.TEACHER)
        sc = self._scheme()
        self.client.force_authenticate(other)
        r = self.client.post("/api/scheme-items/", {"scheme": sc.id, "week_number": 1, "lesson_number": 1, "sub_strand": self.subs[0].id})
        self.assertIn(r.status_code, (400, 403))

    def test_plan_vs_actual_progress(self):
        from coverage.models import Scheme, SchemeItem
        from coverage.services import rebuild_all
        sc = self._scheme()
        sc.status = Scheme.Status.APPROVED
        sc.save()
        for i, ss in enumerate(self.subs):
            SchemeItem.objects.create(scheme=sc, week_number=i + 1, sub_strand=ss)
        LessonRecord.objects.create(teacher=self.teacher, stream=self.stream,
                                    sub_strand=self.subs[0], term=self.term, date=date.today())
        rebuild_all(term_id=self.term.id)
        self.client.force_authenticate(self.admin)
        r = self.client.get(f"/api/reports/scheme-progress/?term={self.term.id}")
        self.assertEqual(r.status_code, 200)
        row = [x for x in r.data["rows"] if x["learning_area"] == "Math"][0]
        self.assertTrue(row["has_approved_scheme"])
        self.assertIsNotNone(row["planned_percent"])

    def test_recall_reopens_for_editing(self):
        from coverage.models import Scheme, SchemeItem
        sc = self._scheme()
        SchemeItem.objects.create(scheme=sc, sub_strand=self.subs[0])
        self.client.force_authenticate(self.teacher)
        self.client.post(f"/api/schemes/{sc.id}/submit/")
        # approve it, then recall a now-approved scheme
        self.client.force_authenticate(self.admin)
        self.client.post(f"/api/schemes/{sc.id}/approve/", {"note": "ok"})
        self.client.force_authenticate(self.teacher)
        r = self.client.post(f"/api/schemes/{sc.id}/recall/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["status"], "draft")
        self.assertIsNone(r.data["reviewed_by"])
        # editable again
        e = self.client.post("/api/scheme-items/", {"scheme": sc.id, "week_number": 2, "lesson_number": 1, "sub_strand": self.subs[1].id})
        self.assertEqual(e.status_code, 201)

    def test_cannot_recall_draft(self):
        self.client.force_authenticate(self.teacher)
        sc = self._scheme()
        r = self.client.post(f"/api/schemes/{sc.id}/recall/")
        self.assertEqual(r.status_code, 400)

    def test_records_of_work(self):
        LessonRecord.objects.create(teacher=self.teacher, stream=self.stream,
                                    sub_strand=self.subs[0], term=self.term, date=date.today(),
                                    remarks="Covered well")
        self.client.force_authenticate(self.teacher)
        r = self.client.get(f"/api/reports/records-of-work/?term={self.term.id}")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.data), 1)
        self.assertEqual(r.data[0]["remarks"], "Covered well")
