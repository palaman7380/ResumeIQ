from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.utils.text import slugify
from rest_framework import serializers

from .models import UserProfile

class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100)
    college = serializers.CharField(max_length=100)
    course = serializers.CharField(max_length=100)

    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])

    confirm_password = serializers.CharField(write_only=True, required=True)

    def validate(self, data):
        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError("Passwords do not match")
        return data

    @transaction.atomic
    def create(self, validated_data):
        name = validated_data["name"].strip()

        # Generate a unique username from the user's name
        base_username = slugify(name).replace("-", "") or "user"
        username = base_username
        counter = 1
        while User.objects.filter(username=username).exists():
            username = f"{base_username}{counter}"
            counter += 1

        user = User.objects.create_user(
            username = username,
            first_name = name,
            password = validated_data["password"]
        )
        UserProfile.objects.create(
            user = user,
            college = validated_data["college"],
            course = validated_data["course"]
        )

        return user