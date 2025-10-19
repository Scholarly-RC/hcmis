from datetime import date, time

import pytest
from django.test import TestCase
from rest_framework.test import APITestCase

from core.models import Department, User

from .models import Shift, ShiftAssignment
from .serializers import ShiftAssignmentSerializer, ShiftSerializer


class ShiftModelTest(TestCase):
    def setUp(self):
        self.department = Department.objects.create(
            name="IT Department", code="IT", is_active=True
        )
        self.shift = Shift.objects.create(
            description="Morning Shift",
            start_time=time(9, 0),
            end_time=time(17, 0),
            multi_day=False,
        )
        self.shift.departments.add(self.department)

    def test_shift_creation(self):
        """Test that a shift can be created with all fields"""
        self.assertEqual(self.shift.description, "Morning Shift")
        self.assertEqual(self.shift.start_time, time(9, 0))
        self.assertEqual(self.shift.end_time, time(17, 0))
        self.assertFalse(self.shift.multi_day)
        self.assertIn(self.department, self.shift.departments.all())

    def test_shift_str(self):
        """Test shift string representation"""
        expected = "Morning Shift: 09:00:00 - 17:00:00"
        self.assertEqual(str(self.shift), expected)

    def test_shift_twelve_hour_format(self):
        """Test 12-hour format method"""
        expected = "09:00 AM - 05:00 PM"
        self.assertEqual(self.shift.get_twelve_hour_format_shift_range(), expected)


class ShiftAssignmentModelTest(TestCase):
    def setUp(self):
        self.department = Department.objects.create(
            name="IT Department", code="IT", is_active=True
        )
        self.user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            first_name="John",
            last_name="Doe",
            employee_number="EMP001",
            department=self.department,
        )
        self.shift = Shift.objects.create(
            description="Morning Shift",
            start_time=time(9, 0),
            end_time=time(17, 0),
        )
        self.assignment = ShiftAssignment.objects.create(
            shift=self.shift,
            user=self.user,
            date=date.today(),
        )

    def test_assignment_creation(self):
        """Test that an assignment can be created"""
        self.assertEqual(self.assignment.shift, self.shift)
        self.assertEqual(self.assignment.user, self.user)
        self.assertEqual(self.assignment.date, date.today())

    def test_assignment_str(self):
        """Test assignment string representation"""
        expected = f"{self.user} - {self.shift} on {date.today()}"
        self.assertEqual(str(self.assignment), expected)


class ShiftSerializerTest(TestCase):
    def setUp(self):
        self.department = Department.objects.create(
            name="IT Department", code="IT", is_active=True
        )
        self.shift = Shift.objects.create(
            description="Morning Shift",
            start_time=time(9, 0),
            end_time=time(17, 0),
        )
        self.shift.departments.add(self.department)

    def test_shift_serializer(self):
        """Test shift serialization"""
        serializer = ShiftSerializer(self.shift)
        data = serializer.data
        self.assertEqual(data["description"], "Morning Shift")
        self.assertEqual(data["start_time"], "09:00:00")
        self.assertEqual(data["end_time"], "17:00:00")
        self.assertEqual(len(data["departments"]), 1)
        self.assertEqual(data["departments"][0]["name"], "IT Department")


class ShiftAssignmentSerializerTest(TestCase):
    def setUp(self):
        self.department = Department.objects.create(
            name="IT Department", code="IT", is_active=True
        )
        self.user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            first_name="John",
            last_name="Doe",
            employee_number="EMP001",
            department=self.department,
        )
        self.shift = Shift.objects.create(
            description="Morning Shift",
            start_time=time(9, 0),
            end_time=time(17, 0),
        )
        self.assignment = ShiftAssignment.objects.create(
            shift=self.shift,
            user=self.user,
            date=date.today(),
        )

    def test_assignment_serializer(self):
        """Test assignment serialization"""
        serializer = ShiftAssignmentSerializer(self.assignment)
        data = serializer.data
        self.assertEqual(data["date"], str(date.today()))
        self.assertEqual(data["shift_details"]["description"], "Morning Shift")
        self.assertEqual(data["user_details"]["username"], "testuser")


class ShiftAPITest(APITestCase):
    def setUp(self):
        self.department = Department.objects.create(
            name="IT Department", code="IT", is_active=True
        )
        self.user = User.objects.create_superuser(
            username="admin",
            email="admin@example.com",
            password="password",
        )
        self.client.force_authenticate(user=self.user)
        self.shift = Shift.objects.create(
            description="Morning Shift",
            start_time=time(9, 0),
            end_time=time(17, 0),
        )

    def test_shift_list(self):
        """Test GET /api/shifts/"""
        response = self.client.get("/api/shifts/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_shift_create(self):
        """Test POST /api/shifts/"""
        data = {
            "description": "Evening Shift",
            "start_time": "18:00:00",
            "end_time": "02:00:00",
            "multi_day": True,
            "departments": [self.department.id],
        }
        response = self.client.post("/api/shifts/", data)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Shift.objects.count(), 2)


class ShiftAssignmentAPITest(APITestCase):
    def setUp(self):
        self.department = Department.objects.create(
            name="IT Department", code="IT", is_active=True
        )
        self.user = User.objects.create_superuser(
            username="admin",
            email="admin@example.com",
            password="password",
        )
        self.employee = User.objects.create_user(
            username="employee",
            email="emp@example.com",
            first_name="Jane",
            last_name="Smith",
            employee_number="EMP002",
            department=self.department,
        )
        self.client.force_authenticate(user=self.user)
        self.shift = Shift.objects.create(
            description="Morning Shift",
            start_time=time(9, 0),
            end_time=time(17, 0),
        )

    def test_assignment_list(self):
        """Test GET /api/shift-assignments/"""
        response = self.client.get("/api/shift-assignments/")
        self.assertEqual(response.status_code, 200)

    def test_assignment_create(self):
        """Test POST /api/shift-assignments/"""
        data = {
            "shift": self.shift.id,
            "user": self.employee.id,
            "date": str(date.today()),
        }
        response = self.client.post("/api/shift-assignments/", data)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(ShiftAssignment.objects.count(), 1)
