from rest_framework import serializers

from core.models import Department, User

from .models import Shift, ShiftAssignment


class ShiftSerializer(serializers.ModelSerializer):
    departments = serializers.PrimaryKeyRelatedField(
        queryset=Department.objects.all(), many=True, required=False
    )

    class Meta:
        model = Shift
        fields = "__all__"

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["departments"] = [
            {"id": dept.id, "name": dept.name} for dept in instance.departments.all()
        ]
        return data


class ShiftAssignmentSerializer(serializers.ModelSerializer):
    shift_details = ShiftSerializer(source="shift", read_only=True)
    user_details = serializers.SerializerMethodField()

    class Meta:
        model = ShiftAssignment
        fields = [
            "id",
            "shift",
            "user",
            "date",
            "created",
            "updated",
            "shift_details",
            "user_details",
        ]
        extra_kwargs = {
            "shift": {"write_only": True},
            "user": {"write_only": True},
        }

    def get_user_details(self, obj):
        return {
            "id": obj.user.id,
            "username": obj.user.username,
            "full_name": obj.user.get_full_name(),
        }

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["user"] = {
            "id": instance.user.id,
            "username": instance.user.username,
            "full_name": instance.user.get_full_name(),
        }
        return data
