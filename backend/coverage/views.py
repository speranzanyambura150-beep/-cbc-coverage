from django.db.models import Count, Prefetch, Q
from rest_framework import viewsets
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.utils import timezone

from accounts.models import User
from accounts.serializers import SchoolAdminCreateSerializer

from .models import (
    School, Term, TermBreak, Stream, TeacherAssignment, Scheme, SchemeItem,
    LessonRecord, TermRecordSignOff, CoverageStat, Alert,
)
from .permissions import (
    is_admin, is_super_admin, get_school, scope_to_school, IsAdminOrReadOnly, IsSuperAdmin,
)
from .serializers import (
    SchoolSerializer, SchoolManageSerializer, SchoolCreateSerializer,
    SchoolAdminBriefSerializer, TermSerializer, TermBreakSerializer, StreamSerializer,
    TeacherAssignmentSerializer, SchemeSerializer, SchemeItemSerializer,
    LessonRecordSerializer, TermRecordSignOffSerializer, CoverageStatSerializer, AlertSerializer,
)


class SchoolViewSet(viewsets.ModelViewSet):
    """
    Super admin: list / add / edit schools and add school admins.
    Everyone signed in: GET/PATCH /schools/current/ for their own school profile.
    Schools are never deleted (that would orphan all their data): deactivate instead.
    """
    queryset = School.objects.all()
    serializer_class = SchoolManageSerializer
    http_method_names = ["get", "post", "put", "patch", "head", "options"]

    def get_permissions(self):
        if self.action == "current":
            return [IsAuthenticated()]
        return [IsSuperAdmin()]

    def get_queryset(self):
        return (
            School.objects.annotate(
                teachers_count=Count("users", filter=Q(users__role="teacher"), distinct=True),
                admins_count=Count("users", filter=Q(users__role="admin"), distinct=True),
                lessons_count=Count("users__lessons", distinct=True),
                schemes_count=Count("users__schemes", distinct=True),
            )
            .prefetch_related(Prefetch(
                "users", queryset=User.objects.filter(role="admin").order_by("id"),
                to_attr="admin_users"))
            .order_by("name")
        )

    def create(self, request, *args, **kwargs):
        ser = SchoolCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        school = ser.save()
        data = SchoolManageSerializer(self.get_queryset().get(pk=school.pk)).data
        return Response(data, status=201)

    @action(detail=True, methods=["post"])
    def admins(self, request, pk=None):
        """Add another school admin to this school. Body: first_name, last_name, email, password."""
        school = self.get_object()
        ser = SchoolAdminCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        admin = ser.save(school=school)
        return Response(SchoolAdminBriefSerializer(admin).data, status=201)

    @action(detail=False, methods=["get", "put", "patch"])
    def current(self, request):
        school = get_school(request)
        if school is None:
            msg = ("Open a school first." if is_super_admin(request.user)
                   else "Your account is not linked to a school.")
            return Response({"detail": msg}, status=404)
        if request.method in ("PUT", "PATCH"):
            if not is_admin(request.user):
                return Response(status=403)
            ser = SchoolSerializer(school, data=request.data, partial=True)
            ser.is_valid(raise_exception=True)
            ser.save()
            return Response(ser.data)
        return Response(SchoolSerializer(school).data)


class TermBreakViewSet(viewsets.ModelViewSet):
    queryset = TermBreak.objects.select_related("term")
    serializer_class = TermBreakSerializer
    permission_classes = [IsAdminOrReadOnly]


class TermViewSet(viewsets.ModelViewSet):
    queryset = Term.objects.all()
    serializer_class = TermSerializer
    permission_classes = [IsAdminOrReadOnly]


class StreamViewSet(viewsets.ModelViewSet):
    queryset = Stream.objects.select_related("grade")
    serializer_class = StreamSerializer
    permission_classes = [IsAdminOrReadOnly]


class TeacherAssignmentViewSet(viewsets.ModelViewSet):
    serializer_class = TeacherAssignmentSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = TeacherAssignment.objects.select_related("teacher", "learning_area", "grade").order_by("id")
        qs = scope_to_school(qs, self.request, "teacher__school")
        if is_admin(self.request.user):
            return qs
        return qs.filter(teacher=self.request.user)


class SchemeViewSet(viewsets.ModelViewSet):
    serializer_class = SchemeSerializer

    def get_queryset(self):
        qs = Scheme.objects.select_related(
            "learning_area", "grade", "term", "teacher", "reviewed_by"
        ).prefetch_related("items__sub_strand__strand").order_by("-updated_at")
        term = self.request.query_params.get("term")
        status_f = self.request.query_params.get("status")
        if term:
            qs = qs.filter(term_id=term)
        if status_f:
            qs = qs.filter(status=status_f)
        qs = scope_to_school(qs, self.request, "teacher__school")
        if is_admin(self.request.user):
            return qs
        return qs.filter(teacher=self.request.user)

    def perform_create(self, serializer):
        serializer.save(teacher=self.request.user, status=Scheme.Status.DRAFT)

    def _guard_owner_editable(self, scheme):
        if not is_admin(self.request.user) and scheme.teacher_id != self.request.user.id:
            return Response({"detail": "Not your scheme."}, status=403)
        if not scheme.editable:
            return Response({"detail": "Scheme is locked. It must be returned before editing."}, status=400)
        return None

    def update(self, request, *args, **kwargs):
        guard = self._guard_owner_editable(self.get_object())
        if guard:
            return guard
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        scheme = self.get_object()
        if not is_admin(request.user) and scheme.teacher_id != request.user.id:
            return Response({"detail": "Not your scheme."}, status=403)
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=["post"])
    def submit(self, request, pk=None):
        scheme = self.get_object()
        if scheme.teacher_id != request.user.id and not is_admin(request.user):
            return Response({"detail": "Not your scheme."}, status=403)
        if not scheme.items.exists():
            return Response({"detail": "Add at least one week before submitting."}, status=400)
        scheme.status = Scheme.Status.SUBMITTED
        scheme.save(update_fields=["status", "updated_at"])
        return Response(SchemeSerializer(scheme, context={"request": request}).data)

    @action(detail=True, methods=["post"])
    def recall(self, request, pk=None):
        scheme = self.get_object()
        if scheme.teacher_id != request.user.id and not is_admin(request.user):
            return Response({"detail": "Not your scheme."}, status=403)
        if scheme.status not in (Scheme.Status.SUBMITTED, Scheme.Status.APPROVED):
            return Response({"detail": "Only submitted or approved schemes can be recalled."}, status=400)
        scheme.status = Scheme.Status.DRAFT
        scheme.reviewed_by = None
        scheme.reviewed_at = None
        scheme.review_note = ""
        scheme.save()
        return Response(SchemeSerializer(scheme, context={"request": request}).data)

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        if not is_admin(request.user):
            return Response(status=403)
        scheme = self.get_object()
        scheme.status = Scheme.Status.APPROVED
        scheme.reviewed_by = request.user
        scheme.reviewed_at = timezone.now()
        scheme.review_note = request.data.get("note", "")
        scheme.save()
        return Response(SchemeSerializer(scheme, context={"request": request}).data)

    @action(detail=True, methods=["post"])
    def review_return(self, request, pk=None):
        if not is_admin(request.user):
            return Response(status=403)
        scheme = self.get_object()
        scheme.status = Scheme.Status.RETURNED
        scheme.reviewed_by = request.user
        scheme.reviewed_at = timezone.now()
        scheme.review_note = request.data.get("note", "")
        scheme.save()
        return Response(SchemeSerializer(scheme, context={"request": request}).data)


class SchemeItemViewSet(viewsets.ModelViewSet):
    serializer_class = SchemeItemSerializer

    def get_queryset(self):
        qs = SchemeItem.objects.select_related("scheme", "sub_strand__strand").order_by(
            "week_number", "lesson_number", "id")
        scheme = self.request.query_params.get("scheme")
        if scheme:
            qs = qs.filter(scheme_id=scheme)
        qs = scope_to_school(qs, self.request, "scheme__teacher__school")
        if is_admin(self.request.user):
            return qs
        return qs.filter(scheme__teacher=self.request.user)

    def _check(self, scheme):
        if scheme.teacher_id != self.request.user.id and not is_admin(self.request.user):
            return Response({"detail": "Not your scheme."}, status=403)
        if not scheme.editable:
            return Response({"detail": "Scheme is locked."}, status=400)
        return None

    def perform_create(self, serializer):
        serializer.save()

    def create(self, request, *args, **kwargs):
        ser = self.get_serializer(data=request.data)
        ser.is_valid(raise_exception=True)
        guard = self._check(ser.validated_data["scheme"])
        if guard:
            return guard
        self.perform_create(ser)
        return Response(ser.data, status=201)

    def update(self, request, *args, **kwargs):
        guard = self._check(self.get_object().scheme)
        if guard:
            return guard
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        guard = self._check(self.get_object().scheme)
        if guard:
            return guard
        return super().destroy(request, *args, **kwargs)


class LessonRecordViewSet(viewsets.ModelViewSet):
    serializer_class = LessonRecordSerializer

    def get_queryset(self):
        qs = LessonRecord.objects.select_related("stream", "sub_strand__strand", "term").order_by("-date", "-id")
        qs = scope_to_school(qs, self.request, "teacher__school")
        if is_admin(self.request.user):
            return qs
        return qs.filter(teacher=self.request.user)

    def perform_create(self, serializer):
        from django.db import transaction
        with transaction.atomic():
            serializer.save(teacher=self.request.user)


class TermRecordSignOffViewSet(viewsets.ModelViewSet):
    """One sign-off per teacher per term, for the 'Record of Work' report."""
    serializer_class = TermRecordSignOffSerializer

    def get_queryset(self):
        qs = TermRecordSignOff.objects.select_related("teacher", "term", "reviewed_by").order_by("-updated_at")
        term = self.request.query_params.get("term")
        if term:
            qs = qs.filter(term_id=term)
        qs = scope_to_school(qs, self.request, "teacher__school")
        if is_admin(self.request.user):
            return qs
        return qs.filter(teacher=self.request.user)

    @action(detail=False, methods=["get"])
    def mine(self, request):
        """Get (or create) the current user's sign-off for a given term. Expects ?term=<id>"""
        term_id = request.query_params.get("term")
        if not term_id:
            return Response({"detail": "term is required."}, status=400)
        obj, _ = TermRecordSignOff.objects.get_or_create(teacher=request.user, term_id=term_id)
        return Response(TermRecordSignOffSerializer(obj, context={"request": request}).data)

    @action(detail=False, methods=["get"])
    def for_teacher(self, request):
        """Admin: get (or create) a specific teacher's sign-off for a term. Expects ?term=<id>&teacher=<id>"""
        if not is_admin(request.user):
            return Response({"detail": "Only an admin can view another teacher's sign-off."}, status=403)
        term_id = request.query_params.get("term")
        teacher_id = request.query_params.get("teacher")
        if not term_id or not teacher_id:
            return Response({"detail": "term and teacher are required."}, status=400)
        if not scope_to_school(User.objects.filter(pk=teacher_id), request, "school").exists():
            return Response({"detail": "Teacher not found in this school."}, status=404)
        obj, _ = TermRecordSignOff.objects.get_or_create(teacher_id=teacher_id, term_id=term_id)
        return Response(TermRecordSignOffSerializer(obj, context={"request": request}).data)

    def _guard_owner(self, obj):
        if not is_admin(self.request.user) and obj.teacher_id != self.request.user.id:
            return Response({"detail": "Not your record."}, status=403)
        return None

    @action(detail=True, methods=["post"])
    def submit(self, request, pk=None):
        obj = self.get_object()
        guard = self._guard_owner(obj)
        if guard:
            return guard
        obj.status = TermRecordSignOff.Status.SUBMITTED
        obj.save(update_fields=["status", "updated_at"])
        return Response(TermRecordSignOffSerializer(obj, context={"request": request}).data)

    @action(detail=True, methods=["post"])
    def recall(self, request, pk=None):
        obj = self.get_object()
        guard = self._guard_owner(obj)
        if guard:
            return guard
        if obj.status not in (TermRecordSignOff.Status.SUBMITTED, TermRecordSignOff.Status.APPROVED):
            return Response({"detail": "Only submitted or approved records can be recalled."}, status=400)
        obj.status = TermRecordSignOff.Status.DRAFT
        obj.reviewed_by = None
        obj.reviewed_at = None
        # Headteacher sign-off no longer applies once the record is reopened.
        obj.headteacher_signature = ""
        obj.headteacher_signed_at = None
        obj.save()
        return Response(TermRecordSignOffSerializer(obj, context={"request": request}).data)

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        if not is_admin(request.user):
            return Response(status=403)
        obj = self.get_object()
        obj.status = TermRecordSignOff.Status.APPROVED
        obj.reviewed_by = request.user
        obj.reviewed_at = timezone.now()
        obj.save()
        return Response(TermRecordSignOffSerializer(obj, context={"request": request}).data)

    @action(detail=True, methods=["post"])
    def sign_teacher(self, request, pk=None):
        """Teacher signs their own term record. Expects {"signature": "data:image/png;base64,..."}"""
        obj = self.get_object()
        if obj.teacher_id != request.user.id:
            return Response({"detail": "Only this record's teacher can sign here."}, status=403)
        signature = request.data.get("signature")
        if not signature:
            return Response({"detail": "signature is required."}, status=400)
        obj.teacher_signature = signature
        obj.teacher_signed_at = timezone.now()
        obj.save(update_fields=["teacher_signature", "teacher_signed_at"])
        return Response(TermRecordSignOffSerializer(obj, context={"request": request}).data)

    @action(detail=True, methods=["post"])
    def sign_headteacher(self, request, pk=None):
        """Admin/headteacher signs a term record (anytime, no approval gate). Expects {"signature": "data:image/png;base64,..."}"""
        if not is_admin(request.user):
            return Response({"detail": "Only an admin can sign as headteacher."}, status=403)
        obj = self.get_object()
        signature = request.data.get("signature")
        if not signature:
            return Response({"detail": "signature is required."}, status=400)
        obj.headteacher_signature = signature
        obj.headteacher_signed_at = timezone.now()
        obj.save(update_fields=["headteacher_signature", "headteacher_signed_at"])
        return Response(TermRecordSignOffSerializer(obj, context={"request": request}).data)


class CoverageStatViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CoverageStatSerializer

    def get_queryset(self):
        qs = CoverageStat.objects.select_related("grade", "stream", "learning_area", "term").order_by("grade_id", "learning_area_id")
        grade = self.request.query_params.get("grade")
        area = self.request.query_params.get("learning_area")
        term = self.request.query_params.get("term")
        grade_level = self.request.query_params.get("grade_level")
        if grade:
            qs = qs.filter(grade_id=grade)
        if area:
            qs = qs.filter(learning_area_id=area)
        if term:
            qs = qs.filter(term_id=term)
        if grade_level == "true":
            qs = qs.filter(stream__isnull=True)
        return qs


class AlertViewSet(viewsets.ModelViewSet):
    queryset = Alert.objects.select_related("term", "grade", "learning_area", "teacher")
    serializer_class = AlertSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = self.queryset
        if self.request.query_params.get("resolved") == "false":
            qs = qs.filter(resolved=False)
        return qs

    @action(detail=False, methods=["post"])
    def regenerate(self, request):
        from .models import Term
        from .alerts import generate_alerts
        term_id = request.data.get("term") or request.query_params.get("term")
        term = Term.objects.get(id=term_id) if term_id else Term.objects.first()
        n = generate_alerts(term)
        return Response({"generated": n})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def overview(request):
    from .pace import expected_percent
    stats = CoverageStat.objects.filter(stream__isnull=True)
    total = sum(s.total_count for s in stats)
    covered = sum(s.covered_count for s in stats)
    actual = round(100 * covered / total) if total else 0
    term = Term.objects.first()
    expected = expected_percent(term) if term else 0
    return Response({
        "overall_coverage": actual,
        "expected_coverage": expected,
        "behind_by": max(0, expected - actual),
        "sub_strands_covered": covered,
        "sub_strands_total": total,
        "lessons_recorded": scope_to_school(LessonRecord.objects.all(), request, "teacher__school").count(),
        "active_teachers": scope_to_school(
            User.objects.filter(role="teacher"), request, "school").count(),
        "alerts": Alert.objects.filter(resolved=False).count(),
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def teacher_dashboard(request):
    user = request.user
    term_id = request.query_params.get("term")
    assignments = TeacherAssignment.objects.filter(
        teacher=user).select_related("learning_area", "grade")

    rows = []
    for a in assignments:
        stat = CoverageStat.objects.filter(
            grade=a.grade, learning_area=a.learning_area, stream__isnull=True,
            term_id=term_id if term_id else None).first() if term_id else \
            CoverageStat.objects.filter(
                grade=a.grade, learning_area=a.learning_area, stream__isnull=True).first()
        lessons = LessonRecord.objects.filter(
            teacher=user, sub_strand__strand__grade=a.grade,
            sub_strand__strand__learning_area=a.learning_area)
        if term_id:
            lessons = lessons.filter(term_id=term_id)
        scheme = Scheme.objects.filter(
            teacher=user, grade=a.grade, learning_area=a.learning_area)
        if term_id:
            scheme = scheme.filter(term_id=term_id)
        scheme = scheme.order_by("-updated_at").first()
        rows.append({
            "assignment_id": a.id,
            "learning_area": a.learning_area.name,
            "grade": a.grade.name,
            "covered_count": stat.covered_count if stat else 0,
            "total_count": stat.total_count if stat else 0,
            "percent": stat.percent if stat else 0,
            "lessons": lessons.count(),
            "scheme_id": scheme.id if scheme else None,
            "scheme_status": scheme.status if scheme else "none",
        })
    return Response({"name": user.get_full_name() or user.username, "assignments": rows})
