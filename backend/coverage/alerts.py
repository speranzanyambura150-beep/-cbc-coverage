from datetime import date

from curriculum.models import SubStrand
from .models import CoverageStat, Alert, TeacherAssignment, Scheme, LessonRecord
from . import pace, planning

BEHIND_MARGIN = 10
LOW_COVERAGE = 25


def _priority_sub_strands(grade_id, area_id, term_id, limit=5):
    covered = set(LessonRecord.objects.filter(
        term_id=term_id, sub_strand__strand__grade_id=grade_id,
        sub_strand__strand__learning_area_id=area_id
    ).values_list("sub_strand_id", flat=True))
    names = []
    for ss in SubStrand.objects.filter(
        strand__grade_id=grade_id, strand__learning_area_id=area_id
    ).select_related("strand"):
        if ss.id not in covered:
            names.append(f"{ss.strand.name}: {ss.name}")
        if len(names) >= limit:
            break
    return names


def generate_alerts(term, as_of=None):
    as_of = as_of or date.today()

    Alert.objects.filter(term=term, auto_generated=True, resolved=False).delete()

    created = []
    stats = CoverageStat.objects.filter(term=term, stream__isnull=True) \
        .select_related("grade", "learning_area")

    for s in stats:
        actual = s.percent
        expected, basis = planning.expected_percent(s.grade_id, s.learning_area_id, term, as_of)
        teacher = TeacherAssignment.objects.filter(
            grade=s.grade, learning_area=s.learning_area).select_related("teacher").first()
        teacher_user = teacher.teacher if teacher else None

        if actual < LOW_COVERAGE:
            severity = Alert.Severity.HIGH
        elif actual < expected - BEHIND_MARGIN:
            severity = Alert.Severity.MEDIUM
        else:
            continue

        gap = expected - actual
        finish = pace.projected_finish(term, s.covered_count, s.total_count, as_of)
        priorities = _priority_sub_strands(s.grade_id, s.learning_area_id, term.id)
        against = "the approved scheme" if basis == "scheme" else "expected pace"

        rec_parts = []
        if priorities:
            rec_parts.append(f"Prioritise {len(priorities)} uncovered sub-strands")
        if finish:
            rec_parts.append(f"at the current rate this finishes {finish.isoformat()}")
        if teacher_user:
            name = teacher_user.get_full_name() or teacher_user.username
            rec_parts.append(f"follow up with {name}")
        recommendation = "; ".join(rec_parts) + "." if rec_parts else ""

        created.append(Alert(
            term=term,
            title=f"{s.grade.name} {s.learning_area.name} is behind",
            message=f"Coverage at {actual}% vs {expected}% planned by {against} at this point in the term.",
            severity=severity,
            grade=s.grade,
            learning_area=s.learning_area,
            teacher=teacher_user,
            actual_percent=actual,
            expected_percent=expected,
            projected_finish=finish,
            recommendation=recommendation,
            priority_sub_strands=priorities,
        ))

    missing = TeacherAssignment.objects.select_related(
        "teacher", "grade", "learning_area").all()
    for a in missing:
        has_scheme = Scheme.objects.filter(
            teacher=a.teacher, grade=a.grade, learning_area=a.learning_area,
            term=term, status__in=[Scheme.Status.SUBMITTED, Scheme.Status.APPROVED]).exists()
        if not has_scheme:
            name = a.teacher.get_full_name() or a.teacher.username
            created.append(Alert(
                term=term,
                title=f"Scheme of work missing: {a.grade.name} {a.learning_area.name}",
                message=f"{name} has no submitted or approved scheme of work this term.",
                severity=Alert.Severity.LOW,
                grade=a.grade, learning_area=a.learning_area, teacher=a.teacher,
                recommendation=f"Ask {name} to submit the scheme of work for review.",
            ))

    Alert.objects.bulk_create(created)
    return len(created)
