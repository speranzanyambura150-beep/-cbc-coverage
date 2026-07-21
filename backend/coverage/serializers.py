from rest_framework import serializers

from curriculum.models import SubStrand
from .models import (
    School, Term, TermBreak, Stream, TeacherAssignment, Scheme, SchemeItem,
    LessonRecord, TermRecordSignOff, CoverageStat, Alert,
)


class SchoolSerializer(serializers.ModelSerializer):
    class Meta:
        model = School
        fields = ["id", "name", "county", "sub_county", "head_teacher"]


class TermBreakSerializer(serializers.ModelSerializer):
    class Meta:
        model = TermBreak
        fields = ["id", "term", "name", "start_date", "end_date"]


class TermSerializer(serializers.ModelSerializer):
    breaks = TermBreakSerializer(many=True, read_only=True)

    class Meta:
        model = Term
        fields = ["id", "name", "year", "start_date", "end_date", "total_weeks", "breaks"]


class StreamSerializer(serializers.ModelSerializer):
    class Meta:
        model = Stream
        fields = ["id", "grade", "name"]


class TeacherAssignmentSerializer(serializers.ModelSerializer):
    learning_area_name = serializers.CharField(source="learning_area.name", read_only=True)
    grade_name = serializers.CharField(source="grade.name", read_only=True)

    class Meta:
        model = TeacherAssignment
        fields = ["id", "teacher", "learning_area", "learning_area_name", "grade", "grade_name"]

    def validate(self, attrs):
        teacher = attrs.get("teacher")
        areas = set(TeacherAssignment.objects.filter(teacher=teacher)
                    .exclude(id=self.instance.id if self.instance else None)
                    .values_list("learning_area_id", flat=True))
        areas.add(attrs["learning_area"].id)
        if len(areas) > 3:
            raise serializers.ValidationError("A teacher can be assigned at most 3 learning areas.")
        return attrs

class SchemeItemSerializer(serializers.ModelSerializer):
    sub_strand_name = serializers.CharField(source="sub_strand.name", read_only=True)
    strand_name = serializers.CharField(source="sub_strand.strand.name", read_only=True)
    learning_outcome_description = serializers.CharField(
        source="learning_outcome.description", read_only=True, default=None)

    class Meta:
        model = SchemeItem
        fields = ["id", "scheme", "week_number", "lesson_number", "sub_strand",
                  "sub_strand_name", "strand_name", "learning_outcome",
                  "learning_outcome_description",
                  "key_inquiry_question", "learning_experiences", "learning_resources",
                  "assessment", "reflection"]

    def validate(self, attrs):
        scheme = attrs.get("scheme") or getattr(self.instance, "scheme", None)
        sub = attrs.get("sub_strand") or getattr(self.instance, "sub_strand", None)
        if scheme and sub and sub.strand.grade_id != scheme.grade_id:
            raise serializers.ValidationError("Sub-strand does not belong to the scheme's grade.")
        if scheme and sub and sub.strand.learning_area_id != scheme.learning_area_id:
            raise serializers.ValidationError("Sub-strand does not belong to the scheme's learning area.")
        return attrs


class SchemeSerializer(serializers.ModelSerializer):
    items = SchemeItemSerializer(many=True, read_only=True)
    learning_area_name = serializers.CharField(source="learning_area.name", read_only=True)
    grade_name = serializers.CharField(source="grade.name", read_only=True)
    term_name = serializers.CharField(source="term.__str__", read_only=True)
    teacher_name = serializers.SerializerMethodField()
    reviewed_by_name = serializers.SerializerMethodField()
    item_count = serializers.IntegerField(source="items.count", read_only=True)

    class Meta:
        model = Scheme
        fields = ["id", "teacher", "teacher_name", "learning_area", "learning_area_name",
                  "grade", "grade_name", "term", "term_name", "status", "review_note",
                  "reviewed_by", "reviewed_by_name", "reviewed_at", "items", "item_count",
                  "created_at", "updated_at"]
        read_only_fields = ["teacher", "status", "reviewed_by", "reviewed_at",
                            "review_note", "created_at", "updated_at"]

    def get_teacher_name(self, obj):
        if not obj.teacher:
            return "Unassigned"
        return obj.teacher.get_full_name() or obj.teacher.username

    def get_reviewed_by_name(self, obj):
        if not obj.reviewed_by:
            return None
        return obj.reviewed_by.get_full_name() or obj.reviewed_by.username

    def validate(self, attrs):
        request = self.context["request"]
        user = request.user
        grade = attrs.get("grade")
        area = attrs.get("learning_area")
        term = attrs.get("term")
        if getattr(user, "role", None) != "admin":
            if grade and area and not TeacherAssignment.objects.filter(
                    teacher=user, grade=grade, learning_area=area).exists():
                raise serializers.ValidationError("You are not assigned to this learning area and grade.")
        if self.instance is None and grade and area and term:
            teacher = user
            if Scheme.objects.filter(teacher=teacher, grade=grade, learning_area=area, term=term).exists():
                raise serializers.ValidationError("You already have a scheme for this grade, learning area and term.")
        return attrs


class LessonRecordSerializer(serializers.ModelSerializer):
    sub_strand_name = serializers.CharField(source="sub_strand.name", read_only=True)
    strand_name = serializers.CharField(source="sub_strand.strand.name", read_only=True)

    class Meta:
        model = LessonRecord
        fields = ["id", "teacher", "stream", "sub_strand", "sub_strand_name",
                  "strand_name", "outcome", "scheme_item", "term", "date", "remarks"]
        read_only_fields = ["teacher"]

    def validate(self, attrs):
        request = self.context["request"]
        user = request.user
        if getattr(user, "role", None) == "admin":
            return attrs
        sub = attrs["sub_strand"]
        stream = attrs["stream"]
        grade_id = sub.strand.grade_id
        area_id = sub.strand.learning_area_id
        if stream.grade_id != grade_id:
            raise serializers.ValidationError("Stream grade does not match the sub-strand grade.")
        assigned = TeacherAssignment.objects.filter(
            teacher=user, grade_id=grade_id, learning_area_id=area_id).exists()
        if not assigned:
            raise serializers.ValidationError("You are not assigned to this learning area and grade.")
        return attrs


class TermRecordSignOffSerializer(serializers.ModelSerializer):
    term_name = serializers.CharField(source="term.__str__", read_only=True)
    teacher_name = serializers.SerializerMethodField()
    reviewed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = TermRecordSignOff
        fields = ["id", "teacher", "teacher_name", "term", "term_name", "status",
                  "reviewed_by", "reviewed_by_name", "reviewed_at",
                  "created_at", "updated_at",
                  "teacher_signature", "teacher_signed_at",
                  "headteacher_signature", "headteacher_signed_at"]
        read_only_fields = ["teacher", "status", "reviewed_by", "reviewed_at",
                            "created_at", "updated_at",
                            "teacher_signature", "teacher_signed_at",
                            "headteacher_signature", "headteacher_signed_at"]

    def get_teacher_name(self, obj):
        if not obj.teacher:
            return "Unassigned"
        return obj.teacher.get_full_name() or obj.teacher.username

    def get_reviewed_by_name(self, obj):
        if not obj.reviewed_by:
            return None
        return obj.reviewed_by.get_full_name() or obj.reviewed_by.username


class CoverageStatSerializer(serializers.ModelSerializer):
    percent = serializers.IntegerField(read_only=True)

    class Meta:
        model = CoverageStat
        fields = ["id", "grade", "stream", "learning_area", "term",
                  "covered_count", "total_count", "percent"]


class AlertSerializer(serializers.ModelSerializer):
    grade_name = serializers.CharField(source="grade.name", read_only=True, default=None)
    learning_area_name = serializers.CharField(source="learning_area.name", read_only=True, default=None)
    teacher_name = serializers.SerializerMethodField()

    class Meta:
        model = Alert
        fields = ["id", "title", "message", "severity", "term", "grade", "grade_name",
                  "learning_area", "learning_area_name", "teacher", "teacher_name",
                  "actual_percent", "expected_percent", "projected_finish",
                  "recommendation", "priority_sub_strands", "auto_generated",
                  "resolved", "created_at"]

    def get_teacher_name(self, obj):
        if not obj.teacher:
            return None
        return obj.teacher.get_full_name() or obj.teacher.username