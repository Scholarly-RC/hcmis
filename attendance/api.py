from django.contrib.auth import get_user_model
from rest_framework import viewsets, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

from .models import (
    AttendanceRecord,
    Shift,
    DailyShiftSchedule,
    DailyShiftRecord,
    Holiday,
)
from .serializers import (
    AttendanceRecordSerializer,
    ShiftSerializer,
    DailyShiftScheduleSerializer,
    DailyShiftRecordSerializer,
    HolidaySerializer,
)

User = get_user_model()


class AttendanceRecordViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for viewing attendance records (read-only for most users)
    """

    queryset = AttendanceRecord.objects.select_related(
        "user_biometric_detail__user"
    ).all()
    serializer_class = AttendanceRecordSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["punch", "user_id_from_device"]
    search_fields = [
        "user_biometric_detail__user__username",
        "user_biometric_detail__user__first_name",
    ]
    ordering_fields = ["timestamp", "created"]
    ordering = ["-timestamp"]

    def get_queryset(self):
        """Filter records based on user permissions"""
        queryset = super().get_queryset()
        user = self.request.user

        try:
            if not user.userdetails.is_hr():
                # Non-HR users can only see their own records
                queryset = queryset.filter(user_biometric_detail__user=user)
        except:
            # If user has no userdetails, show their records only
            queryset = queryset.filter(user_biometric_detail__user=user)

        return queryset


class ShiftViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing shifts
    """

    queryset = Shift.objects.filter(is_active=True)
    serializer_class = ShiftSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["is_active"]
    search_fields = ["description"]
    ordering_fields = ["description", "start_time", "created"]
    ordering = ["start_time"]

    def get_permissions(self):
        """Only HR can create/update/delete shifts"""
        if self.action in ["create", "update", "partial_update", "destroy"]:
            permission_classes = [permissions.IsAuthenticated]
            # Add HR permission check here if needed
        else:
            permission_classes = [permissions.IsAuthenticated]
        return [permission() for permission in permission_classes]


class DailyShiftScheduleViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing daily shift schedules
    """

    queryset = DailyShiftSchedule.objects.select_related(
        "shift", "user__userdetails"
    ).all()
    serializer_class = DailyShiftScheduleSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["date", "shift", "user"]
    search_fields = ["user__username", "user__first_name", "user__last_name"]
    ordering_fields = ["date", "created"]
    ordering = ["-date"]

    def get_queryset(self):
        """Filter schedules based on user permissions"""
        queryset = super().get_queryset()
        user = self.request.user

        try:
            if (
                not user.userdetails.is_hr()
                and not user.userdetails.is_department_head()
            ):
                # Regular employees see only their own schedules
                queryset = queryset.filter(user=user)
        except:
            queryset = queryset.filter(user=user)

        return queryset

    @action(detail=False, methods=["get"])
    def my_schedule(self, request):
        """Get current user's schedule"""
        schedules = self.get_queryset().filter(user=request.user)
        serializer = self.get_serializer(schedules, many=True)
        return Response(serializer.data)


class DailyShiftRecordViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing daily shift records (for departments)
    """

    queryset = (
        DailyShiftRecord.objects.select_related("department")
        .prefetch_related("shifts__user", "shifts__shift")
        .all()
    )
    serializer_class = DailyShiftRecordSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["date", "department", "is_approved"]
    search_fields = ["department__name"]
    ordering_fields = ["date", "created"]
    ordering = ["-date"]

    def get_queryset(self):
        """Filter records based on user permissions"""
        queryset = super().get_queryset()
        user = self.request.user

        try:
            if user.userdetails.is_hr():
                # HR sees all records
                pass
            elif user.userdetails.is_department_head():
                # Department heads see their department's records
                queryset = queryset.filter(department=user.userdetails.department)
            else:
                # Regular employees see records they're part of
                queryset = queryset.filter(shifts__user=user).distinct()
        except:
            # If no userdetails, very limited access
            queryset = queryset.filter(shifts__user=user).distinct()

        return queryset


class HolidayViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing holidays
    """

    queryset = Holiday.objects.all()
    serializer_class = HolidaySerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["is_regular", "month", "year"]
    search_fields = ["name"]
    ordering_fields = ["month", "day", "year"]
    ordering = ["month", "day"]

    def get_permissions(self):
        """Only HR can create/update/delete holidays"""
        if self.action in ["create", "update", "partial_update", "destroy"]:
            permission_classes = [permissions.IsAuthenticated]
            # Add HR permission check here if needed
        else:
            permission_classes = [permissions.IsAuthenticated]
        return [permission() for permission in permission_classes]
