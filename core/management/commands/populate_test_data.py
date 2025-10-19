import datetime
import json
from decimal import Decimal

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand

from attendance.models import (AttendanceRecord, DailyShiftRecord,
                               DailyShiftSchedule, Holiday, OverTime, Shift,
                               ShiftSwap)
from chat.models import Message
from core.models import (AppLog, BiometricDetail, Department, Notification,
                         PersonalFile, UserDetails)
from leave.models import Leave, LeaveApprover, LeaveCredit
from payroll.models import (FixedCompensation, Job,
                            MandatoryDeductionConfiguration, MinimumWage, Mp2,
                            Payslip, ThirteenthMonthPay,
                            ThirteenthMonthPayVariableDeduction,
                            VariableCompensation, VariableDeduction)
from performance.models import (Evaluation, Poll, Post, PostContent,
                                Questionnaire, SharedResource, UserEvaluation)


class Command(BaseCommand):
    help = "Populate the database with hardcoded test data"

    def handle(self, *args, **options):
        self.stdout.write("Starting test data population...")

        # Create Users
        self.stdout.write("Creating Users...")
        users_data = [
            {
                "username": f"user{i}",
                "first_name": f"First{i}",
                "last_name": f"Last{i}",
                "email": f"user{i}@example.com",
            }
            for i in range(1, 26)
        ]
        users = []
        for data in users_data:
            user = User.objects.create_user(**data, password="password123")
            users.append(user)

        # Create Superuser
        if not User.objects.filter(is_superuser=True).exists():
            User.objects.create_superuser(
                username="admin", email="admin@example.com", password="admin123"
            )
            self.stdout.write(
                self.style.SUCCESS("Superuser 'admin' created successfully.")
            )
        else:
            self.stdout.write(
                self.style.WARNING("A superuser already exists. Skipping creation.")
            )

        # Create Departments
        self.stdout.write("Creating Departments...")
        departments_data = [
            {"name": "Human Resources", "code": "HR"},
            {"name": "Information Technology", "code": "IT"},
            {"name": "Finance", "code": "FIN"},
            {"name": "Operations", "code": "OPS"},
            {"name": "Marketing", "code": "MKT"},
        ]
        departments = []
        for data in departments_data:
            dept = Department.objects.create(**data)
            departments.append(dept)

        # Create UserDetails
        self.stdout.write("Creating UserDetails...")
        roles = ["HR", "PRES", "DIR", "DH", "EMP"]
        educations = ["HS", "VC", "BA", "MA", "DR"]
        civil_statuses = ["SI", "MA", "DI", "WI", "SE"]
        religions = [
            "RC",
            "IS",
            "EV",
            "INC",
            "AG",
            "JW",
            "BAC",
            "SDA",
            "UPC",
            "BAP",
            "MET",
            "COC",
        ]
        genders = ["M", "F"]
        userdetails_data = []
        for i, user in enumerate(users):
            userdetails_data.append(
                {
                    "user": user,
                    "middle_name": f"Middle{i}",
                    "profile_picture": None,
                    "date_of_birth": datetime.date(
                        1990 + (i % 20), 1 + (i % 12), 1 + (i % 28)
                    ),
                    "gender": genders[i % 2],
                    "phone_number": f"123456789{i}",
                    "address": f"Address {i}",
                    "education": educations[i % len(educations)],
                    "degrees_earned": f"Degree {i}",
                    "civil_status": civil_statuses[i % len(civil_statuses)],
                    "religion": religions[i % len(religions)],
                    "date_of_hiring": datetime.date(2020, 1, 1 + i),
                    "employee_number": f"EMP{i:03d}",
                    "rank": f"Rank {i % 5 + 1}",
                    "department": departments[i % len(departments)],
                    "role": roles[i % len(roles)],
                    "can_modify_shift": i % 2 == 0,
                    "resignation_date": (
                        None if i % 3 != 0 else datetime.date(2023, 1, 1)
                    ),
                }
            )
        userdetails = []
        for data in userdetails_data:
            ud = UserDetails.objects.create(**data)
            userdetails.append(ud)

        # Create BiometricDetails
        self.stdout.write("Creating BiometricDetails...")
        biometric_details = []
        for i, user in enumerate(users):
            bd = BiometricDetail.objects.create(user=user, user_id_in_device=i + 1)
            biometric_details.append(bd)

        # Create Shifts
        self.stdout.write("Creating Shifts...")
        shifts_data = [
            {
                "description": "Morning Shift",
                "start_time": datetime.time(8, 0),
                "end_time": datetime.time(17, 0),
            },
            {
                "description": "Afternoon Shift",
                "start_time": datetime.time(14, 0),
                "end_time": datetime.time(23, 0),
            },
            {
                "description": "Night Shift",
                "start_time": datetime.time(22, 0),
                "end_time": datetime.time(7, 0),
            },
            {
                "description": "Split Shift",
                "start_time": datetime.time(8, 0),
                "end_time": datetime.time(12, 0),
                "start_time_2": datetime.time(13, 0),
                "end_time_2": datetime.time(17, 0),
            },
            {
                "description": "Weekend Shift",
                "start_time": datetime.time(9, 0),
                "end_time": datetime.time(18, 0),
            },
        ]
        shifts = []
        for data in shifts_data:
            shift = Shift.objects.create(**data)
            shifts.append(shift)

        # Create DailyShiftSchedules
        self.stdout.write("Creating DailyShiftSchedules...")
        daily_shift_schedules = []
        for i in range(50):
            day = (i % 28) + 1
            month = 1 + (i // 28)
            year = 2023
            if month > 12:
                month = 12
                day = min(day, 31)
            dss = DailyShiftSchedule.objects.create(
                date=datetime.date(year, month, day),
                shift=shifts[i % len(shifts)],
                user=users[i % len(users)],
            )
            daily_shift_schedules.append(dss)

        # Create DailyShiftRecords
        self.stdout.write("Creating DailyShiftRecords...")
        daily_shift_records = []
        for i in range(20):
            day = (i % 28) + 1
            dsr = DailyShiftRecord.objects.create(
                date=datetime.date(2023, 1, day),
                department=departments[i % len(departments)],
                is_approved=i % 2 == 0,
            )
            dsr.shifts.set(daily_shift_schedules[i * 2 : (i + 1) * 2])
            daily_shift_records.append(dsr)

        # Create Holidays
        self.stdout.write("Creating Holidays...")
        holidays_data = [
            {
                "name": "New Year",
                "day": 1,
                "month": 1,
                "year": 2023,
                "is_regular": True,
            },
            {
                "name": "Christmas",
                "day": 25,
                "month": 12,
                "year": 2023,
                "is_regular": True,
            },
            {
                "name": "Labor Day",
                "day": 1,
                "month": 5,
                "year": 2023,
                "is_regular": True,
            },
            {
                "name": "Independence Day",
                "day": 4,
                "month": 7,
                "year": 2023,
                "is_regular": False,
            },
        ]
        holidays = []
        for data in holidays_data:
            holiday = Holiday.objects.create(**data)
            holidays.append(holiday)

        # Create OverTimes
        self.stdout.write("Creating OverTimes...")
        statuses = ["PEND", "APP", "REK"]
        overtimes = []
        for i in range(20):
            ot = OverTime.objects.create(
                user=users[i % len(users)],
                info=f"Overtime info {i}",
                approver=users[(i + 1) % len(users)],
                date=datetime.date(2023, 1, 1 + i),
                status=statuses[i % len(statuses)],
            )
            overtimes.append(ot)

        # Create ShiftSwaps
        self.stdout.write("Creating ShiftSwaps...")
        shift_swaps = []
        for i in range(20):
            ss = ShiftSwap.objects.create(
                requested_by=users[i % len(users)],
                requested_for=users[(i + 1) % len(users)],
                info=f"Shift swap info {i}",
                current_shift=daily_shift_schedules[i % len(daily_shift_schedules)],
                requested_shift=daily_shift_schedules[
                    (i + 1) % len(daily_shift_schedules)
                ],
                approver=users[(i + 2) % len(users)],
                is_approved=i % 2 == 0,
                is_rejected=i % 3 == 0,
            )
            shift_swaps.append(ss)

        # Create Jobs
        self.stdout.write("Creating Jobs...")
        jobs_data = [
            {"title": "Software Engineer", "code": "SE", "salary_grade": 10},
            {"title": "HR Specialist", "code": "HR", "salary_grade": 8},
            {"title": "Accountant", "code": "ACC", "salary_grade": 9},
            {"title": "Manager", "code": "MGR", "salary_grade": 12},
            {"title": "Analyst", "code": "ANA", "salary_grade": 11},
        ]
        jobs = []
        for data in jobs_data:
            job = Job.objects.create(**data)
            job.department.set(departments[:2])  # Assign to first 2 departments
            jobs.append(job)

        # Create MinimumWage
        self.stdout.write("Creating MinimumWage...")
        mw = MinimumWage.objects.create(amount=Decimal("500.00"))

        # Create MandatoryDeductionConfiguration
        self.stdout.write("Creating MandatoryDeductionConfiguration...")
        mdc_config = [
            {
                "name": "SSS",
                "rate": 0.045,
                "min_compensation": 2250,
                "max_compensation": 24750,
            },
            {
                "name": "PHILHEALTH",
                "rate": 0.04,
                "min_compensation": 10000,
                "max_compensation": 60000,
            },
            {
                "name": "PAG-IBIG",
                "rate": 0.02,
                "min_compensation": 1500,
                "max_compensation": 5000,
            },
            {
                "name": "TAX",
                "brackets": [
                    {"min": 0, "max": 250000, "rate": 0.0},
                    {"min": 250000, "max": 400000, "rate": 0.15},
                ],
            },
        ]
        mdc = MandatoryDeductionConfiguration.objects.create(config=mdc_config)

        # Create Mp2
        self.stdout.write("Creating Mp2...")
        mp2 = Mp2.objects.create(amount=Decimal("100.00"))
        mp2.users.set(users[:10])  # Assign to first 10 users

        # Create FixedCompensations
        self.stdout.write("Creating FixedCompensations...")
        fixed_compensations = []
        for i in range(20):
            fc = FixedCompensation.objects.create(
                name=f"Fixed Comp {i}",
                amount=Decimal(f"{100 + i}.00"),
                month=1 + (i % 12),
                year=2023,
            )
            fc.users.set(users[i * 2 : (i + 1) * 2])
            fixed_compensations.append(fc)

        # Create Payslips
        self.stdout.write("Creating Payslips...")
        periods = ["1ST", "2ND"]
        payslips = []
        for i in range(25):
            ps = Payslip.objects.create(
                user=users[i % len(users)],
                rank=f"Rank {(i % 5) + 1}",
                salary=Decimal(f"{20000 + i*100}.00"),
                period=periods[i % 2],
                released=i % 2 == 0,
                month=1 + (i % 12),
                year=2023,
            )
            payslips.append(ps)

        # Create VariableDeductions
        self.stdout.write("Creating VariableDeductions...")
        variable_deductions = []
        for i in range(20):
            vd = VariableDeduction.objects.create(
                name=f"Variable Ded {i}",
                payslip=payslips[i % len(payslips)],
                amount=Decimal(f"{50 + i}.00"),
            )
            variable_deductions.append(vd)

        # Create VariableCompensations
        self.stdout.write("Creating VariableCompensations...")
        variable_compensations = []
        for i in range(20):
            vc = VariableCompensation.objects.create(
                name=f"Variable Comp {i}",
                payslip=payslips[i % len(payslips)],
                amount=Decimal(f"{200 + i}.00"),
            )
            variable_compensations.append(vc)

        # Create ThirteenthMonthPays
        self.stdout.write("Creating ThirteenthMonthPays...")
        thirteenth_month_pays = []
        for i in range(20):
            tmp = ThirteenthMonthPay.objects.create(
                user=users[i % len(users)],
                amount=Decimal(f"{5000 + i*100}.00"),
                month=12,
                year=2023,
                released=i % 2 == 0,
            )
            thirteenth_month_pays.append(tmp)

        # Create ThirteenthMonthPayVariableDeductions
        self.stdout.write("Creating ThirteenthMonthPayVariableDeductions...")
        thirteenth_month_pay_variable_deductions = []
        for i in range(20):
            tmpvd = ThirteenthMonthPayVariableDeduction.objects.create(
                name=f"TMP Var Ded {i}",
                thirteenth_month_pay=thirteenth_month_pays[
                    i % len(thirteenth_month_pays)
                ],
                amount=Decimal(f"{100 + i}.00"),
            )
            thirteenth_month_pay_variable_deductions.append(tmpvd)

        # Create LeaveApprovers
        self.stdout.write("Creating LeaveApprovers...")
        leave_approvers = []
        for i, dept in enumerate(departments):
            la = LeaveApprover.objects.create(
                department=dept,
                department_approver=users[i % len(users)],
                director_approver=users[(i + 1) % len(users)],
                president_approver=users[(i + 2) % len(users)],
                hr_approver=users[(i + 3) % len(users)],
            )
            leave_approvers.append(la)

        # Create Leaves
        self.stdout.write("Creating Leaves...")
        leave_types = ["PA", "UN", "WR"]
        leaves = []
        for i in range(25):
            leave = Leave.objects.create(
                user=users[i % len(users)],
                date=datetime.date(2023, 1, 1 + i),
                type=leave_types[i % len(leave_types)],
                info=f"Leave info {i}",
                first_approver_data={
                    "approver": users[(i + 1) % len(users)].id,
                    "status": "APP",
                },
                second_approver_data={
                    "approver": users[(i + 2) % len(users)].id,
                    "status": "APP",
                },
            )
            leaves.append(leave)

        # Create LeaveCredits
        self.stdout.write("Creating LeaveCredits...")
        leave_credits = []
        for i, user in enumerate(users):
            lc = LeaveCredit.objects.create(user=user, credits=15, used_credits=i % 10)
            leave_credits.append(lc)

        # Create Questionnaires
        self.stdout.write("Creating Questionnaires...")
        questionnaires_data = [
            {
                "content": {
                    "questionnaire_name": "Performance Review",
                    "questionnaire_code": "PR2023",
                    "questionnaire_content": [],
                }
            },
            {
                "content": {
                    "questionnaire_name": "Self Assessment",
                    "questionnaire_code": "SA2023",
                    "questionnaire_content": [],
                }
            },
            {
                "content": {
                    "questionnaire_name": "Peer Review",
                    "questionnaire_code": "PEER2023",
                    "questionnaire_content": [],
                }
            },
        ]
        questionnaires = []
        for data in questionnaires_data:
            q = Questionnaire.objects.create(**data)
            questionnaires.append(q)

        # Create UserEvaluations
        self.stdout.write("Creating UserEvaluations...")
        quarters = ["FQ", "SQ"]
        user_evaluations = []
        for i in range(20):
            ue = UserEvaluation.objects.create(
                evaluatee=users[i % len(users)],
                quarter=quarters[i % 2],
                year=2023,
                is_finalized=i % 2 == 0,
            )
            user_evaluations.append(ue)

        # Create Evaluations
        self.stdout.write("Creating Evaluations...")
        evaluations = []
        for i in range(25):
            ev = Evaluation.objects.create(
                evaluator=users[i % len(users)],
                user_evaluation=user_evaluations[i % len(user_evaluations)],
                questionnaire=questionnaires[i % len(questionnaires)],
                positive_feedback=f"Positive feedback {i}",
                improvement_suggestion=f"Improvement {i}",
                content_data=[],
                date_submitted=datetime.datetime.now() if i % 2 == 0 else None,
            )
            evaluations.append(ev)

        # Create Polls
        self.stdout.write("Creating Polls...")
        polls = []
        for i in range(5):
            poll = Poll.objects.create(
                name=f"Poll {i}",
                description=f"Poll description {i}",
                data=[
                    {"option1": {"voters": [1, 2], "color": "#ff0000"}},
                    {"option2": {"voters": [3], "color": "#00ff00"}},
                ],
                multiple_selection=i % 2 == 0,
                in_progress=i % 2 == 0,
            )
            polls.append(poll)

        # Create PostContents
        self.stdout.write("Creating PostContents...")
        post_contents = []
        for i in range(10):
            pc = PostContent.objects.create()
            post_contents.append(pc)

        # Create Posts
        self.stdout.write("Creating Posts...")
        posts = []
        for i in range(10):
            post = Post.objects.create(
                title=f"Post Title {i}",
                description=f"Post description {i}",
                content=f"Post content {i}",
                body=post_contents[i],
                is_active=True,
            )
            posts.append(post)

        # Create SharedResources
        self.stdout.write("Creating SharedResources...")
        shared_resources = []
        for i in range(20):
            sr = SharedResource.objects.create(
                uploader=users[i % len(users)],
                resource_name=f"Resource {i}",
                resource=None,
                resource_pdf=None,
                is_confidential=i % 2 == 0,
            )
            sr.shared_to.set(users[(i + 1) : (i + 3)])
            shared_resources.append(sr)

        # Create Messages
        self.stdout.write("Creating Messages...")
        messages = []
        for i in range(25):
            msg = Message.objects.create(
                sender=users[i % len(users)],
                receiver=users[(i + 1) % len(users)],
                message=f"Message content {i}",
                seen=i % 2 == 0,
            )
            messages.append(msg)

        # Create Notifications
        self.stdout.write("Creating Notifications...")
        notifications = []
        for i in range(25):
            notif = Notification.objects.create(
                content=f"Notification content {i}",
                date=datetime.datetime.now(),
                sender=users[i % len(users)],
                recipient=users[(i + 1) % len(users)],
                url=f"/url/{i}",
                read=i % 2 == 0,
            )
            notifications.append(notif)

        # Create PersonalFiles
        self.stdout.write("Creating PersonalFiles...")
        categories = ["D", "TOR", "E", "C", "ST", "MR", "O"]
        personal_files = []
        for i in range(25):
            pf = PersonalFile.objects.create(
                owner=users[i % len(users)],
                name=f"File {i}",
                file=None,
                category=categories[i % len(categories)],
                academic_degree="BA" if i % 2 == 0 else None,
                year=2020 + (i % 5),
            )
            personal_files.append(pf)

        # Create AppLogs
        self.stdout.write("Creating AppLogs...")
        app_logs = []
        for i in range(25):
            al = AppLog.objects.create(
                user=users[i % len(users)], details=f"Log details {i}"
            )
            app_logs.append(al)

        # Create AttendanceRecords
        self.stdout.write("Creating AttendanceRecords...")
        punches = ["IN", "OUT"]
        attendance_records = []
        for i in range(50):
            ar = AttendanceRecord.objects.create(
                user_biometric_detail=biometric_details[i % len(biometric_details)],
                user_id_from_device=i + 1,
                timestamp=datetime.datetime(2023, 1, 1, 8 + (i % 10), 0, 0),
                punch=punches[i % 2],
            )
            attendance_records.append(ar)

        self.stdout.write("Test data population completed successfully!")
