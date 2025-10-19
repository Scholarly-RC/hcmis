'use client';

import { Calendar, Clock, Users } from 'lucide-react';
import { Department, Holiday, DailyShiftSchedule } from '@/types/shift';

interface ShiftCalendarProps {
  year: number;
  month: number;
  department: Department;
  holidays: Holiday[];
  schedules: DailyShiftSchedule[];
  onDayClick: (day: number) => void;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function ShiftCalendar({
  year,
  month,
  department,
  holidays,
  schedules,
  onDayClick,
}: ShiftCalendarProps) {
  // Generate calendar days
  const generateCalendarDays = () => {
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }

    // Group days into weeks
    const weeks = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }

    return weeks;
  };

  const getHolidaysForDay = (day: number) => {
    return holidays.filter(holiday => holiday.day === day && holiday.month === month);
  };

  const getSchedulesForDay = (day: number) => {
    const dateStr = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    return schedules.filter(schedule => schedule.date === dateStr);
  };

  const getEmployeeCount = (day: number) => {
    return getSchedulesForDay(day).length;
  };

  const weeks = generateCalendarDays();

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden">
      {/* Calendar Header */}
      <div className="grid grid-cols-7 bg-gray-50 dark:bg-gray-700">
        {WEEKDAYS.map((weekday) => (
          <div
            key={weekday}
            className="px-4 py-3 text-center text-sm font-medium text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-600 last:border-r-0"
          >
            <span className="hidden md:block">{weekday}</span>
            <span className="md:hidden">{weekday.slice(0, 3)}</span>
          </div>
        ))}
      </div>

      {/* Calendar Body */}
      <div className="grid grid-cols-7">
        {weeks.map((week, weekIndex) =>
          week.map((day, dayIndex) => {
            if (!day) {
              return (
                <div
                  key={`empty-${weekIndex}-${dayIndex}`}
                  className="aspect-square md:aspect-auto md:h-32 border-r border-b border-gray-200 dark:border-gray-600 last:border-r-0"
                />
              );
            }

            const dayHolidays = getHolidaysForDay(day);
            const employeeCount = getEmployeeCount(day);
            const hasAssignments = employeeCount > 0;

            return (
              <button
                key={day}
                onClick={() => onDayClick(day)}
                className="aspect-square md:aspect-auto md:h-32 border-r border-b border-gray-200 dark:border-gray-600 last:border-r-0 p-2 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset"
              >
                <div className="h-full flex flex-col">
                  {/* Day Number */}
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-lg font-semibold text-gray-900 dark:text-white">
                      {day}
                    </span>
                    {hasAssignments && (
                      <div className="flex items-center text-xs text-blue-600 dark:text-blue-400">
                        <Users className="h-3 w-3 mr-1" />
                        <span>{employeeCount}</span>
                      </div>
                    )}
                  </div>

                  {/* Holiday indicator */}
                  {dayHolidays.length > 0 && (
                    <div className="mb-2">
                      {dayHolidays.map((holiday, index) => (
                        <div
                          key={holiday.id}
                          className="text-xs text-red-600 dark:text-red-400 font-medium truncate"
                          title={holiday.name}
                        >
                          {holiday.name}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Shift indicators */}
                  <div className="flex-1 flex flex-col justify-end">
                    {hasAssignments ? (
                      <div className="space-y-1">
                        {department.shifts.slice(0, 2).map((shift) => {
                          const shiftSchedules = getSchedulesForDay(day).filter(s => s.shift === shift.id);
                          if (shiftSchedules.length === 0) return null;

                          return (
                            <div
                              key={shift.id}
                              className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs px-2 py-1 rounded truncate"
                              title={`${shift.description}: ${shiftSchedules.length} employees`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="truncate">{shift.description}</span>
                                <span className="ml-1 font-medium">{shiftSchedules.length}</span>
                              </div>
                            </div>
                          );
                        })}
                        {department.shifts.length > 2 && getSchedulesForDay(day).length > 0 && (
                          <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
                            +{department.shifts.length - 2} more
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-gray-400 dark:text-gray-500 text-center">
                        No assignments
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}