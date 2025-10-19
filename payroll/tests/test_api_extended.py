from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from payroll.models import (
    FixedCompensation,
    VariableCompensation,
    MandatoryDeductionConfiguration,
    Payslip,
)


def auth_headers(user: User) -> dict:
    refresh = RefreshToken.for_user(user)
    return {"HTTP_AUTHORIZATION": f"Bearer {str(refresh.access_token)}"}


class PayrollExtendedApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="u1", email="u1@example.com", password="pass1234"
        )

    def test_fixed_compensation_list_includes_semi_monthly_amount(self):
        fc = FixedCompensation.objects.create(
            name="Allowance", amount=2000, month=1, year=2025
        )
        fc.users.add(self.user)

        res = self.client.get("/api/v1/fixed-compensations/", **auth_headers(self.user))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        payload = (
            res.data["results"]
            if isinstance(res.data, dict) and "results" in res.data
            else res.data
        )
        self.assertGreaterEqual(len(payload), 1)
        self.assertIn("semi_monthly_amount", payload[0])
        self.assertEqual(float(payload[0]["semi_monthly_amount"]), 1000.0)

    def test_variable_compensation_list(self):
        # Needs a payslip to attach to
        payslip = Payslip.objects.create(
            user=self.user, period="1ST", month=1, year=2025
        )
        VariableCompensation.objects.create(name="OT", amount=500, payslip=payslip)
        res = self.client.get(
            "/api/v1/variable-compensations/", **auth_headers(self.user)
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        payload = (
            res.data["results"]
            if isinstance(res.data, dict) and "results" in res.data
            else res.data
        )
        self.assertGreaterEqual(len(payload), 1)
        self.assertEqual(payload[0]["name"], "OT")

    def test_mandatory_deduction_configuration_list(self):
        MandatoryDeductionConfiguration.objects.create(config=[])
        res = self.client.get(
            "/api/v1/mandatory-deduction-config/", **auth_headers(self.user)
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        payload = (
            res.data["results"]
            if isinstance(res.data, dict) and "results" in res.data
            else res.data
        )
        self.assertGreaterEqual(len(payload), 1)
