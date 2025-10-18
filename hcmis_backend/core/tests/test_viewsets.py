import pytest
from django.contrib.auth.models import Permission
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Department, User


class UserViewSetTest(APITestCase):
    def setUp(self):
        self.department = Department.objects.create(name="IT Department", code="IT")
        self.user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            first_name="John",
            last_name="Doe",
            employee_number="EMP001",
            user_role=User.Role.HR,
        )
        # Create another user for testing
        self.other_user = User.objects.create_user(
            username="otheruser",
            email="other@example.com",
            first_name="Jane",
            last_name="Smith",
            employee_number="EMP002",
        )
        # Add necessary permissions for User model
        add_user_perm = Permission.objects.get(codename="add_user")
        change_user_perm = Permission.objects.get(codename="change_user")
        delete_user_perm = Permission.objects.get(codename="delete_user")
        self.user.user_permissions.add(
            add_user_perm, change_user_perm, delete_user_perm
        )
        self.client.force_authenticate(user=self.user)

    def test_list_users(self):
        """Test listing users"""
        url = reverse("core:user-list")
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(response.data), 1)

    def test_retrieve_user(self):
        """Test retrieving a specific user"""
        url = reverse("core:user-detail", kwargs={"pk": self.other_user.pk})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["username"], "otheruser")

    def test_create_user(self):
        """Test creating a new user"""
        url = reverse("core:user-list")
        data = {
            "username": "newuser",
            "email": "new@example.com",
            "first_name": "Jane",
            "last_name": "Smith",
            "password": "testpass123",
        }
        response = self.client.post(url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(User.objects.count(), 3)

    def test_update_user(self):
        """Test updating a user"""
        url = reverse("core:user-detail", kwargs={"pk": self.other_user.pk})
        data = {"first_name": "Johnny", "last_name": "Smith"}
        response = self.client.patch(url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.other_user.refresh_from_db()
        self.assertEqual(self.other_user.first_name, "Johnny")

    def test_update_user_with_department(self):
        """Test updating a user with department"""
        url = reverse("core:user-detail", kwargs={"pk": self.other_user.pk})
        data = {"first_name": "Updated", "department": self.department.pk}
        response = self.client.patch(url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.other_user.refresh_from_db()
        self.assertEqual(self.other_user.first_name, "Updated")
        self.assertEqual(self.other_user.department, self.department)

    def test_toggle_user_status(self):
        """Test toggling user status"""
        url = reverse("core:user-toggle-status", kwargs={"pk": self.other_user.pk})
        response = self.client.patch(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.other_user.refresh_from_db()
        self.assertFalse(self.other_user.is_active)

    def test_bulk_import_users(self):
        """Test bulk importing users"""
        from io import BytesIO

        from openpyxl import Workbook

        wb = Workbook()
        ws = wb.active
        ws.append(["Email", "Employee ID"])
        ws.append(["bulk@example.com", "EMP003"])
        bio = BytesIO()
        wb.save(bio)
        bio.seek(0)
        url = reverse("core:user-bulk-import")
        response = self.client.post(url, {"user_list": bio}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("users successfully added", response.data["message"])

    def test_create_user_non_hr_forbidden(self):
        """Test that non-HR users cannot create users"""
        # Create a non-HR user
        non_hr_user = User.objects.create_user(
            username="employee",
            email="employee@example.com",
            first_name="Jane",
            last_name="Employee",
            employee_number="EMP002",
            user_role=User.Role.EMPLOYEE,  # Not HR
        )
        self.client.force_authenticate(user=non_hr_user)
        url = reverse("core:user-list")
        data = {
            "username": "newuser",
            "email": "new@example.com",
            "first_name": "Jane",
            "last_name": "Smith",
            "password": "testpass123",
        }
        response = self.client.post(url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_create_user_frontend_payload(self):
        """Test creating a user with frontend-like payload (no username, with employee_id)"""
        url = reverse("core:user-list")
        data = {
            "first_name": "Jane",
            "last_name": "Smith",
            "email": "frontend@example.com",
            "employee_id": "EMP123",
            "password": "password123",
        }
        response = self.client.post(url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(User.objects.filter(email="frontend@example.com").count(), 1)


class DepartmentViewSetTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="admin", email="admin@example.com", user_role=User.Role.HR
        )
        # Add necessary permissions for Department model
        add_dept_perm = Permission.objects.get(codename="add_department")
        change_dept_perm = Permission.objects.get(codename="change_department")
        delete_dept_perm = Permission.objects.get(codename="delete_department")
        self.user.user_permissions.add(
            add_dept_perm, change_dept_perm, delete_dept_perm
        )
        self.client.force_authenticate(user=self.user)
        self.department = Department.objects.create(name="HR Department", code="HR")

    def test_list_departments(self):
        """Test listing departments"""
        url = reverse("core:department-list")
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(response.data), 1)

    def test_retrieve_department(self):
        """Test retrieving a specific department"""
        url = reverse("core:department-detail", kwargs={"pk": self.department.pk})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["name"], "HR Department")

    def test_create_department(self):
        """Test creating a new department"""
        url = reverse("core:department-list")
        data = {"name": "Finance Department", "code": "FIN", "is_active": True}
        response = self.client.post(url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Department.objects.count(), 2)

    def test_update_department(self):
        """Test updating a department"""
        url = reverse("core:department-detail", kwargs={"pk": self.department.pk})
        data = {"name": "Human Resources Department"}
        response = self.client.patch(url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.department.refresh_from_db()
        self.assertEqual(self.department.name, "Human Resources Department")
