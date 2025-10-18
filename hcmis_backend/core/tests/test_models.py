from datetime import date

import pytest
from django.test import TestCase

from core.models import Department, User


class UserModelTest(TestCase):
    def setUp(self):
        self.department = Department.objects.create(
            name="IT Department", code="IT", is_active=True
        )
        self.user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            first_name="John",
            last_name="Doe",
            middle_name="M",
            date_of_birth=date(1990, 1, 1),
            date_of_hiring=date(2020, 1, 1),
            employee_number="EMP001",
            user_role=User.Role.EMPLOYEE,
            department=self.department,
        )

    def test_user_creation(self):
        """Test that a user can be created with all fields"""
        self.assertEqual(self.user.username, "testuser")
        self.assertEqual(self.user.email, "test@example.com")
        self.assertEqual(self.user.first_name, "John")
        self.assertEqual(self.user.last_name, "Doe")
        self.assertEqual(self.user.middle_name, "M")
        self.assertEqual(self.user.get_full_name(), "John M Doe")
        self.assertEqual(self.user.get_user_fullname(), "John M. Doe")
        self.assertEqual(self.user.get_user_complete_fullname(), "John M Doe")

    def test_user_age_calculation(self):
        """Test age calculation from date of birth"""
        age = self.user.get_age()
        expected_age = date.today().year - 1990
        self.assertEqual(age, expected_age)

    def test_years_in_service(self):
        """Test years and months in service calculation"""
        years, months = self.user.get_years_and_months_in_service()
        expected_years = date.today().year - 2020
        self.assertEqual(years, expected_years)

    def test_user_role_methods(self):
        """Test role checking methods"""
        self.assertTrue(self.user.is_employee())
        self.assertFalse(self.user.is_hr())
        self.assertFalse(self.user.is_department_head())

        # Test HR role
        hr_user = User.objects.create_user(
            username="hruser", email="hr@example.com", user_role=User.Role.HR
        )
        self.assertTrue(hr_user.is_hr())
        self.assertFalse(hr_user.is_employee())

    def test_date_string_methods(self):
        """Test date to string conversion methods"""
        self.assertEqual(self.user.str_date_of_birth(), "1990-01-01")
        self.assertEqual(self.user.str_date_of_hiring(), "2020-01-01")

        # Test with None dates
        user_no_dates = User.objects.create_user(username="nodates")
        self.assertEqual(user_no_dates.str_date_of_birth(), "")
        self.assertEqual(user_no_dates.str_date_of_hiring(), "")


class DepartmentModelTest(TestCase):
    def test_department_creation(self):
        """Test department creation"""
        dept = Department.objects.create(
            name="Human Resources", code="HR", is_active=True
        )
        self.assertEqual(dept.name, "Human Resources")
        self.assertEqual(dept.code, "HR")
        self.assertTrue(dept.is_active)
        self.assertEqual(str(dept), "Human Resources")

    def test_department_defaults(self):
        """Test department default values"""
        dept = Department.objects.create(name="Finance")
        self.assertTrue(dept.is_active)
        self.assertIsNotNone(dept.created)
        self.assertIsNotNone(dept.updated)
