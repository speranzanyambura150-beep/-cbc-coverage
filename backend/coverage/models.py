from django.conf import settings
from django.db import models
from django.utils import timezone

from curriculum.models import Grade, LearningArea, SubStrand, LearningOutcome


class School(models.Model):
    name = models.CharField(max_length=128, default="My School")
    code = models.CharField(max_length=10, blank=True, default="")
    county = models.CharField(max_length=64, blank=True, default="")
    sub_county = models.CharField(max_length=64, blank=True, default="")
    head_teacher = models.CharField(max_length=128, blank=True, default="")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Term(models.Model):
    name = models.CharField(max_length=32)
    year = models.PositiveSmallIntegerField()
    start_date = models.DateField()
    end_date = models.DateField()
    total_weeks = models.PositiveSmallIntegerField(default=13)

    class Meta:
        unique_together = ("name", "year")
        ordering = ["-year", "name"]

    def __str__(self):
        return f"{self.name} {self.year}"


class TermBreak(models.Model):
    term = models.ForeignKey(Term, on_delete=models.CASCADE, related_name="breaks")
    name = models.CharField(max_length=64, default="Break")
    start_date = models.DateField()
    end_date = models.DateField()

    class Meta:
        ordering = ["start_date"]

    def __str__(self):
        return f"{self.name} ({self.start_date} to {self.end_date})"


class Stream(models.Model):
    grade = models.ForeignKey(Grade, on_delete=models.CASCADE, related_name="streams")
    name = models.CharField(max_length=32)

    class Meta:
        unique_together = ("grade", "name")
        indexes = [models.Index(fields=["grade"])]

    def __str__(self):
        return f"{self.grade.name} {self.name}"


class TeacherAssignment(models.Model):
    teacher = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="assignments")
    learning_area = models.ForeignKey(LearningArea, on_delete=models.CASCADE, related_name="assignments")
    grade = models.ForeignKey(Grade, on_delete=models.CASCADE, related_name="assignments")

    class Meta:
        unique_together = ("teacher", "learning_area", "grade")
        indexes = [models.Index(fields=["teacher"]), models.Index(fields=["learning_area", "grade"])]


class Scheme(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        SUBMITTED = "submitted", "Submitted"
        APPROVED = "approved", "Approved"
        RETURNED = "returned", "Returned"

    teacher = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
                                null=True, blank=True, related_name="schemes")
    learning_area = models.ForeignKey(LearningArea, on_delete=models.CASCADE, related_name="schemes")
    grade = models.ForeignKey(Grade, on_delete=models.CASCADE, related_name="schemes")
    term = models.ForeignKey(Term, on_delete=models.CASCADE, related_name="schemes")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.DRAFT)
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
                                    null=True, blank=True, related_name="reviewed_schemes")
    reviewed_at = models.DateTimeField(null=True, blank=True)
    review_note = models.CharField(max_length=500, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("teacher", "grade", "learning_area", "term")
        indexes = [models.Index(fields=["teacher", "term"]), models.Index(fields=["grade", "learning_area", "term"])]

    @property
    def editable(self):
        return self.status in (self.Status.DRAFT, self.Status.RETURNED)


class SchemeItem(models.Model):
    scheme = models.ForeignKey(Scheme, on_delete=models.CASCADE, related_name="items")
    week_number = models.PositiveSmallIntegerField(default=1)
    lesson_number = models.PositiveSmallIntegerField(default=1)
    sub_strand = models.ForeignKey(SubStrand, on_delete=models.CASCADE, related_name="scheme_items")
    learning_outcome = models.ForeignKey(LearningOutcome, on_delete=models.SET_NULL,
                                         null=True, blank=True, related_name="scheme_items")
    key_inquiry_question = models.CharField(max_length=500, blank=True, default="")
    learning_experiences = models.TextField(blank=True, default="")
    learning_resources = models.CharField(max_length=500, blank=True, default="")
    assessment = models.CharField(max_length=500, blank=True, default="")
    reflection = models.CharField(max_length=500, blank=True, default="")

    class Meta:
        ordering = ["week_number", "lesson_number", "id"]
        indexes = [models.Index(fields=["scheme"]), models.Index(fields=["sub_strand"])]


class LessonRecord(models.Model):
    teacher = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
                                null=True, blank=True, related_name="lessons")
    stream = models.ForeignKey(Stream, on_delete=models.CASCADE, related_name="lessons")
    sub_strand = models.ForeignKey(SubStrand, on_delete=models.CASCADE, related_name="lessons")
    outcome = models.ForeignKey(LearningOutcome, on_delete=models.SET_NULL, null=True, blank=True, related_name="lessons")
    scheme_item = models.ForeignKey(SchemeItem, on_delete=models.SET_NULL, null=True, blank=True, related_name="lessons")
    term = models.ForeignKey(Term, on_delete=models.CASCADE, related_name="lessons")
    date = models.DateField()
    remarks = models.CharField(max_length=500, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=["teacher", "term"]),
            models.Index(fields=["stream", "term"]),
            models.Index(fields=["sub_strand", "term"]),
        ]


class TermRecordSignOff(models.Model):
    """One sign-off per teacher per term for the 'Record of Work' report."""

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        SUBMITTED = "submitted", "Submitted"
        APPROVED = "approved", "Approved"

    teacher = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="term_signoffs")
    term = models.ForeignKey(Term, on_delete=models.CASCADE, related_name="record_signoffs")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.DRAFT)

    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
                                    null=True, blank=True, related_name="reviewed_term_signoffs")
    reviewed_at = models.DateTimeField(null=True, blank=True)

    # --- Digital signatures ---
    teacher_signature = models.TextField(blank=True, default="")  # base64 PNG data URL
    teacher_signed_at = models.DateTimeField(null=True, blank=True)
    headteacher_signature = models.TextField(blank=True, default="")  # base64 PNG data URL
    headteacher_signed_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("teacher", "term")
        indexes = [models.Index(fields=["teacher", "term"])]

    def __str__(self):
        return f"{self.teacher} sign-off for {self.term}"


class CoverageStat(models.Model):
    grade = models.ForeignKey(Grade, on_delete=models.CASCADE, related_name="coverage_stats")
    stream = models.ForeignKey(Stream, on_delete=models.CASCADE, null=True, blank=True, related_name="coverage_stats")
    learning_area = models.ForeignKey(LearningArea, on_delete=models.CASCADE, related_name="coverage_stats")
    term = models.ForeignKey(Term, on_delete=models.CASCADE, related_name="coverage_stats")
    covered_count = models.PositiveIntegerField(default=0)
    total_count = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("grade", "stream", "learning_area", "term")
        indexes = [models.Index(fields=["grade", "learning_area", "term"]), models.Index(fields=["term"])]

    @property
    def percent(self):
        return round(100 * self.covered_count / self.total_count) if self.total_count else 0


class Alert(models.Model):
    class Severity(models.TextChoices):
        LOW = "low", "Low"
        MEDIUM = "medium", "Medium"
        HIGH = "high", "High"

    title = models.CharField(max_length=128)
    message = models.CharField(max_length=255)
    severity = models.CharField(max_length=8, choices=Severity.choices, default=Severity.MEDIUM)
    term = models.ForeignKey(Term, on_delete=models.CASCADE, related_name="alerts")
    grade = models.ForeignKey(Grade, on_delete=models.CASCADE, null=True, blank=True, related_name="alerts")
    learning_area = models.ForeignKey(LearningArea, on_delete=models.CASCADE, null=True, blank=True, related_name="alerts")
    teacher = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="alerts")
    actual_percent = models.PositiveSmallIntegerField(null=True, blank=True)
    expected_percent = models.PositiveSmallIntegerField(null=True, blank=True)
    projected_finish = models.DateField(null=True, blank=True)
    recommendation = models.CharField(max_length=500, blank=True, default="")
    priority_sub_strands = models.JSONField(default=list, blank=True)
    auto_generated = models.BooleanField(default=True)
    resolved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["term", "resolved"])]
