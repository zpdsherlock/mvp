import uuid

from django.contrib.auth.models import User
from django.db import models as dj_models
from django.db import transaction
from rest_framework import permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Activity, ActivityParticipant, ActivityResult, TrackingEvent
from .redis_queue import enqueue, get_progress, simulate_tick
from .serializers import (
    ActivitySerializer,
    ParticipantSerializer,
    RegisterSerializer,
    ResultSerializer,
    TrackingEventSerializer,
)


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()

    refresh = RefreshToken.for_user(user)
    return Response(
        {
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": {"id": user.id, "username": user.username},
        }
    )


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def login(request):
    identifier = (request.data.get("identifier") or "").strip()
    password = request.data.get("password") or ""

    if not identifier or not password:
        return Response({"detail": "identifier and password required"}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(username=identifier)
    except User.DoesNotExist:
        return Response({"detail": "invalid credentials"}, status=status.HTTP_401_UNAUTHORIZED)

    if not user.check_password(password):
        return Response({"detail": "invalid credentials"}, status=status.HTTP_401_UNAUTHORIZED)

    refresh = RefreshToken.for_user(user)
    return Response(
        {
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": {"id": user.id, "username": user.username},
        }
    )


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def activities(request):
    qs = Activity.objects.filter(is_active=True).order_by("-created_at")
    return Response(ActivitySerializer(qs, many=True).data)


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def activity_detail(request, activity_id: int):
    activity = Activity.objects.get(id=activity_id)
    return Response(ActivitySerializer(activity).data)


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def enroll(request, activity_id: int):
    activity = Activity.objects.get(id=activity_id)
    participant_uuid_raw = request.data.get("participant_uuid")
    display_name = request.data.get("display_name") or ""

    if not participant_uuid_raw:
        return Response({"detail": "participant_uuid required"}, status=status.HTTP_400_BAD_REQUEST)

    try:
        participant_uuid = uuid.UUID(str(participant_uuid_raw))
    except ValueError:
        return Response({"detail": "invalid participant_uuid"}, status=status.HTTP_400_BAD_REQUEST)

    user = request.user if request.user and request.user.is_authenticated else None

    with transaction.atomic():
        participant, created = ActivityParticipant.objects.get_or_create(
            activity=activity,
            participant_uuid=participant_uuid,
            defaults={"user": user, "display_name": display_name, "status": "queued"},
        )
        if not created:
            if user and participant.user_id is None:
                participant.user = user
            if display_name and not participant.display_name:
                participant.display_name = display_name
            participant.save(update_fields=["user", "display_name"])

    enqueue(activity.id, participant_uuid)

    return Response(ParticipantSerializer(participant).data)


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def progress(request, activity_id: int):
    participant_uuid_raw = request.query_params.get("participant_uuid")
    if not participant_uuid_raw:
        return Response({"detail": "participant_uuid required"}, status=status.HTTP_400_BAD_REQUEST)

    try:
        participant_uuid = uuid.UUID(str(participant_uuid_raw))
    except ValueError:
        return Response({"detail": "invalid participant_uuid"}, status=status.HTTP_400_BAD_REQUEST)

    simulate_tick(activity_id)

    state = get_progress(activity_id, participant_uuid)

    try:
        participant = ActivityParticipant.objects.get(activity_id=activity_id, participant_uuid=participant_uuid)
    except ActivityParticipant.DoesNotExist:
        participant = None

    result_payload = None
    if state.status == "done" and participant is not None:
        result, _ = ActivityResult.objects.get_or_create(
            participant=participant,
            defaults={
                "result_type": "text",
                "title": "Your result is ready",
                "text_content": "Thanks for participating in BeeFlix MVP activity!",
                "resource_url": "",
                "share_url": "",
            },
        )
        result_payload = ResultSerializer(result).data

    return Response(
        {
            "status": state.status,
            "position": state.position,
            "total": state.total,
            "percent": state.percent,
            "result": result_payload,
        }
    )


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def track_event(request):
    serializer = TrackingEventSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    evt = TrackingEvent.objects.create(**serializer.validated_data)
    return Response({"id": evt.id}, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def track_stats(request):
    activity_id = request.query_params.get("activity")
    qs = TrackingEvent.objects.all()
    if activity_id:
        qs = qs.filter(activity_id=activity_id)

    total = qs.count()
    by_name = {}
    for row in qs.values("event_name").order_by().annotate(c=dj_models.Count("id")):
        by_name[row["event_name"]] = row["c"]

    return Response({"total": total, "by_name": by_name})
