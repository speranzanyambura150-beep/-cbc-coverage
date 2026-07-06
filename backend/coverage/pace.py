from datetime import date, timedelta


def _overlap_days(a_start, a_end, b_start, b_end):
    lo = max(a_start, b_start)
    hi = min(a_end, b_end)
    return max(0, (hi - lo).days + 1)


def teaching_span(term, as_of=None):
    """Return (teaching_days_elapsed, total_teaching_days), excluding breaks."""
    as_of = as_of or date.today()
    breaks = list(term.breaks.all())

    def teaching_days(start, end):
        if end < start:
            return 0
        total = (end - start).days + 1
        for b in breaks:
            total -= _overlap_days(start, end, b.start_date, b.end_date)
        return max(0, total)

    total = teaching_days(term.start_date, term.end_date)
    if as_of <= term.start_date:
        elapsed = 0
    elif as_of >= term.end_date:
        elapsed = total
    else:
        elapsed = teaching_days(term.start_date, as_of)
    return elapsed, total


def expected_percent(term, as_of=None):
    elapsed, total = teaching_span(term, as_of)
    if total <= 0:
        return 0
    return round(100 * elapsed / total)


def projected_finish(term, covered, total, as_of=None):
    """Date when remaining sub-strands finish at the current rate, or None."""
    as_of = as_of or date.today()
    elapsed_days, _ = teaching_span(term, as_of)
    if covered <= 0 or elapsed_days <= 0 or covered >= total:
        return None
    rate_per_day = covered / elapsed_days
    remaining = total - covered
    days_needed = remaining / rate_per_day
    return as_of + timedelta(days=round(days_needed))
