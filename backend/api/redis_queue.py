import json
import uuid
from dataclasses import dataclass

import redis
from django.conf import settings


def _redis() -> redis.Redis:
    return redis.from_url(settings.REDIS_URL, decode_responses=True)


@dataclass
class ProgressState:
    status: str
    position: int
    total: int
    percent: int


def enqueue(activity_id: int, participant_uuid: uuid.UUID) -> None:
    r = _redis()
    key_queue = f"activity:{activity_id}:queue"
    key_progress = f"activity:{activity_id}:progress:{participant_uuid}"

    r.rpush(key_queue, str(participant_uuid))
    r.set(
        key_progress,
        json.dumps(
            {
                "status": "queued",
                "position": max(1, r.llen(key_queue)),
                "total": max(1, r.llen(key_queue)),
                "percent": 0,
            }
        ),
        ex=60 * 60,
    )


def get_progress(activity_id: int, participant_uuid: uuid.UUID) -> ProgressState:
    r = _redis()
    key_queue = f"activity:{activity_id}:queue"
    key_progress = f"activity:{activity_id}:progress:{participant_uuid}"

    raw = r.get(key_progress)
    if raw:
        data = json.loads(raw)
        return ProgressState(
            status=data.get("status", "queued"),
            position=int(data.get("position", 1)),
            total=int(data.get("total", max(1, r.llen(key_queue)))),
            percent=int(data.get("percent", 0)),
        )

    q = r.lrange(key_queue, 0, -1)
    try:
        pos = q.index(str(participant_uuid)) + 1
    except ValueError:
        pos = 1

    total = max(1, len(q))
    return ProgressState(status="queued", position=pos, total=total, percent=0)


def simulate_tick(activity_id: int) -> None:
    r = _redis()
    key_queue = f"activity:{activity_id}:queue"

    head = r.lindex(key_queue, 0)
    if not head:
        return

    participant_uuid = head
    key_progress = f"activity:{activity_id}:progress:{participant_uuid}"
    raw = r.get(key_progress)
    if raw:
        data = json.loads(raw)
    else:
        data = {"status": "processing", "position": 1, "total": max(1, r.llen(key_queue)), "percent": 0}

    data["status"] = "processing"
    data["position"] = 1
    data["total"] = max(1, r.llen(key_queue))
    data["percent"] = min(100, int(data.get("percent", 0)) + 20)

    if data["percent"] >= 100:
        r.lpop(key_queue)
        data["status"] = "done"

    r.set(key_progress, json.dumps(data), ex=60 * 60)

    q = r.lrange(key_queue, 0, -1)
    for idx, p in enumerate(q):
        k = f"activity:{activity_id}:progress:{p}"
        rr = r.get(k)
        payload = json.loads(rr) if rr else {}
        payload.update(
            {
                "status": payload.get("status", "queued"),
                "position": idx + 1,
                "total": max(1, len(q)),
                "percent": int(payload.get("percent", 0)) if payload.get("status") != "queued" else 0,
            }
        )
        r.set(k, json.dumps(payload), ex=60 * 60)
