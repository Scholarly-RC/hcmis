import logging

from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import Department, User
from .utils import generate_username_from_employee_id

logger = logging.getLogger(__name__)


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    username_field = "username"


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = "__all__"


class UserSerializer(serializers.ModelSerializer):
    department = serializers.PrimaryKeyRelatedField(
        queryset=Department.objects.all(), required=False, allow_null=True
    )

    class Meta:
        model = User
        fields = "__all__"
        extra_kwargs = {
            "password": {"write_only": True},
            "username": {"required": False},
        }

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if instance.department:
            data["department"] = {
                "id": instance.department.id,
                "name": instance.department.name,
            }
        else:
            data["department"] = None
        return data

    def create(self, validated_data):
        try:
            # Generate username if not provided
            if "username" not in validated_data:
                employee_id = validated_data.get("employee_id")
                if employee_id:
                    validated_data["username"] = generate_username_from_employee_id(
                        employee_id
                    )
                else:
                    # Fallback to email prefix if no employee_id
                    email = validated_data.get("email", "")
                    validated_data["username"] = (
                        email.split("@")[0] if "@" in email else "user"
                    )

            # Map employee_id to employee_number
            if "employee_id" in validated_data:
                validated_data["employee_number"] = validated_data.pop("employee_id")

            password = validated_data.pop("password", None)
            user = super().create(validated_data)
            if password:
                user.set_password(password)
                user.save()
            return user
        except Exception as e:
            logger.error(f"Error creating user: {e}")
            raise
