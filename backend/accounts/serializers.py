from rest_framework import serializers

from .models import User


class UserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "email", "name", "role"]

    def get_name(self, obj):
        return obj.get_full_name() or obj.username


class TeacherCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "password"]

    def create(self, validated_data):
        password = validated_data.pop("password", "password")
        user = User(role=User.Role.TEACHER, **validated_data)
        user.set_password(password)
        user.save()
        return user
