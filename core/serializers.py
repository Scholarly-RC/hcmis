from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import Department, UserDetails, PersonalFile, Notification
from attendance.serializers import ShiftSerializer

User = get_user_model()


class DepartmentSerializer(serializers.ModelSerializer):
    users_count = serializers.SerializerMethodField()
    shifts = ShiftSerializer(many=True, read_only=True)
    has_fixed_schedule = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = (
            "id",
            "name",
            "code",
            "workweek",
            "shifts",
            "is_active",
            "users_count",
            "has_fixed_schedule",
            "created",
            "updated",
        )

    def get_users_count(self, obj):
        """Count of users in this department"""
        return obj.users.count()
    
    def get_has_fixed_schedule(self, obj):
        """Whether department has a fixed schedule"""
        return obj.has_fixed_schedule()


class UserDetailsSerializer(serializers.ModelSerializer):
    department = DepartmentSerializer(read_only=True)
    age = serializers.SerializerMethodField()
    years_of_service = serializers.SerializerMethodField()

    class Meta:
        model = UserDetails
        fields = (
            "user",
            "middle_name",
            "profile_picture",
            "date_of_birth",
            "age",
            "gender",
            "phone_number",
            "address",
            "education",
            "degrees_earned",
            "civil_status",
            "religion",
            "date_of_hiring",
            "years_of_service",
            "employee_number",
            "rank",
            "department",
            "role",
            "can_modify_shift",
            "resignation_date",
            "updated",
        )

    def get_age(self, obj):
        return obj.get_age()

    def get_years_of_service(self, obj):
        result = obj.get_years_and_months_in_service()
        if result:
            years, months = result
            return {"years": years, "months": months}
        return None


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    department_name = serializers.SerializerMethodField()
    user_details = UserDetailsSerializer(source="userdetails", read_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "is_staff",
            "is_active",
            "department_name",
            "date_joined",
            "user_details",
        )

    def get_full_name(self, obj):
        """Get full name from user details if available"""
        try:
            return obj.userdetails.get_user_fullname()
        except:
            return f"{obj.first_name} {obj.last_name}".strip()

    def get_department_name(self, obj):
        """Get department name from user details"""
        try:
            return (
                obj.userdetails.department.name if obj.userdetails.department else None
            )
        except:
            return None


class PersonalFileSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    file_size = serializers.SerializerMethodField()

    class Meta:
        model = PersonalFile
        fields = (
            "id",
            "user",
            "user_name",
            "name",
            "category",
            "file",
            "file_size",
            "year",
            "created",
            "updated",
        )

    def get_user_name(self, obj):
        return (
            obj.user.userdetails.get_user_fullname()
            if hasattr(obj.user, "userdetails")
            else obj.user.get_full_name()
        )

    def get_file_size(self, obj):
        try:
            return obj.file.size if obj.file else None
        except:
            return None


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ("id", "user", "message", "url", "is_read", "created", "updated")
