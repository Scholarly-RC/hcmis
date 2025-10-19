from django.contrib.auth import get_user_model
from rest_framework import viewsets, permissions, filters
from django_filters.rest_framework import DjangoFilterBackend

from .models import LeaveApprover, Leave, LeaveCredit
from .serializers import LeaveApproverSerializer, LeaveSerializer, LeaveCreditSerializer

User = get_user_model()


class LeaveApproverViewSet(viewsets.ModelViewSet):
    queryset = LeaveApprover.objects.select_related("department").all()
    serializer_class = LeaveApproverSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ["department"]
    search_fields = ["department__name"]


class LeaveViewSet(viewsets.ModelViewSet):
    queryset = Leave.objects.select_related("user").all()
    serializer_class = LeaveSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["user", "type", "date"]
    search_fields = ["user__username", "user__first_name", "user__last_name"]
    ordering_fields = ["date"]
    ordering = ["-date"]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        try:
            if not user.userdetails.is_hr():
                qs = qs.filter(user=user)
        except Exception:
            qs = qs.filter(user=user)
        return qs


class LeaveCreditViewSet(viewsets.ModelViewSet):
    queryset = LeaveCredit.objects.select_related("user").all()
    serializer_class = LeaveCreditSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ["user"]
    search_fields = ["user__username", "user__first_name", "user__last_name"]
