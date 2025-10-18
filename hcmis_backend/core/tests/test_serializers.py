import pytest
from django.test import TestCase

from core.models import Department, User
from core.serializers import DepartmentSerializer, UserSerializer


class UserSerializerTest(TestCase):
    def setUp(self):
        self.department = Department.objects.create(name="IT Department", code="IT")

    def test_user_serialization(self):
        """Test serializing a user instance"""
        user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            first_name="John",
            last_name="Doe",
            middle_name="M",
            employee_number="EMP001",
            user_role="EMP",
            department=self.department,
        )
        serializer = UserSerializer(user)
        data = serializer.data

        self.assertEqual(data["username"], "testuser")
        self.assertEqual(data["email"], "test@example.com")
        self.assertEqual(data["first_name"], "John")
        self.assertEqual(data["last_name"], "Doe")
        self.assertEqual(data["middle_name"], "M")
        self.assertEqual(data["employee_number"], "EMP001")
        self.assertEqual(data["user_role"], "EMP")
        self.assertEqual(data["department"]["name"], "IT Department")
        self.assertEqual(data["department"]["code"], "IT")

    def test_user_deserialization(self):
        """Test deserializing user data"""
        user_data = {
            "username": "newuser",
            "email": "new@example.com",
            "password": "testpass123",
            "first_name": "Jane",
            "last_name": "Smith",
            "middle_name": "A",
            "employee_number": "EMP002",
            "user_role": "EMP",
            "department": self.department.id,
        }
        serializer = UserSerializer(data=user_data)
        self.assertTrue(serializer.is_valid())
        user = serializer.save()

        self.assertEqual(user.username, "newuser")
        self.assertEqual(user.email, "new@example.com")
        self.assertEqual(user.first_name, "Jane")

    def test_user_serializer_validation(self):
        """Test serializer validation with invalid data"""
        invalid_data = {
            "username": "testuser",
            "email": "invalid-email",
            "password": "pass",
            "first_name": "John",
            "last_name": "Doe",
        }

        serializer = UserSerializer(data=invalid_data)
        self.assertFalse(serializer.is_valid())
        self.assertIn("email", serializer.errors)


class DepartmentSerializerTest(TestCase):
    def setUp(self):
        self.department_data = {
            "name": "Human Resources",
            "code": "HR",
            "is_active": True,
        }
        self.department = Department.objects.create(**self.department_data)

    def test_department_serialization(self):
        """Test serializing a department instance"""
        serializer = DepartmentSerializer(self.department)
        data = serializer.data

        self.assertEqual(data["name"], "Human Resources")
        self.assertEqual(data["code"], "HR")
        self.assertTrue(data["is_active"])

    def test_department_deserialization(self):
        """Test deserializing department data"""
        serializer = DepartmentSerializer(data=self.department_data)
        self.assertTrue(serializer.is_valid())
        department = serializer.save()

        self.assertEqual(department.name, "Human Resources")
        self.assertEqual(department.code, "HR")
        self.assertTrue(department.is_active)
