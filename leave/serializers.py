from rest_framework import serializers
from django.contrib.auth import get_user_model

from .models import LeaveApprover, Leave, LeaveCredit

User = get_user_model()


class LeaveApproverSerializer(serializers.ModelSerializer):
    department_name = serializers.SerializerMethodField()

    class Meta:
        model = LeaveApprover
        fields = (
            "id",
            "department",
            "department_name",
            "department_approver",
            "director_approver",
            "president_approver",
            "hr_approver",
        )

    def get_department_name(self, obj):
        return obj.department.name if obj.department else None


class LeaveSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    type_display = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()
    first_approver = serializers.SerializerMethodField()
    second_approver = serializers.SerializerMethodField()

    class Meta:
        model = Leave
        fields = (
            "id",
            "user",
            "user_name",
            "date",
            "type",
            "type_display",
            "info",
            "first_approver_data",
            "second_approver_data",
            "status",
            "first_approver",
            "second_approver",
        )

    def get_user_name(self, obj):
        try:
            return obj.user.userdetails.get_user_fullname()
        except Exception:
            return obj.user.get_full_name()

    def get_type_display(self, obj):
        return obj.get_type_display()

    def get_status(self, obj):
        return obj.get_status()

    def get_first_approver(self, obj):
        try:
            u = obj.get_first_approver()
            return {
                "id": u.id,
                "name": (
                    u.userdetails.get_user_fullname()
                    if hasattr(u, "userdetails")
                    else u.get_full_name()
                ),
            }
        except Exception:
            return None

    def get_second_approver(self, obj):
        try:
            u = obj.get_second_approver()
            return {
                "id": u.id,
                "name": (
                    u.userdetails.get_user_fullname()
                    if hasattr(u, "userdetails")
                    else u.get_full_name()
                ),
            }
        except Exception:
            return None


class LeaveCreditSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    remaining = serializers.SerializerMethodField()

    class Meta:
        model = LeaveCredit
        fields = ("user", "user_name", "credits", "used_credits", "remaining")

    def get_user_name(self, obj):
        try:
            return obj.user.userdetails.get_user_fullname()
        except Exception:
            return obj.user.get_full_name()

    def get_remaining(self, obj):
        return obj.get_remaining_leave_credits()
