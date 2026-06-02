from django.urls import path

from . import views

urlpatterns = [
    path("auth/register", views.register),
    path("auth/login", views.login),
    path("activities", views.activities),
    path("activities/<int:activity_id>", views.activity_detail),
    path("activities/<int:activity_id>/enroll", views.enroll),
    path("activities/<int:activity_id>/progress", views.progress),
    path("track/events", views.track_event),
    path("track/stats", views.track_stats),
]
