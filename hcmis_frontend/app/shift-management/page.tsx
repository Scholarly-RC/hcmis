'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Clock, Users, Settings, Plus } from 'lucide-react';
import { shiftsApi, dailyShiftSchedulesApi, holidaysApi, departmentsApi } from '@/lib/api/shifts';
import { Shift, Holiday, Department, DailyShiftSchedule } from '@/types/shift';
import ShiftCalendar from '@/components/shift-management/ShiftCalendar';
import ShiftSettingsModal from '@/components/shift-management/ShiftSettingsModal';
import HolidaySettingsModal from '@/components/shift-management/HolidaySettingsModal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function ShiftManagementPage() {
  const router = useRouter();
  
  // State management
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [schedules, setSchedules] = useState<DailyShiftSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Modal states
  const [showShiftSettings, setShowShiftSettings] = useState(false);
  const [showHolidaySettings, setShowHolidaySettings] = useState(false);

  // Fetch initial data
  useEffect(() => {
    fetchInitialData();
  }, []);

  // Fetch calendar data when filters change
  useEffect(() => {
    if (selectedDepartment) {
      fetchCalendarData();
    }
  }, [selectedYear, selectedMonth, selectedDepartment]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Fetching initial data...');
      const [departmentsData, shiftsData] = await Promise.all([
        departmentsApi.getDepartments(),
        shiftsApi.getShifts(),
      ]);

      console.log('Departments data:', departmentsData);
      console.log('Shifts data:', shiftsData);

      // Ensure we have arrays
      const departments = Array.isArray(departmentsData) ? departmentsData : [];
      const shifts = Array.isArray(shiftsData) ? shiftsData : [];

      setDepartments(departments);
      setShifts(shifts);
      
      // Set first department as selected by default
      if (departments.length > 0) {
        setSelectedDepartment(departments[0]);
      }
    } catch (err) {
      setError('Failed to load initial data');
      console.error('Error fetching initial data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCalendarData = async () => {
    if (!selectedDepartment) return;

    try {
      const [holidaysData, schedulesData] = await Promise.all([
        holidaysApi.getHolidays({ 
          year: selectedYear, 
          month: selectedMonth 
        }),
        dailyShiftSchedulesApi.getSchedules({
          department: selectedDepartment.id,
          date: `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}`
        }),
      ]);

      setHolidays(holidaysData);
      setSchedules(schedulesData);
    } catch (err) {
      console.error('Error fetching calendar data:', err);
      setError('Failed to load calendar data');
    }
  };

  const handleDepartmentChange = (departmentId: string) => {
    const department = departments.find(d => d.id === parseInt(departmentId));
    setSelectedDepartment(department || null);
  };

  const handleAssignShift = (day: number) => {
    if (!selectedDepartment) return;
    
    const dateStr = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    router.push(`/shift-management/assign/${selectedDepartment.id}/${dateStr}`);
  };

  const refreshData = () => {
    fetchCalendarData();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div className="flex items-center mb-4 sm:mb-0">
            <Calendar className="h-8 w-8 text-blue-600 mr-3" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Shift Management
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Manage employee shifts and schedules
              </p>
            </div>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={() => setShowHolidaySettings(true)}
              className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              <Calendar className="h-4 w-4 mr-2" />
              Holidays
            </button>
            <button
              onClick={() => setShowShiftSettings(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              <Settings className="h-4 w-4 mr-2" />
              Shift Settings
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Department Selection */}
            <div>
              <label htmlFor="department" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Department
              </label>
              <select
                id="department"
                value={selectedDepartment?.id || ''}
                onChange={(e) => handleDepartmentChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value="">Select Department</option>
                {Array.isArray(departments) && departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Year Selection */}
            <div>
              <label htmlFor="year" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Year
              </label>
              <input
                type="number"
                id="year"
                min="2024"
                max="2030"
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>

            {/* Month Selection */}
            <div>
              <label htmlFor="month" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Month
              </label>
              <select
                id="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                {MONTHS.map((month, index) => (
                  <option key={index + 1} value={index + 1}>
                    {month}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Debug information */}
        {process.env.NODE_ENV === 'development' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
            <h4 className="font-semibold text-yellow-800">Debug Info:</h4>
            <p className="text-sm text-yellow-700">
              Departments: {Array.isArray(departments) ? departments.length : 'Not an array'} items
            </p>
            <p className="text-sm text-yellow-700">
              Shifts: {Array.isArray(shifts) ? shifts.length : 'Not an array'} items
            </p>
            {error && <p className="text-sm text-red-700">Error: {error}</p>}
          </div>
        )}

        {/* Calendar */}
        {selectedDepartment ? (
          <ShiftCalendar
            year={selectedYear}
            month={selectedMonth}
            department={selectedDepartment}
            holidays={holidays}
            schedules={schedules}
            onDayClick={handleAssignShift}
          />
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-12 text-center">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              {Array.isArray(departments) && departments.length > 0 ? 'Select a Department' : 'No Departments Available'}
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              {Array.isArray(departments) && departments.length > 0 
                ? 'Choose a department to view and manage shifts'
                : 'Please create departments in the system first'}
            </p>
          </div>
        )}

        {/* Modals */}
        {showShiftSettings && (
          <ShiftSettingsModal
            isOpen={showShiftSettings}
            onClose={() => setShowShiftSettings(false)}
            shifts={shifts}
            departments={departments}
            onUpdate={refreshData}
          />
        )}

        {showHolidaySettings && (
          <HolidaySettingsModal
            isOpen={showHolidaySettings}
            onClose={() => setShowHolidaySettings(false)}
            holidays={holidays}
            onUpdate={refreshData}
          />
        )}
      </div>
    </div>
  );
}