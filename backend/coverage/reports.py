from collections import defaultdict

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import User
from curriculum.models import SubStrand, Strand
from .models import Term, CoverageStat, LessonRecord, Scheme, TeacherAssignment


def _resolve_term(request):
    tid = request.query_params.get("term")
    if tid:
        return tid
    t = Term.objects.first()
    return t.id if t else None


def _grade_level_stats(term_id):
    return CoverageStat.objects.filter(stream__isnull=True, term_id=term_id) \
        .select_related("grade", "learning_area")


def grade_rows(term_id):
    agg = defaultdict(lambda: [0, 0])
    names = {}
    for s in _grade_level_stats(term_id):
        agg[s.grade_id][0] += s.covered_count
        agg[s.grade_id][1] += s.total_count
        names[s.grade_id] = s.grade.name
    rows = [{"grade_id": gid, "grade": names[gid], "covered": cov, "total": tot,
             "percent": round(100 * cov / tot) if tot else 0}
            for gid, (cov, tot) in agg.items()]
    rows.sort(key=lambda r: r["grade"])
    return rows


def area_rows(term_id):
    agg = defaultdict(lambda: [0, 0])
    meta = {}
    for s in _grade_level_stats(term_id):
        agg[s.learning_area_id][0] += s.covered_count
        agg[s.learning_area_id][1] += s.total_count
        meta[s.learning_area_id] = (s.learning_area.name, s.learning_area.code)
    rows = []
    for aid, (cov, tot) in agg.items():
        name, code = meta[aid]
        rows.append({"learning_area_id": aid, "learning_area": name, "code": code,
                     "covered": cov, "total": tot,
                     "percent": round(100 * cov / tot) if tot else 0})
    rows.sort(key=lambda r: r["learning_area"])
    return rows


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def grade_comparison(request):
    return Response(grade_rows(_resolve_term(request)))


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def by_learning_area(request):
    return Response(area_rows(_resolve_term(request)))


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def coverage_matrix(request):
    term_id = _resolve_term(request)
    per_stream = request.query_params.get("per_stream") == "true"
    qs = CoverageStat.objects.filter(term_id=term_id).select_related(
        "grade", "learning_area", "stream")
    qs = qs.filter(stream__isnull=False) if per_stream else qs.filter(stream__isnull=True)
    rows = []
    for s in qs:
        covered_sub = LessonRecord.objects.filter(
            term_id=term_id,
            stream=s.stream,
            sub_strand__strand__grade=s.grade,
            sub_strand__strand__learning_area=s.learning_area
        ).values("sub_strand_id").distinct().count() if per_stream and s.stream else s.covered_count
        rows.append({
            "grade": s.grade.name,
            "grade_id": s.grade.id,
            "stream": s.stream.name if s.stream else None,
            "stream_id": s.stream.id if s.stream else None,
            "learning_area": s.learning_area.name,
            "learning_area_id": s.learning_area.id,
            "covered": covered_sub,
            "total": s.total_count,
            "percent": round(100 * covered_sub / s.total_count) if s.total_count else 0,
        })
    return Response(rows)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def strand_drilldown(request):
    term_id = _resolve_term(request)
    grade_id = request.query_params.get("grade")
    area_id = request.query_params.get("learning_area")
    stream_id = request.query_params.get("stream")
    if not (grade_id and area_id):
        return Response({"detail": "grade and learning_area are required"}, status=400)

    strands = Strand.objects.filter(grade_id=grade_id, learning_area_id=area_id) \
        .prefetch_related("sub_strands")
    lessons = LessonRecord.objects.filter(
        term_id=term_id, sub_strand__strand__grade_id=grade_id,
        sub_strand__strand__learning_area_id=area_id)
    if stream_id:
        lessons = lessons.filter(stream_id=stream_id)
    covered_ids = set(lessons.values_list("sub_strand_id", flat=True))

    out = []
    for st in strands:
        subs = [{"id": ss.id, "name": ss.name, "covered": ss.id in covered_ids}
                for ss in st.sub_strands.all()]
        out.append({"strand": st.name,
                    "covered": sum(1 for s in subs if s["covered"]),
                    "total": len(subs), "sub_strands": subs})
    return Response(out)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def learning_outcomes(request):
    term_id = _resolve_term(request)
    grade_id = request.query_params.get("grade")
    area_id = request.query_params.get("learning_area")
    if not (grade_id and area_id):
        return Response({"detail": "grade and learning_area are required"}, status=400)
    covered_ids = set(LessonRecord.objects.filter(
        term_id=term_id, sub_strand__strand__grade_id=grade_id,
        sub_strand__strand__learning_area_id=area_id
    ).values_list("sub_strand_id", flat=True))
    subs = SubStrand.objects.filter(
        strand__grade_id=grade_id, strand__learning_area_id=area_id
    ).prefetch_related("outcomes")
    out = []
    for ss in subs:
        for o in ss.outcomes.all():
            out.append({"sub_strand": ss.name, "outcome": o.description,
                        "covered": ss.id in covered_ids})
    return Response(out)


def teacher_rows(term_id):
    from django.core.cache import cache
    key = f"teacher_rows:{term_id}"
    cached = cache.get(key)
    if cached is not None:
        return cached
    rows = []
    for t in User.objects.filter(role=User.Role.TEACHER).order_by("first_name"):
        assignments = TeacherAssignment.objects.filter(teacher=t).select_related(
            "grade", "learning_area")
        cov, tot = 0, 0
        for a in assignments:
            st = CoverageStat.objects.filter(
                grade=a.grade, learning_area=a.learning_area,
                stream__isnull=True, term_id=term_id).first()
            if st:
                cov += st.covered_count
                tot += st.total_count
        rows.append({
            "teacher_id": t.id,
            "name": t.get_full_name() or t.username,
            "email": t.email,
            "lessons": LessonRecord.objects.filter(teacher=t, term_id=term_id).count(),
            "schemes_submitted": Scheme.objects.filter(
                teacher=t, term_id=term_id,
                status__in=[Scheme.Status.SUBMITTED, Scheme.Status.APPROVED]).count(),
            "schemes_total": assignments.count(),
            "coverage": round(100 * cov / tot) if tot else 0,
            "areas": [a.learning_area.name for a in assignments],
        })
    cache.set(key, rows, 30)
    return rows


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def teacher_activity(request):
    return Response(teacher_rows(_resolve_term(request)))


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def term_trend(request):
    from django.core.cache import cache
    term_id = _resolve_term(request)
    key = f"term_trend:{term_id}"
    cached = cache.get(key)
    if cached is not None:
        return Response(cached)
    term = Term.objects.filter(id=term_id).first()
    if not term:
        return Response([])
    total = SubStrand.objects.count()
    by_week = defaultdict(set)
    for sub_id, d in LessonRecord.objects.filter(term_id=term_id).values_list("sub_strand_id", "date"):
        wk = min(max(1, ((d - term.start_date).days // 7) + 1), term.total_weeks)
        by_week[wk].add(sub_id)
    cumulative, seen = [], set()
    for wk in range(1, term.total_weeks + 1):
        seen |= by_week.get(wk, set())
        cumulative.append({"week": wk, "percent": round(100 * len(seen) / total) if total else 0})
    cache.set(key, cumulative, 30)
    return Response(cumulative)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def needs_attention(request):
    term_id = _resolve_term(request)
    threshold = int(request.query_params.get("threshold", 50))
    items = []
    for r in grade_rows(term_id):
        if r["percent"] < threshold:
            items.append({"type": "grade", "title": f"{r['grade']} is behind",
                          "detail": f"Coverage at {r['percent']}%.", "severity": "high"})
    for r in area_rows(term_id):
        if r["percent"] < threshold:
            items.append({"type": "learning_area",
                          "title": f"{r['learning_area']} coverage is low",
                          "detail": f"Only {r['percent']}% covered across all grades.",
                          "severity": "medium"})
    return Response(items)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def scheme_progress(request):
    from . import planning
    term_id = _resolve_term(request)
    term = Term.objects.filter(id=term_id).first()
    if not term:
        return Response([])
    week = planning.current_teaching_week(term)
    rows = []
    for s in _grade_level_stats(term_id):
        planned = planning.planned_percent(s.grade_id, s.learning_area_id, term)
        actual = s.percent
        has_scheme = planned is not None
        rows.append({
            "grade": s.grade.name,
            "learning_area": s.learning_area.name,
            "actual_percent": actual,
            "planned_percent": planned if has_scheme else None,
            "has_approved_scheme": has_scheme,
            "on_track": (actual >= planned - 10) if has_scheme else None,
            "week": week,
        })
    rows.sort(key=lambda r: (r["grade"], r["learning_area"]))
    return Response({"week": week, "total_weeks": term.total_weeks, "rows": rows})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def scheme_status(request):
    from .permissions import is_admin
    term_id = _resolve_term(request)
    rows = []
    qs = TeacherAssignment.objects.select_related("teacher", "grade", "learning_area")
    if not is_admin(request.user):
        qs = qs.filter(teacher=request.user)
    for a in qs:
        scheme = Scheme.objects.filter(
            teacher=a.teacher, grade=a.grade, learning_area=a.learning_area,
            term_id=term_id).order_by("-updated_at").first()
        rows.append({
            "teacher": a.teacher.get_full_name() or a.teacher.username,
            "grade": a.grade.name,
            "learning_area": a.learning_area.name,
            "scheme_id": scheme.id if scheme else None,
            "status": scheme.status if scheme else "missing",
            "weeks": scheme.items.count() if scheme else 0,
        })
    rows.sort(key=lambda r: (r["teacher"], r["grade"], r["learning_area"]))
    return Response(rows)


def _teaching_week_of(term, d):
    from .pace import teaching_span
    import math
    elapsed, total = teaching_span(term, d)
    if total <= 0:
        return 1
    return max(1, min(term.total_weeks, math.ceil(term.total_weeks * elapsed / total)))


def records_rows(request, term_id):
    from .permissions import is_admin
    term = Term.objects.filter(id=term_id).first()
    qs = LessonRecord.objects.filter(term_id=term_id).select_related(
        "teacher", "stream__grade", "sub_strand__strand__learning_area", "outcome").order_by("date", "id")
    if not is_admin(request.user):
        qs = qs.filter(teacher=request.user)
    teacher = request.query_params.get("teacher")
    grade = request.query_params.get("grade")
    area = request.query_params.get("learning_area")
    if teacher:
        qs = qs.filter(teacher_id=teacher)
    if grade:
        qs = qs.filter(stream__grade_id=grade)
    if area:
        qs = qs.filter(sub_strand__strand__learning_area_id=area)
    rows = []
    for l in qs:
        rows.append({
            "id": l.id,
            "week": _teaching_week_of(term, l.date) if term else None,
            "date": l.date,
            "teacher": l.teacher.get_full_name() or l.teacher.username,
            "grade": l.stream.grade.name,
            "stream": l.stream.name,
            "learning_area": l.sub_strand.strand.learning_area.name,
            "strand": l.sub_strand.strand.name,
            "sub_strand": l.sub_strand.name,
            "outcome": l.outcome.description if l.outcome else "",
            "remarks": l.remarks,
        })
    return rows


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def records_of_work(request):
    term_id = _resolve_term(request)
    return Response(records_rows(request, term_id))
