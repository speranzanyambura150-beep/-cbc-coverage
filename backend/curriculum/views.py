from rest_framework import viewsets

from coverage.permissions import IsAdminOrReadOnly
from .models import Grade, LearningArea, Strand, SubStrand, LearningOutcome
from .serializers import (
    GradeSerializer, LearningAreaSerializer, StrandSerializer,
    SubStrandSerializer, LearningOutcomeSerializer,
)


class GradeViewSet(viewsets.ModelViewSet):
    queryset = Grade.objects.all()
    serializer_class = GradeSerializer
    permission_classes = [IsAdminOrReadOnly]


class LearningAreaViewSet(viewsets.ModelViewSet):
    queryset = LearningArea.objects.all()
    serializer_class = LearningAreaSerializer
    permission_classes = [IsAdminOrReadOnly]


class StrandViewSet(viewsets.ModelViewSet):
    serializer_class = StrandSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = Strand.objects.select_related("learning_area", "grade").prefetch_related(
            "sub_strands__outcomes").order_by("id")
        grade = self.request.query_params.get("grade")
        area = self.request.query_params.get("learning_area")
        if grade:
            qs = qs.filter(grade_id=grade)
        if area:
            qs = qs.filter(learning_area_id=area)
        return qs


class SubStrandViewSet(viewsets.ModelViewSet):
    serializer_class = SubStrandSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = SubStrand.objects.select_related("strand").prefetch_related("outcomes").order_by("id")
        strand = self.request.query_params.get("strand")
        if strand:
            qs = qs.filter(strand_id=strand)
        return qs


class LearningOutcomeViewSet(viewsets.ModelViewSet):
    serializer_class = LearningOutcomeSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = LearningOutcome.objects.select_related("sub_strand").order_by("id")
        sub = self.request.query_params.get("sub_strand")
        if sub:
            qs = qs.filter(sub_strand_id=sub)
        return qs
