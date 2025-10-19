from rest_framework import serializers
from django.contrib.auth import get_user_model

from .models import (
    AttendanceRecord,
    Shift,
    DailyShiftSchedule,
    DailyShiftRecord,
    Holiday,
)

User = get_user_model()


class AttendanceRecordSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    local_timestamp = serializers.SerializerMethodField()
    local_time = serializers.SerializerMethodField()

    class Meta:
        model = AttendanceRecord
        fields = (
            "id",
            "user_biometric_detail",
            "user_id_from_device",
            "user_name",
            "timestamp",
            "local_timestamp",
            "local_time",
            "punch",
            "created",
            "updated",
        )

    def get_user_name(self, obj):
        if obj.user_biometric_detail and hasattr(obj.user_biometric_detail, "user"):
            try:
                return obj.user_biometric_detail.user.userdetails.get_user_fullname()
            except:
                return obj.user_biometric_detail.user.get_full_name()
        return f"Device User {obj.user_id_from_device}"

    def get_local_timestamp(self, obj):
        return obj.get_localtime_timestamp() if obj.timestamp else None

    def get_local_time(self, obj):
        return obj.get_localtime_time_str() if obj.timestamp else None


class ShiftSerializer(serializers.ModelSerializer):
    twelve_hour_format = serializers.SerializerMethodField()
    second_shift_format = serializers.SerializerMethodField()

    class Meta:
        model = Shift
        fields = (
            "id",
            "description",
            "start_time",
            "end_time",
            "start_time_2",
            "end_time_2",
            "twelve_hour_format",
            "second_shift_format",
            "is_active",
            "created",
            "updated",
        )

    def get_twelve_hour_format(self, obj):
        return obj.get_twelve_hour_format_shift_range()

    def get_second_shift_format(self, obj):
        return obj.get_twelve_hour_format_second_shift_range()


class DailyShiftScheduleSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    shift_info = ShiftSerializer(source="shift", read_only=True)

    class Meta:
        model = DailyShiftSchedule
        fields = (
            "id",
            "date",
            "shift",
            "shift_info",
            "user",
            "user_name",
            "created",
            "updated",
        )

    def get_user_name(self, obj):
        try:
            return obj.user.userdetails.get_user_fullname()
        except:
            return obj.user.get_full_name()


class DailyShiftRecordSerializer(serializers.ModelSerializer):
    shifts_info = DailyShiftScheduleSerializer(
        source="shifts", many=True, read_only=True
    )
    department_name = serializers.SerializerMethodField()

    class Meta:
        model = DailyShiftRecord
        fields = (
            "id",
            "date",
            "shifts",
            "shifts_info",
            "department",
            "department_name",
            "is_approved",
            "created",
            "updated",
        )

    def get_department_name(self, obj):
        return obj.department.name if obj.department else None


class HolidaySerializer(serializers.ModelSerializer):
    display_date = serializers.SerializerMethodField()
    name_display = serializers.SerializerMethodField()

    class Meta:
        model = Holiday
        fields = (
            "id",
            "name",
            "name_display",
            "day",
            "month",
            "year",
            "display_date",
            "is_regular",
        )

    def get_display_date(self, obj):
        return obj.get_display_date()

    def get_name_display(self, obj):
        return obj.get_name_display()
