from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import User


class UserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    is_super_admin = serializers.BooleanField(read_only=True)
    school_name = serializers.CharField(source="school.name", read_only=True, default=None)

    class Meta:
        model = User
        fields = ["id", "username", "email", "name", "role",
                  "is_super_admin", "school", "school_name"]

    def get_name(self, obj):
        return obj.get_full_name() or obj.username


class TeacherCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "password"]

    def create(self, validated_data):
        # `school` is passed in by the view: serializer.save(school=...)
        password = validated_data.pop("password", "password")
        user = User(role=User.Role.TEACHER, **validated_data)
        user.set_password(password)
        user.save()
        return user


class SchoolAdminCreateSerializer(serializers.ModelSerializer):
    """
    Creates a school admin (headteacher login). The email doubles as the
    username unless a username is given, because people sign in with email.
    """
    password = serializers.CharField(write_only=True, min_length=8)
    username = serializers.CharField(required=False, allow_blank=True)
    email = serializers.EmailField(required=True)
    first_name = serializers.CharField(required=True)
    last_name = serializers.CharField(required=False, allow_blank=True, default="")

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "password"]

    def validate_email(self, value):
        return value.strip().lower()

    def validate(self, attrs):
        attrs["username"] = (attrs.get("username") or attrs["email"]).strip().lower()
        if User.objects.filter(username__iexact=attrs["username"]).exists():
            raise serializers.ValidationError(
                {"email": "A user with this email/username already exists."})
        validate_password(attrs["password"])
        return attrs

    def create(self, validated_data):
        # `school` is passed in by the caller: serializer.save(school=...)
        password = validated_data.pop("password")
        user = User(role=User.Role.ADMIN, **validated_data)
        user.set_password(password)
        user.save()
        return user
