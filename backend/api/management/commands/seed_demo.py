from django.core.management.base import BaseCommand

from api.models import Activity


class Command(BaseCommand):
    def handle(self, *args, **options):
        Activity.objects.get_or_create(
            id=1,
            defaults={
                "title": "BeeFlix Demo Activity",
                "description": "Join the activity, wait in queue, watch progress, and get a generated result.",
                "cover_image_url": "https://picsum.photos/seed/beeflix-cover/1200/600",
                "content_image_url": "https://picsum.photos/seed/beeflix-content/1200/800",
                "is_active": True,
            },
        )
        self.stdout.write(self.style.SUCCESS("seed_demo done"))
