from django.db import models


class Grade(models.Model):
    name = models.CharField(max_length=32, unique=True)
    level = models.PositiveSmallIntegerField(unique=True)

    class Meta:
        ordering = ["level"]

    def __str__(self):
        return self.name


class LearningArea(models.Model):
    name = models.CharField(max_length=64, unique=True)
    code = models.CharField(max_length=8, unique=True)

    def __str__(self):
        return self.name


class Strand(models.Model):
    learning_area = models.ForeignKey(LearningArea, on_delete=models.CASCADE, related_name="strands")
    grade = models.ForeignKey(Grade, on_delete=models.CASCADE, related_name="strands")
    name = models.CharField(max_length=128)

    class Meta:
        indexes = [models.Index(fields=["learning_area", "grade"])]

    def __str__(self):
        return self.name


class SubStrand(models.Model):
    strand = models.ForeignKey(Strand, on_delete=models.CASCADE, related_name="sub_strands")
    name = models.CharField(max_length=128)

    class Meta:
        indexes = [models.Index(fields=["strand"])]

    def __str__(self):
        return self.name


class LearningOutcome(models.Model):
    sub_strand = models.ForeignKey(SubStrand, on_delete=models.CASCADE, related_name="outcomes")
    description = models.CharField(max_length=255)

    class Meta:
        indexes = [models.Index(fields=["sub_strand"])]

    def __str__(self):
        return self.description
