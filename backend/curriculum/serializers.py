from rest_framework import serializers

from .models import Grade, LearningArea, Strand, SubStrand, LearningOutcome


class GradeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Grade
        fields = ["id", "name", "level"]


class LearningAreaSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningArea
        fields = ["id", "name", "code"]


class LearningOutcomeSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningOutcome
        fields = ["id", "sub_strand", "description"]


class SubStrandSerializer(serializers.ModelSerializer):
    outcomes = LearningOutcomeSerializer(many=True, read_only=True)

    class Meta:
        model = SubStrand
        fields = ["id", "strand", "name", "outcomes"]


class StrandSerializer(serializers.ModelSerializer):
    sub_strands = SubStrandSerializer(many=True, read_only=True)

    class Meta:
        model = Strand
        fields = ["id", "learning_area", "grade", "name", "sub_strands"]
