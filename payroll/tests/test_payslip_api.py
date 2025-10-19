from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from payroll.models import (
    Payslip,
    ThirteenthMonthPay,
    ThirteenthMonthPayVariableDeduction,
)


def auth(user: User) -> dict:
    tok = RefreshToken.for_user(user)
    return {"HTTP_AUTHORIZATION": f"Bearer {str(tok.access_token)}"}


class PayslipApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="p1", email="p1@example.com", password="pass1234"
        )

    def test_payslip_list_and_detail(self):
        p = Payslip.objects.create(user=self.user, period="1ST", month=2, year=2025)
        res_list = self.client.get("/api/v1/payslips/", **auth(self.user))
        self.assertEqual(res_list.status_code, status.HTTP_200_OK)
        payload = (
            res_list.data["results"]
            if isinstance(res_list.data, dict) and "results" in res_list.data
            else res_list.data
        )
        self.assertGreaterEqual(len(payload), 1)
        # detail
        res_detail = self.client.get(f"/api/v1/payslips/{p.id}/", **auth(self.user))
        self.assertEqual(res_detail.status_code, status.HTTP_200_OK)
        self.assertEqual(res_detail.data["period"], "1ST")
        self.assertIn("month_year_period", res_detail.data)

    def test_thirteenth_month_pay_list_and_detail(self):
        t = ThirteenthMonthPay.objects.create(
            user=self.user, amount=15000, month=12, year=2025
        )
        ThirteenthMonthPayVariableDeduction.objects.create(
            thirteenth_month_pay=t, name="Adjustment", amount=1000
        )
        res_list = self.client.get("/api/v1/thirteenth-month-pays/", **auth(self.user))
        self.assertEqual(res_list.status_code, status.HTTP_200_OK)
        payload = (
            res_list.data["results"]
            if isinstance(res_list.data, dict) and "results" in res_list.data
            else res_list.data
        )
        self.assertGreaterEqual(len(payload), 1)
        # detail
        res_detail = self.client.get(
            f"/api/v1/thirteenth-month-pays/{t.id}/", **auth(self.user)
        )
        self.assertEqual(res_detail.status_code, status.HTTP_200_OK)
        self.assertIn("month_year_display", res_detail.data)
        self.assertIn("total_variable_deductions", res_detail.data)

    def test_payslip_data_actions(self):
        p = Payslip.objects.create(
            user=self.user, period="1ST", month=2, year=2025, salary=20000
        )
        # Data endpoint
        res_data = self.client.get(f"/api/v1/payslips/{p.id}/data/", **auth(self.user))
        self.assertEqual(res_data.status_code, status.HTTP_200_OK)
        self.assertIn("period", res_data.data)
        self.assertIn("net_salary", res_data.data)
        # Data for template endpoint
        res_tpl = self.client.get(
            f"/api/v1/payslips/{p.id}/data-for-template/", **auth(self.user)
        )
        self.assertEqual(res_tpl.status_code, status.HTTP_200_OK)
        self.assertIn("row_data", res_tpl.data)
        self.assertIn("total_earnings", res_tpl.data)
