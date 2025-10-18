from datetime import datetime

import pytest
from django.core.files.base import ContentFile
from django.test import TestCase

from core.models import Department, User
from core.utils import (check_if_biometric_uid_exists, check_user_has_password,
                        date_to_string, generate_username_from_employee_id,
                        get_civil_status_list,
                        get_dict_for_user_and_user_details, get_education_list,
                        get_education_list_with_degrees_earned,
                        get_or_create_intial_user_one_to_one_fields,
                        get_religion_list,
                        get_user_profile_picture_directory_path,
                        password_validation, profile_picture_validation,
                        string_to_date, update_user_and_user_details)


class UtilsTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            first_name="John",
            last_name="Doe",
        )

    def test_check_user_has_password(self):
        """Test checking if user has password"""
        # User without password
        self.assertFalse(check_user_has_password(username="testuser"))

        # Set password
        self.user.set_password("testpass")
        self.user.save()
        self.assertTrue(check_user_has_password(username="testuser"))

        # Non-existent user
        self.assertFalse(check_user_has_password(username="nonexistent"))

    def test_generate_username_from_employee_id(self):
        """Test username generation from employee ID"""
        self.assertEqual(generate_username_from_employee_id("EMP001"), "emp-id-EMP001")
        self.assertEqual(generate_username_from_employee_id("12345"), "emp-id-12345")

    def test_password_validation(self):
        """Test password validation"""
        # Valid passwords
        errors = password_validation("password123", "password123")
        self.assertEqual(len(errors), 0)

        # Passwords don't match
        errors = password_validation("password123", "different")
        self.assertIn("Passwords does not match.", errors)

        # Password too short
        errors = password_validation("pass", "pass")
        self.assertIn("Password must be at least 5 characters", errors)

    def test_string_to_date(self):
        """Test string to date conversion"""
        date_obj = string_to_date("2023-01-01")
        self.assertEqual(date_obj.year, 2023)
        self.assertEqual(date_obj.month, 1)
        self.assertEqual(date_obj.day, 1)

    def test_date_to_string(self):
        """Test date to string conversion"""
        from datetime import date

        date_obj = date(2023, 1, 1)
        self.assertEqual(date_to_string(date_obj), "2023-01-01")
        self.assertEqual(date_to_string(None), "")

    def test_profile_picture_validation(self):
        """Test profile picture validation"""
        # Valid image
        valid_image = ContentFile(b"fake image data", name="test.jpg")
        error = profile_picture_validation(valid_image)
        self.assertIsNone(error)

        # Invalid file type
        invalid_image = ContentFile(b"fake data", name="test.txt")
        error = profile_picture_validation(invalid_image)
        self.assertIn("File should be a JPEG or PNG image", error)

        # File too large (mock)
        large_image = ContentFile(b"x" * (2 * 1024 * 1024), name="large.jpg")  # 2MB
        error = profile_picture_validation(large_image)
        self.assertIn("File size should be under 1MB", error)

    def test_get_user_profile_picture_directory_path(self):
        """Test profile picture directory path generation"""
        path = get_user_profile_picture_directory_path(self.user, "test.jpg")
        self.assertIn(str(self.user.id), path)
        self.assertIn("profile_picture", path)
        self.assertTrue(path.endswith(".jpg"))

    def test_get_dict_for_user_and_user_details(self):
        """Test splitting querydict into user and user_details dicts"""
        from django.http import QueryDict

        dept = Department.objects.create(name="Test Dept", code="TD")
        querydict = QueryDict(
            f"first_name=John&last_name=Doe&address=123%20Main%20St&department={dept.id}"
        )

        user_dict, user_details_dict = get_dict_for_user_and_user_details(querydict)

        self.assertEqual(user_dict["first_name"], "John")
        self.assertEqual(user_dict["last_name"], "Doe")
        self.assertEqual(user_details_dict["address"], "123 Main St")
        self.assertEqual(user_details_dict["department"], dept)

    def test_get_education_list(self):
        """Test getting education choices"""
        education_list = get_education_list()
        self.assertIsInstance(education_list, list)
        self.assertGreater(len(education_list), 0)

    def test_get_education_list_with_degrees_earned(self):
        """Test getting education choices that require degrees earned"""
        degrees_list = get_education_list_with_degrees_earned()
        self.assertIsInstance(degrees_list, list)
        self.assertIn("BA", degrees_list)
        self.assertIn("MA", degrees_list)

    def test_get_civil_status_list(self):
        """Test getting civil status choices"""
        civil_status_list = get_civil_status_list()
        self.assertIsInstance(civil_status_list, list)
        self.assertGreater(len(civil_status_list), 0)

    def test_get_religion_list(self):
        """Test getting religion choices"""
        religion_list = get_religion_list()
        self.assertIsInstance(religion_list, list)
        self.assertGreater(len(religion_list), 0)

    def test_get_or_create_initial_user_one_to_one_fields(self):
        """Test creating one-to-one related fields"""
        result = get_or_create_intial_user_one_to_one_fields(self.user)
        self.assertEqual(len(result), 0)  # Models don't exist, returns empty

    def test_check_if_biometric_uid_exists(self):
        """Test checking if biometric UID exists"""
        # Since BiometricDetail model doesn't exist, always returns False
        exists = check_if_biometric_uid_exists(self.user, "12345")
        self.assertFalse(exists)
