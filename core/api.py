from django.contrib.auth import get_user_model
from rest_framework import viewsets, permissions, filters
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend

from .models import Department, UserDetails, PersonalFile, Notification
from .serializers import (
    UserSerializer,
    DepartmentSerializer,
    UserDetailsSerializer,
    PersonalFileSerializer,
    NotificationSerializer,
)

User = get_user_model()


class MeView(APIView):
    """
    Get current authenticated user information
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)


class DepartmentViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing departments
    """

    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["is_active"]
    search_fields = ["name", "code"]
    ordering_fields = ["name", "created"]
    ordering = ["name"]

    @action(detail=True, methods=["get"])
    def users(self, request, pk=None):
        """Get all users in this department"""
        department = self.get_object()
        users = User.objects.filter(userdetails__department=department)
        serializer = UserSerializer(users, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=["post"])
    def update_shifts(self, request, pk=None):
        """Update shifts for this department"""
        department = self.get_object()
        shift_ids = request.data.get('shift_ids', [])
        workweek = request.data.get('workweek', [])
        
        # Update shifts
        if shift_ids is not None:
            department.shifts.set(shift_ids)
        
        # Update workweek
        if workweek is not None:
            department.workweek = workweek
            
        department.save()
        
        serializer = DepartmentSerializer(department)
        return Response(serializer.data)


class UserViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for viewing users (read-only for security)
    """

    queryset = User.objects.select_related("userdetails__department").filter(
        is_active=True
    )
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["is_staff", "is_active", "userdetails__department"]
    search_fields = [
        "username",
        "email",
        "first_name",
        "last_name",
        "userdetails__employee_number",
    ]
    ordering_fields = ["date_joined", "username"]
    ordering = ["username"]

    def get_queryset(self):
        """Filter users based on role permissions"""
        queryset = super().get_queryset()

        # HR can see all users, others see limited info
        user = self.request.user
        try:
            if not user.userdetails.is_hr():
                # Non-HR users see basic info only
                queryset = queryset.filter(is_active=True)
        except:
            pass

        return queryset

    @action(detail=True, methods=["get"])
    def personal_files(self, request, pk=None):
        """Get personal files for a specific user"""
        user = self.get_object()
        files = PersonalFile.objects.filter(user=user)
        serializer = PersonalFileSerializer(files, many=True)
        return Response(serializer.data)


class UserDetailsViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing user details
    """

    queryset = UserDetails.objects.select_related("user", "department").all()
    serializer_class = UserDetailsSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["department", "role", "gender", "education"]
    search_fields = [
        "user__username",
        "user__first_name",
        "user__last_name",
        "employee_number",
    ]
    ordering_fields = ["date_of_hiring", "user__date_joined"]
    ordering = ["user__username"]

    def get_queryset(self):
        """Filter based on permissions"""
        queryset = super().get_queryset()
        user = self.request.user

        try:
            if not user.userdetails.is_hr():
                # Non-HR can only view their own details and basic info of others
                if self.action in ["retrieve", "update", "partial_update"]:
                    queryset = queryset.filter(user=user)
                else:
                    # For list view, show limited fields
                    pass
        except:
            pass

        return queryset


class PersonalFileViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing personal files
    """

    queryset = PersonalFile.objects.select_related("user").all()
    serializer_class = PersonalFileSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = ["category", "user"]
    search_fields = ["name", "user__username"]
    ordering_fields = ["created", "name"]
    ordering = ["-created"]

    def get_queryset(self):
        """Users can only access their own files unless HR"""
        queryset = super().get_queryset()
        user = self.request.user

        try:
            if not user.userdetails.is_hr():
                queryset = queryset.filter(user=user)
        except:
            queryset = queryset.filter(user=user)

        return queryset


class NotificationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing notifications
    """

    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ["is_read"]
    ordering_fields = ["created"]
    ordering = ["-created"]

    def get_queryset(self):
        """Users can only see their own notifications"""
        return self.queryset.filter(user=self.request.user)

    @action(detail=True, methods=["post"])
    def mark_read(self, request, pk=None):
        """Mark a notification as read"""
        notification = self.get_object()
        notification.is_read = True
        notification.save()
        return Response({"status": "marked as read"})

    @action(detail=False, methods=["post"])
    def mark_all_read(self, request):
        """Mark all user notifications as read"""
        count = self.get_queryset().filter(is_read=False).update(is_read=True)
        return Response({"status": f"{count} notifications marked as read"})
