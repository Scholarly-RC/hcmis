from openpyxl import load_workbook
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.filters import SearchFilter
from rest_framework.response import Response

from .models import Department, User
from .serializers import DepartmentSerializer, UserSerializer
from .utils import (generate_username_from_employee_id,
                    get_or_create_intial_user_one_to_one_fields)


class IsHROrSuperuser(permissions.BasePermission):
    """
    Custom permission to only allow HR users or superusers to manage users.
    """

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and (request.user.is_hr() or request.user.is_superuser)
        )


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    filter_backends = [SearchFilter]
    search_fields = ["first_name", "last_name", "email", "department__name"]
    permission_classes = [IsHROrSuperuser]

    def get_queryset(self):
        return User.objects.exclude(id=self.request.user.id).exclude(is_superuser=True)

    @action(detail=False, methods=["get"])
    def me(self, request):
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)

    @action(detail=True, methods=["patch"])
    def toggle_status(self, request, pk=None):
        user = self.get_object()
        user.is_active = not user.is_active
        user.save()
        return Response({"status": "success"})

    @action(detail=False, methods=["post"])
    def bulk_import(self, request):
        if not request.FILES.get("user_list"):
            return Response({"error": "No file provided"}, status=400)

        excel_file = request.FILES["user_list"]
        try:
            wb = load_workbook(excel_file)
            sheet = wb.active
            new_user_counter = 0
            for row in sheet.iter_rows(min_row=2, values_only=True):
                if len(row) < 2:
                    continue
                email, employee_id = row[0], row[1]
                if not email or not employee_id:
                    continue
                user, created = User.objects.get_or_create(
                    email=email,
                    defaults={
                        "username": generate_username_from_employee_id(employee_id)
                    },
                )
                if created:
                    new_user_counter += 1
                    get_or_create_intial_user_one_to_one_fields(user)
            return Response(
                {"message": f"{new_user_counter} users successfully added."}
            )
        except Exception as e:
            return Response({"error": str(e)}, status=400)


class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    filter_backends = [SearchFilter]
    search_fields = ["name", "code"]
    permission_classes = [IsHROrSuperuser]
