from io import BytesIO

from django.http import HttpResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle

from .models import School, Term
from .pace import expected_percent
from .reports import grade_rows, area_rows, teacher_rows, _resolve_term


def _context(request):
    term_id = _resolve_term(request)
    term = Term.objects.filter(id=term_id).first()
    school = School.objects.first()
    return term, school, grade_rows(term_id), area_rows(term_id), \
        expected_percent(term) if term else 0, term_id


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def export_excel(request):
    term, school, grades, areas, expected, term_id = _context(request)
    wb = Workbook()
    head = Font(bold=True, color="FFFFFF")
    fill = PatternFill("solid", fgColor="3A5A40")

    s = wb.active
    s.title = "Summary"
    s["A1"] = (school.name if school else "School")
    s["A1"].font = Font(bold=True, size=14)
    s["A2"] = f"Term: {term}" if term else ""
    s["A3"] = f"Expected pace: {expected}%"
    cov = sum(g["covered"] for g in grades)
    tot = sum(g["total"] for g in grades)
    s["A4"] = f"Overall coverage: {round(100 * cov / tot) if tot else 0}%"

    sg = wb.create_sheet("Grade comparison")
    sg.append(["Grade", "Covered", "Total", "Percent"])
    for c in sg[1]:
        c.font = head
        c.fill = fill
    for g in grades:
        sg.append([g["grade"], g["covered"], g["total"], g["percent"]])

    sa = wb.create_sheet("By learning area")
    sa.append(["Learning area", "Covered", "Total", "Percent"])
    for c in sa[1]:
        c.font = head
        c.fill = fill
    for a in areas:
        sa.append([a["learning_area"], a["covered"], a["total"], a["percent"]])

    st = wb.create_sheet("Teacher activity")
    st.append(["Teacher", "Lessons", "Schemes submitted", "Schemes total", "Coverage %"])
    for c in st[1]:
        c.font = head
        c.fill = fill
    for t in teacher_rows(term_id):
        st.append([t["name"], t["lessons"], t["schemes_submitted"], t["schemes_total"], t["coverage"]])

    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)
    resp = HttpResponse(
        buf.read(),
        content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    resp["Content-Disposition"] = 'attachment; filename="cbc-coverage-report.xlsx"'
    return resp



@api_view(["GET"])
@permission_classes([IsAuthenticated])
def export_pdf(request):
    term, school, grades, areas, expected, term_id = _context(request)
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, topMargin=2 * cm)
    styles = getSampleStyleSheet()
    story = []

    story.append(Paragraph(school.name if school else "School", styles["Title"]))
    sub = []
    if school and school.county:
        sub.append(f"{school.sub_county}, {school.county}".strip(", "))
    if term:
        sub.append(str(term))
    story.append(Paragraph(" &middot; ".join(sub), styles["Normal"]))
    story.append(Spacer(1, 0.4 * cm))

    cov = sum(g["covered"] for g in grades)
    tot = sum(g["total"] for g in grades)
    overall = round(100 * cov / tot) if tot else 0
    story.append(Paragraph(
        f"Overall coverage <b>{overall}%</b> against an expected pace of <b>{expected}%</b>.",
        styles["Normal"]))
    story.append(Spacer(1, 0.5 * cm))

    def table(title, header, rows):
        story.append(Paragraph(title, styles["Heading2"]))
        data = [header] + rows
        t = Table(data, hAlign="LEFT")
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#3A5A40")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#DDDDDD")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F4F2EC")]),
        ]))
        story.append(t)
        story.append(Spacer(1, 0.5 * cm))

    table("Coverage by grade", ["Grade", "Covered", "Total", "%"],
          [[g["grade"], g["covered"], g["total"], f"{g['percent']}%"] for g in grades])
    table("Coverage by learning area", ["Learning area", "Covered", "Total", "%"],
          [[a["learning_area"], a["covered"], a["total"], f"{a['percent']}%"] for a in areas])
    table("Teacher activity", ["Teacher", "Lessons", "Schemes", "Coverage"],
          [[t["name"], t["lessons"], f"{t['schemes_submitted']}/{t['schemes_total']}",
            f"{t['coverage']}%"] for t in teacher_rows(term_id)])

    doc.build(story)
    buf.seek(0)
    resp = HttpResponse(buf.read(), content_type="application/pdf")
    resp["Content-Disposition"] = 'attachment; filename="cbc-coverage-report.pdf"'
    return resp


from reportlab.lib.pagesizes import landscape
from reportlab.lib.enums import TA_LEFT
from .models import Scheme, LessonRecord


def _para(text, style):
    from reportlab.platypus import Paragraph
    return Paragraph(str(text or ""), style)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def export_scheme_pdf(request, scheme_id):
    from .permissions import is_admin
    scheme = Scheme.objects.select_related(
        "teacher", "grade", "learning_area", "term").prefetch_related(
        "items__sub_strand__strand", "items__learning_outcome").filter(id=scheme_id).first()
    if not scheme:
        return HttpResponse(status=404)
    if not is_admin(request.user) and scheme.teacher_id != request.user.id:
        return HttpResponse(status=403)

    school = School.objects.first()
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=landscape(A4), topMargin=1 * cm,
                            bottomMargin=1 * cm, leftMargin=1 * cm, rightMargin=1 * cm)
    styles = getSampleStyleSheet()
    cell = styles["BodyText"].clone("cell")
    cell.fontSize = 7
    cell.leading = 9
    head = styles["BodyText"].clone("head")
    head.fontSize = 7
    head.leading = 9
    head.textColor = colors.white

    el = []
    el.append(Paragraph(f"<b>{school.name if school else 'School'}</b>", styles["Title"]))
    el.append(Paragraph("SCHEME OF WORK", styles["Heading2"]))
    el.append(Paragraph(
        f"{scheme.grade.name} &nbsp; | &nbsp; {scheme.learning_area.name} &nbsp; | &nbsp; "
        f"{scheme.term} &nbsp; | &nbsp; Teacher: {scheme.teacher.get_full_name() or scheme.teacher.username} "
        f"&nbsp; | &nbsp; Status: {scheme.get_status_display()}", styles["Normal"]))
    el.append(Spacer(1, 0.3 * cm))

    cols = ["Wk", "Lsn", "Strand", "Sub-strand", "Specific learning outcomes",
            "Key inquiry question", "Learning experiences", "Resources", "Assessment", "Reflection"]
    data = [[_para(c, head) for c in cols]]
    for it in scheme.items.all():
        data.append([
            _para(it.week_number, cell), _para(it.lesson_number, cell),
            _para(it.sub_strand.strand.name, cell), _para(it.sub_strand.name, cell),
            _para(it.learning_outcome.description if it.learning_outcome else "", cell),
            _para(it.key_inquiry_question, cell), _para(it.learning_experiences, cell),
            _para(it.learning_resources, cell), _para(it.assessment, cell),
            _para(it.reflection, cell),
        ])
    if len(data) == 1:
        data.append([_para("No weeks added.", cell)] + [_para("", cell)] * 9)

    widths = [1, 1, 2.4, 2.6, 4.2, 3.4, 4.6, 2.6, 2.6, 2.6]
    total_w = 27.7
    table = Table(data, colWidths=[w / total_w * 27.7 * cm for w in widths], repeatRows=1)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#3A5A40")),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#888888")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F3F1EA")]),
    ]))
    el.append(table)

    doc.build(el)
    buf.seek(0)
    resp = HttpResponse(buf.getvalue(), content_type="application/pdf")
    resp["Content-Disposition"] = f'attachment; filename="scheme_{scheme.grade.name}_{scheme.learning_area.name}.pdf"'.replace(" ", "_")
    return resp


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def export_records_pdf(request):
    from .reports import records_rows, _resolve_term as _rt
    from .models import TermRecordSignOff
    from .permissions import is_admin
    term_id = _rt(request)
    term = Term.objects.filter(id=term_id).first()
    school = School.objects.first()
    rows = records_rows(request, term_id)

    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=landscape(A4), topMargin=1 * cm,
                            bottomMargin=1 * cm, leftMargin=1 * cm, rightMargin=1 * cm)
    styles = getSampleStyleSheet()
    cell = styles["BodyText"].clone("rcell")
    cell.fontSize = 7
    cell.leading = 9
    head = styles["BodyText"].clone("rhead")
    head.fontSize = 7
    head.textColor = colors.white

    teacher_name = rows[0]["teacher"] if rows else ""
    el = [Paragraph(f"<b>{school.name if school else 'School'}</b>", styles["Title"]),
          Paragraph("RECORD OF WORK COVERED", styles["Heading2"]),
          Paragraph(f"{term} &nbsp; | &nbsp; Teacher: {teacher_name}" if term else f"Teacher: {teacher_name}", styles["Normal"]),
          Spacer(1, 0.3 * cm)]
    cols = ["Wk", "Date", "Grade", "Stream", "Learning area", "Strand", "Sub-strand", "Remarks"]
    data = [[_para(c, head) for c in cols]]
    for r in rows:
        data.append([_para(r["week"], cell), _para(r["date"], cell),
                     _para(r["grade"], cell), _para(r["stream"], cell), _para(r["learning_area"], cell),
                     _para(r["strand"], cell), _para(r["sub_strand"], cell), _para(r["remarks"], cell)])
    if len(data) == 1:
        data.append([_para("No lessons recorded.", cell)] + [_para("", cell)] * 7)
    table = Table(data, colWidths=[1.2*cm, 2.2*cm, 2.2*cm, 1.8*cm, 3.4*cm, 4.5*cm, 5.5*cm, 5.4*cm], repeatRows=1)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#3A5A40")),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#888888")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F3F1EA")]),
    ]))
    el.append(table)
    el.append(Spacer(1, 1 * cm))

    # Signature section (term-level sign-off, not tied to a single scheme)
    import base64
    from reportlab.platypus import Image as RLImage

    teacher_id = request.query_params.get("teacher")
    if not teacher_id and not is_admin(request.user):
        teacher_id = request.user.id

    signoff = None
    if teacher_id:
        signoff = TermRecordSignOff.objects.filter(
            teacher_id=teacher_id, term_id=term_id).first()

    def sig_cell(label, sig_data, signed_at, name):
        content = []
        content.append(Paragraph(f"<b>{label}</b>", styles["Normal"]))
        if sig_data:
            try:
                img_data = sig_data.split(",")[1] if "," in sig_data else sig_data
                img_bytes = base64.b64decode(img_data)
                img_buf = BytesIO(img_bytes)
                img = RLImage(img_buf, width=6*cm, height=2*cm)
                content.append(img)
            except Exception:
                content.append(Paragraph("_" * 40, styles["Normal"]))
        else:
            content.append(Spacer(1, 1.5*cm))
            content.append(Paragraph("_" * 40, styles["Normal"]))
            content.append(Paragraph("Not yet signed", styles["Normal"]))
        content.append(Paragraph(name or "", styles["Normal"]))
        if signed_at:
            content.append(Paragraph(
                f"Signed: {signed_at.strftime('%d %b %Y')}", styles["Normal"]))
        return content

    sig_table_data = [[
        sig_cell("Teacher's Signature",
                 signoff.teacher_signature if signoff else "",
                 signoff.teacher_signed_at if signoff else None,
                 teacher_name),
        sig_cell("Head Teacher's Signature",
                 signoff.headteacher_signature if signoff else "",
                 signoff.headteacher_signed_at if signoff else None,
                 school.head_teacher if school else ""),
    ]]
    sig_table = Table(sig_table_data, colWidths=[14*cm, 14*cm])
    sig_table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BOX", (0, 0), (0, 0), 0.5, colors.HexColor("#CCCCCC")),
        ("BOX", (1, 0), (1, 0), 0.5, colors.HexColor("#CCCCCC")),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    el.append(sig_table)

    doc.build(el)
    buf.seek(0)
    resp = HttpResponse(buf.getvalue(), content_type="application/pdf")
    resp["Content-Disposition"] = 'attachment; filename="records-of-work.pdf"'
    return resp