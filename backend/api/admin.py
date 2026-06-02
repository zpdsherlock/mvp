from django.contrib import admin

from .models import Activity, ActivityParticipant, ActivityResult, TrackingEvent

admin.site.register(Activity)
admin.site.register(ActivityParticipant)
admin.site.register(ActivityResult)
admin.site.register(TrackingEvent)
