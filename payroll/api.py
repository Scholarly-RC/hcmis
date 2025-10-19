from rest_framework import viewsets, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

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
from .serializers import (
    JobSerializer,
    Mp2Serializer,
    MinimumWageSerializer,
    FixedCompensationSerializer,
    VariableCompensationSerializer,
    MandatoryDeductionConfigurationSerializer,
    PayslipSerializer,
    ThirteenthMonthPaySerializer,
)


class JobViewSet(viewsets.ModelViewSet):
    queryset = Job.objects.filter(is_active=True)
    serializer_class = JobSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["is_active", "salary_grade", "department"]
    search_fields = ["title", "code", "department__name"]
    ordering_fields = ["title", "code", "created"]
    ordering = ["code"]

    @action(detail=True, methods=["get"], url_path="salary-data")
    def salary_data(self, request, pk=None):
        job = self.get_object()
        data = job.get_salary_data()
        return Response(data)


class Mp2ViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Mp2.objects.all()
    serializer_class = Mp2Serializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ["users"]
    search_fields = ["users__username", "users__first_name", "users__last_name"]


class MinimumWageViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = MinimumWage.objects.all()
    serializer_class = MinimumWageSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = []


class FixedCompensationViewSet(viewsets.ModelViewSet):
    queryset = FixedCompensation.objects.all()
    serializer_class = FixedCompensationSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["users", "month", "year"]
    search_fields = ["name", "users__username"]
    ordering_fields = ["amount", "month", "year"]
    ordering = ["-year", "-month"]


class VariableCompensationViewSet(viewsets.ModelViewSet):
    queryset = VariableCompensation.objects.select_related("payslip").all()
    serializer_class = VariableCompensationSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["payslip"]
    search_fields = ["name", "payslip__user__username"]
    ordering_fields = ["amount", "created"]
    ordering = ["-created"]


class MandatoryDeductionConfigurationViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = MandatoryDeductionConfiguration.objects.all()
    serializer_class = MandatoryDeductionConfigurationSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = []


class PayslipViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Payslip.objects.select_related("user").all()
    serializer_class = PayslipSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["user", "period", "month", "year", "released"]
    search_fields = ["user__username", "user__first_name", "user__last_name"]
    ordering_fields = ["year", "month", "created"]
    ordering = ["-year", "-month"]

    @action(detail=True, methods=["get"], url_path="data")
    def data(self, request, pk=None):
        payslip = self.get_object()
        return Response(payslip.get_data())

    @action(detail=True, methods=["get"], url_path="data-for-template")
    def data_for_template(self, request, pk=None):
        payslip = self.get_object()
        return Response(payslip.get_data_for_template())


class ThirteenthMonthPayViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ThirteenthMonthPay.objects.select_related("user").all()
    serializer_class = ThirteenthMonthPaySerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["user", "month", "year", "released"]
    search_fields = ["user__username", "user__first_name", "user__last_name"]
    ordering_fields = ["year", "month", "created"]
    ordering = ["-year", "-month"]
