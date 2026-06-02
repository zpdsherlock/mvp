import uuid

from django.conf import settings
from django.db import models


class Activity(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField()
    cover_image_url = models.URLField(blank=True)
    content_image_url = models.URLField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return self.title


class ActivityParticipant(models.Model):
    activity = models.ForeignKey(Activity, on_delete=models.CASCADE, related_name="participants")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    participant_uuid = models.UUIDField(default=uuid.uuid4, editable=False, db_index=True)
    display_name = models.CharField(max_length=80, blank=True)

    status = models.CharField(
        max_length=20,
        default="queued",
        choices=(
            ("queued", "queued"),
            ("processing", "processing"),
            ("done", "done"),
            ("failed", "failed"),
        ),
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("activity", "participant_uuid")


class ActivityResult(models.Model):
    participant = models.OneToOneField(ActivityParticipant, on_delete=models.CASCADE, related_name="result")

    result_type = models.CharField(
        max_length=20,
        choices=(
            ("video", "video"),
            ("image", "image"),
            ("text", "text"),
        ),
    )
    title = models.CharField(max_length=200, blank=True)
    resource_url = models.URLField(blank=True)
    text_content = models.TextField(blank=True)
    share_url = models.URLField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)


class TrackingEvent(models.Model):
    event_name = models.CharField(max_length=120, db_index=True)
    participant_uuid = models.UUIDField(null=True, blank=True, db_index=True)
    activity = models.ForeignKey(Activity, null=True, blank=True, on_delete=models.SET_NULL)

    page = models.CharField(max_length=200, blank=True)
    metadata = models.JSONField(default=dict, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
