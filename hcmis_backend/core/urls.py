from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import (TokenObtainPairView,
                                            TokenRefreshView)

from attendance import viewsets as attendance_viewsets
from core import views as core_views
from core import viewsets

app_name = "core"

router = DefaultRouter()
router.register(r"users", viewsets.UserViewSet)
router.register(r"departments", viewsets.DepartmentViewSet)
router.register(r"shifts", attendance_viewsets.ShiftViewSet)
router.register(r"shift-assignments", attendance_viewsets.ShiftAssignmentViewSet)

urlpatterns = [
    path("", core_views.user_login, name="main"),
    path("login", core_views.user_login, name="login"),
    path("logout", core_views.user_logout, name="logout"),
    path("register", core_views.user_register, name="register"),
    path(
        "set-user-password", core_views.set_new_user_password, name="set_user_password"
    ),
    # USER PROFILE #
    path(
        "profile/change-user-password",
        core_views.change_user_password,
        name="change_user_password",
    ),
    path(
        "profile/upload-user-profile-picture",
        core_views.upload_user_profile_picture,
        name="upload_user_profile_picture",
    ),
    path("profile", core_views.user_profile, name="profile"),
    # USER MANAGEMENT #
    path(
        "user-management/modify-user-biometric-details/<str:pk>",
        core_views.modify_user_biometric_details,
        name="modify_user_biometric_details",
    ),
    path(
        "user-management/modify-user-details/<str:pk>",
        core_views.modify_user_details,
        name="modify_user_details",
    ),
    path("user-management/add-new-user", core_views.add_new_user, name="add_new_user"),
    path(
        "user-management/<str:pk>/toggle-status",
        core_views.toggle_user_status,
        name="toggle_user_status",
    ),
    path(
        "user-management/bulk-add-new-users",
        core_views.bulk_add_new_users,
        name="bulk_add_new_users",
    ),
    path("user-management", core_views.user_management, name="user_management"),
    # API #
    path("api/", include(router.urls)),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
