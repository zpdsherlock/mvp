from django.contrib.auth.models import User
from rest_framework import serializers

from .models import Activity, ActivityParticipant, ActivityResult, TrackingEvent


class ActivitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Activity
        fields = [
            "id",
            "title",
            "description",
            "cover_image_url",
            "content_image_url",
            "is_active",
        ]


class ParticipantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ActivityParticipant
        fields = [
            "id",
            "activity",
            "participant_uuid",
            "display_name",
            "status",
            "created_at",
        ]
        read_only_fields = ["id", "status", "created_at"]


class ResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = ActivityResult
        fields = [
            "result_type",
            "title",
            "resource_url",
            "text_content",
            "share_url",
            "created_at",
        ]


class TrackingEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = TrackingEvent
        fields = [
            "event_name",
            "participant_uuid",
            "activity",
            "page",
            "metadata",
            "created_at",
        ]
        read_only_fields = ["created_at"]


class RegisterSerializer(serializers.Serializer):
    identifier = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate_identifier(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("identifier required")
        return value

    def create(self, validated_data):
        identifier = validated_data["identifier"]
        password = validated_data["password"]
        user, created = User.objects.get_or_create(username=identifier)
        if created:
            user.set_password(password)
            user.save()
        return user
