from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from core.models import Department
from payroll.models import Job, Mp2, MinimumWage


def auth_headers_for(user: User) -> dict:
    refresh = RefreshToken.for_user(user)
    access = str(refresh.access_token)
    return {"HTTP_AUTHORIZATION": f"Bearer {access}"}


class PayrollApiTests(APITestCase):
    def setUp(self):
        # Create users
        self.hr_user = User.objects.create_user(
            username="hr", email="hr@example.com", password="pass1234", is_staff=True
        )
        self.regular_user = User.objects.create_user(
            username="emp", email="emp@example.com", password="pass1234"
        )

        # Create basic data
        self.dept = Department.objects.create(
            name="Engineering", code="ENG", is_active=True
        )

    def test_jobs_list_and_retrieve_requires_auth(self):
        url = "/api/v1/jobs/"
        res = self.client.get(url)
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_jobs_list_and_retrieve_with_auth(self):
        # Arrange
        job = Job.objects.create(title="Developer", code="DEV", salary_grade=10)
        job.department.add(self.dept)

        # Act
        headers = auth_headers_for(self.hr_user)
        res_list = self.client.get("/api/v1/jobs/", **headers)
        res_detail = self.client.get(f"/api/v1/jobs/{job.id}/", **headers)

        # Assert
        self.assertEqual(res_list.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(res_list.data.get("count", 0), 1)
        self.assertEqual(res_detail.status_code, status.HTTP_200_OK)
        self.assertEqual(res_detail.data["code"], "DEV")
        self.assertEqual(res_detail.data["title"], "Developer")

    def test_jobs_salary_data_action(self):
        # Arrange
        job = Job.objects.create(title="QA", code="QA", salary_grade=5)

        # Act
        headers = auth_headers_for(self.hr_user)
        res = self.client.get(f"/api/v1/jobs/{job.id}/salary-data/", **headers)

        # Assert
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIsInstance(res.data, list)
        self.assertGreater(len(res.data), 0)
        # Ensure expected keys exist in the first item
        first = res.data[0]
        self.assertIsInstance(first, dict)

    def test_mp2_list_includes_semi_monthly_amount(self):
        # Arrange
        mp2 = Mp2.objects.create(amount=1000)
        mp2.users.add(self.hr_user)

        headers = auth_headers_for(self.hr_user)
        res = self.client.get("/api/v1/mp2/", **headers)

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        # supports pagination; handle both list and pagination
        payload = res.data
        if isinstance(payload, dict) and "results" in payload:
            item = payload["results"][0]
        else:
            item = payload[0]
        self.assertIn("semi_monthly_amount", item)
        self.assertEqual(float(item["semi_monthly_amount"]), 500.0)

    def test_minimum_wage_list(self):
        MinimumWage.objects.create(amount=610)
        headers = auth_headers_for(self.hr_user)
        res = self.client.get("/api/v1/minimum-wage/", **headers)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        payload = res.data
        if isinstance(payload, dict) and "results" in payload:
            self.assertGreaterEqual(payload["count"], 1)
        else:
            self.assertGreaterEqual(len(payload), 1)
