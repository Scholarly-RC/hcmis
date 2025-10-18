from django.core.management.base import BaseCommand

from core.models import User


class Command(BaseCommand):
    help = "Create sample users: super admin and HR"

    def handle(self, *args, **options):
        # Create super admin
        if not User.objects.filter(username="admin").exists():
            User.objects.create_superuser(
                username="admin",
                email="admin@example.com",
                password="adminpass",
                first_name="Super",
                last_name="Admin",
            )
            self.stdout.write(
                self.style.SUCCESS("Super admin user created: admin / adminpass")
            )
        else:
            self.stdout.write(self.style.WARNING("Super admin user already exists"))

        # Create HR user
        if not User.objects.filter(username="hr_user").exists():
            user = User.objects.create_user(
                username="hr_user",
                email="hr@example.com",
                password="hrpass",
                first_name="HR",
                last_name="User",
                user_role=User.Role.HR,
            )
            self.stdout.write(self.style.SUCCESS("HR user created: hr_user / hrpass"))
        else:
            self.stdout.write(self.style.WARNING("HR user already exists"))
