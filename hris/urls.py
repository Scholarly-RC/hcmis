from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework import routers
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenVerifyView,
    TokenBlacklistView,
)

from core.api import (
    MeView,
    DepartmentViewSet,
    UserViewSet,
    UserDetailsViewSet,
    PersonalFileViewSet,
    NotificationViewSet,
)
from attendance.api import (
    AttendanceRecordViewSet,
    ShiftViewSet,
    DailyShiftScheduleViewSet,
    DailyShiftRecordViewSet,
    HolidayViewSet,
)
from leave.api import (
    LeaveApproverViewSet,
    LeaveViewSet,
    LeaveCreditViewSet,
)
from payroll.api import (
    JobViewSet,
    Mp2ViewSet,
    MinimumWageViewSet,
    FixedCompensationViewSet,
    VariableCompensationViewSet,
    MandatoryDeductionConfigurationViewSet,
    PayslipViewSet,
    ThirteenthMonthPayViewSet,
)
from hris import views as hris_views

# Create DRF router for API endpoints
router = routers.DefaultRouter()
# Core endpoints
router.register(r"departments", DepartmentViewSet)
router.register(r"users", UserViewSet)
router.register(r"user-details", UserDetailsViewSet)
router.register(r"personal-files", PersonalFileViewSet)
router.register(r"notifications", NotificationViewSet)
# Attendance endpoints
router.register(r"attendance-records", AttendanceRecordViewSet)
router.register(r"shifts", ShiftViewSet)
router.register(r"daily-shift-schedules", DailyShiftScheduleViewSet)
router.register(r"daily-shift-records", DailyShiftRecordViewSet)
router.register(r"holidays", HolidayViewSet)
# Leave endpoints
router.register(r"leave-approvers", LeaveApproverViewSet)
router.register(r"leaves", LeaveViewSet)
router.register(r"leave-credits", LeaveCreditViewSet)
# Payroll endpoints
router.register(r"jobs", JobViewSet)
router.register(r"mp2", Mp2ViewSet)
router.register(r"minimum-wage", MinimumWageViewSet)
router.register(r"fixed-compensations", FixedCompensationViewSet)
router.register(r"variable-compensations", VariableCompensationViewSet)
router.register(r"mandatory-deduction-config", MandatoryDeductionConfigurationViewSet)
router.register(r"payslips", PayslipViewSet)
router.register(r"thirteenth-month-pays", ThirteenthMonthPayViewSet)

urlpatterns = [
    path("admin/", admin.site.urls),
    # API Authentication endpoints
    path("api/v1/auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path(
        "api/v1/auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"
    ),
    path("api/v1/auth/token/verify/", TokenVerifyView.as_view(), name="token_verify"),
    path(
        "api/v1/auth/token/blacklist/",
        TokenBlacklistView.as_view(),
        name="token_blacklist",
    ),
    path("api/v1/auth/me/", MeView.as_view(), name="auth_me"),
    # Core API endpoints
    path("api/v1/", include(router.urls)),
    # Legacy HTML routes (keep for now during migration)
    path("attendance/", include("attendance.urls", namespace="attendance")),
    path("leave/", include("leave.urls", namespace="leave")),
    path(
        "payroll/",
        include("payroll.urls", namespace="payroll"),
    ),
    path(
        "performance-and-learning/",
        include("performance.urls", namespace="performance"),
    ),
    path(
        "reports_and_analytics/",
        include("reports_and_analytics.urls", namespace="reports_and_analytics"),
    ),
    path("", include("core.urls", namespace="core")),
    path("prose/", include("prose.urls")),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)

urlpatterns += [
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema")),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema")),
]
