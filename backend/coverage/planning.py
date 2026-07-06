from datetime import date
import math

from . import pace
from .models import Scheme, SchemeItem
from .services import _total_sub_strands


def current_teaching_week(term, as_of=None):
    as_of = as_of or date.today()
    elapsed, total = pace.teaching_span(term, as_of)
    if total <= 0:
        return 0
    week = math.ceil(term.total_weeks * elapsed / total)
    return max(0, min(term.total_weeks, week))


def approved_scheme(grade_id, area_id, term_id):
    return (Scheme.objects.filter(
        grade_id=grade_id, learning_area_id=area_id, term_id=term_id,
        status=Scheme.Status.APPROVED).order_by("-updated_at").first())


def planned_percent(grade_id, area_id, term, as_of=None):
    """Percent of sub-strands the approved scheme planned to cover by now.

    Returns None when there is no approved scheme (caller falls back to the
    linear pace estimate).
    """
    scheme = approved_scheme(grade_id, area_id, term.id)
    if not scheme:
        return None
    total = _total_sub_strands(grade_id, area_id)
    if total <= 0:
        return 0
    week = current_teaching_week(term, as_of)
    planned = (SchemeItem.objects.filter(scheme=scheme, week_number__lte=week)
               .values("sub_strand_id").distinct().count())
    return round(100 * planned / total)


def expected_percent(grade_id, area_id, term, as_of=None):
    """Plan-aware expected coverage: the approved scheme if present, else linear."""
    p = planned_percent(grade_id, area_id, term, as_of)
    if p is not None:
        return p, "scheme"
    return pace.expected_percent(term, as_of), "linear"
