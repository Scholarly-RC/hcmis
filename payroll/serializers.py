from rest_framework import serializers
from django.contrib.auth import get_user_model

from .models import (
    Job,
    Mp2,
    MinimumWage,
    FixedCompensation,
    VariableCompensation,
    MandatoryDeductionConfiguration,
    Payslip,
    ThirteenthMonthPay,
)
from core.serializers import DepartmentSerializer

User = get_user_model()


class JobSerializer(serializers.ModelSerializer):
    departments = DepartmentSerializer(source="department", many=True, read_only=True)
    salary_data = serializers.SerializerMethodField()

    class Meta:
        model = Job
        fields = (
            "id",
            "title",
            "code",
            "departments",
            "salary_grade",
            "is_active",
            "created",
            "updated",
            "salary_data",
        )

    def get_salary_data(self, obj):
        try:
            return obj.get_salary_data()
        except Exception:
            return []


class Mp2Serializer(serializers.ModelSerializer):
    semi_monthly_amount = serializers.SerializerMethodField()

    class Meta:
        model = Mp2
        fields = (
            "id",
            "amount",
            "semi_monthly_amount",
            "users",
            "created",
            "updated",
        )
        extra_kwargs = {"users": {"write_only": True, "required": False}}

    def get_semi_monthly_amount(self, obj):
        try:
            return float(obj.get_semi_monthly_amount()) if obj.amount else None
        except Exception:
            return None


class MinimumWageSerializer(serializers.ModelSerializer):
    class Meta:
        model = MinimumWage
        fields = ("id", "amount", "history", "created", "updated")


class FixedCompensationSerializer(serializers.ModelSerializer):
    semi_monthly_amount = serializers.SerializerMethodField()

    class Meta:
        model = FixedCompensation
        fields = (
            "id",
            "name",
            "amount",
            "semi_monthly_amount",
            "users",
            "month",
            "year",
        )
        extra_kwargs = {"users": {"write_only": True, "required": False}}

    def get_semi_monthly_amount(self, obj):
        try:
            return float(obj.get_semi_monthly_amount()) if obj.amount else None
        except Exception:
            return None


class VariableCompensationSerializer(serializers.ModelSerializer):
    payslip_period = serializers.SerializerMethodField()

    class Meta:
        model = VariableCompensation
        fields = (
            "id",
            "name",
            "amount",
            "payslip",
            "payslip_period",
            "created",
            "updated",
        )

    def get_payslip_period(self, obj):
        try:
            return obj.payslip.get_month_year_and_period_display()
        except Exception:
            return None


class MandatoryDeductionConfigurationSerializer(serializers.ModelSerializer):
    class Meta:
        model = MandatoryDeductionConfiguration
        fields = ("id", "config", "history", "created", "updated")


class PayslipSerializer(serializers.ModelSerializer):
    month_year_period = serializers.SerializerMethodField()

    class Meta:
        model = Payslip
        fields = (
            "id",
            "user",
            "rank",
            "salary",
            "period",
            "month",
            "year",
            "released",
            "release_date",
            "month_year_period",
            "created",
            "updated",
        )
        extra_kwargs = {"user": {"write_only": True, "required": False}}

    def get_month_year_period(self, obj):
        try:
            return obj.get_month_year_and_period_display()
        except Exception:
            return None


class ThirteenthMonthPaySerializer(serializers.ModelSerializer):
    month_year_display = serializers.SerializerMethodField()
    total_variable_deductions = serializers.SerializerMethodField()

    class Meta:
        model = ThirteenthMonthPay
        fields = (
            "id",
            "user",
            "amount",
            "month",
            "year",
            "released",
            "release_date",
            "month_year_display",
            "total_variable_deductions",
            "created",
            "updated",
        )
        extra_kwargs = {"user": {"write_only": True, "required": False}}

    def get_month_year_display(self, obj):
        try:
            return obj.get_month_year_display()
        except Exception:
            return None

    def get_total_variable_deductions(self, obj):
        try:
            return float(obj.get_total_variable_deductions())
        except Exception:
            return 0.0
