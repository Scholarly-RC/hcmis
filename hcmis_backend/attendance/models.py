from django.conf import settings
from django.db import models
from django.utils.translation import gettext_lazy as _

from core.models import Department


# Create your models here.
class Attendance(models.Model):

    class Punch(models.TextChoices):
        TIME_IN = "IN", _("Time In")
        TIME_OUT = "OUT", _("Time Out")
        OVERTIME_IN = "OT_IN", _("Overtime In")
        OVERTIME_OUT = "OT_OUT", _("Overtime Out")

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.RESTRICT, null=True, blank=True
    )
    user_id_from_device = models.IntegerField(
        _("Attendance UID From Device"), null=True, blank=True
    )
    timestamp = models.DateTimeField(_("Attendance Timestamp"), null=True, blank=True)
    punch = models.CharField(
        _("Attendance Punch"),
        choices=Punch.choices,
        max_length=6,
        default=None,
        null=True,
        blank=True,
    )
    created = models.DateTimeField(auto_now_add=True, null=True, blank=True)
    updated = models.DateTimeField(auto_now=True, null=True, blank=True)

    class Meta:
        verbose_name_plural = "Attendances"

    def __str__(self):
        return f"{self.user_id_from_device} - {self.punch} - {self.timestamp}"


class Shift(models.Model):
    description = models.CharField(_("Shift Description"), max_length=100)
    start_time = models.TimeField(_("Shift Start Time"))
    end_time = models.TimeField(_("Shift End Time"))
    multi_day = models.BooleanField(_("Multi Day Shift"), default=False)
    departments = models.ManyToManyField(Department, related_name="shifts", blank=True)

    class Meta:
        verbose_name_plural = "Shifts"

    def __str__(self):
        return f"{self.description}: {self.start_time} - {self.end_time}"

    def get_twelve_hour_format_shift_range(self):
        if not self.start_time or not self.end_time:
            return ""
        start_12 = self.start_time.strftime("%I:%M %p")
        end_12 = self.end_time.strftime("%I:%M %p")
        return f"{start_12} - {end_12}"


class ShiftAssignment(models.Model):
    shift = models.ForeignKey(Shift, on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    date = models.DateField(_("Assignment Date"))

    created = models.DateTimeField(auto_now_add=True)
    updated = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Shift Assignments"
        unique_together = ["shift", "user", "date"]

    def __str__(self):
        return f"{self.user} - {self.shift} on {self.date}"


class DailyAttendanceRecord(models.Model):
    shift = models.ForeignKey(Shift, on_delete=models.RESTRICT)
    attendance = models.ForeignKey(Attendance, on_delete=models.RESTRICT)

    created = models.DateTimeField(auto_now_add=True, null=True, blank=True)
    updated = models.DateTimeField(auto_now=True, null=True, blank=True)

    class Meta:
        verbose_name_plural = "Daily Attendance Records"

    def __str__(self):
        return f"{self.shift} - {self.attendance}"
