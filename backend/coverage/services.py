from curriculum.models import SubStrand, Grade, LearningArea
from .models import LessonRecord, CoverageStat, Stream, Term


def _total_sub_strands(grade_id, learning_area_id):
    return SubStrand.objects.filter(
        strand__grade_id=grade_id, strand__learning_area_id=learning_area_id
    ).count()


def recompute_stat(grade_id, learning_area_id, term_id, stream_id=None):
    # Skip if any referenced object is gone (e.g. mid/after a cascade delete),
    # so a recompute never resurrects a CoverageStat pointing at a deleted FK.
    if not Term.objects.filter(id=term_id).exists():
        return
    if not Grade.objects.filter(id=grade_id).exists():
        return
    if not LearningArea.objects.filter(id=learning_area_id).exists():
        return
    if stream_id is not None and not Stream.objects.filter(id=stream_id).exists():
        return

    total = _total_sub_strands(grade_id, learning_area_id)

    lessons = LessonRecord.objects.filter(
        term_id=term_id,
        sub_strand__strand__grade_id=grade_id,
        sub_strand__strand__learning_area_id=learning_area_id,
    )
    if stream_id is None:
        lessons = lessons.filter(stream__grade_id=grade_id)
    else:
        lessons = lessons.filter(stream_id=stream_id)

    covered = lessons.values("sub_strand_id").distinct().count()

    CoverageStat.objects.update_or_create(
        grade_id=grade_id,
        stream_id=stream_id,
        learning_area_id=learning_area_id,
        term_id=term_id,
        defaults={"covered_count": covered, "total_count": total},
    )


def recompute_for_lesson(lesson):
    if not SubStrand.objects.filter(id=lesson.sub_strand_id).exists():
        return
    grade_id = lesson.sub_strand.strand.grade_id
    area_id = lesson.sub_strand.strand.learning_area_id
    recompute_stat(grade_id, area_id, lesson.term_id, stream_id=lesson.stream_id)
    recompute_stat(grade_id, area_id, lesson.term_id, stream_id=None)


def rebuild_all(term_id=None):
    from .models import Term

    terms = [term_id] if term_id else list(Term.objects.values_list("id", flat=True))
    pairs = (
        SubStrand.objects.values_list("strand__grade_id", "strand__learning_area_id")
        .distinct()
    )
    for tid in terms:
        for grade_id, area_id in pairs:
            recompute_stat(grade_id, area_id, tid, stream_id=None)
            for stream_id in Stream.objects.filter(grade_id=grade_id).values_list("id", flat=True):
                recompute_stat(grade_id, area_id, tid, stream_id=stream_id)


def recompute_area(grade_id, area_id):
    from .models import Term, Stream
    for tid in Term.objects.values_list("id", flat=True):
        recompute_stat(grade_id, area_id, tid, stream_id=None)
        for sid in Stream.objects.filter(grade_id=grade_id).values_list("id", flat=True):
            recompute_stat(grade_id, area_id, tid, stream_id=sid)
