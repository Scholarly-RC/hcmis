'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Calendar, Users, Search, UserPlus, UserMinus } from 'lucide-react';
import { 
  dailyShiftSchedulesApi, 
  departmentsApi, 
  usersApi 
} from '@/lib/api/shifts';
import { Department, DailyShiftSchedule, Shift, EmployeeAssignment } from '@/types/shift';
import { User } from '@/types/user';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import EmployeeShiftCard from '@/components/shift-management/EmployeeShiftCard';

interface AssignShiftPageParams {
  departmentId: string;
  date: string;
}

export default function AssignShiftPage() {
  const router = useRouter();
  const params = useParams() as unknown as AssignShiftPageParams;
  
  const [department, setDepartment] = useState<Department | null>(null);
  const [employees, setEmployees] = useState<User[]>([]);
  const [schedules, setSchedules] = useState<DailyShiftSchedule[]>([]);
  const [employeeAssignments, setEmployeeAssignments] = useState<EmployeeAssignment[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const departmentId = parseInt(params.departmentId);
  const selectedDate = new Date(params.date);

  useEffect(() => {
    fetchData();
  }, [departmentId, params.date]);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      const [departmentData, employeesData, schedulesData] = await Promise.all([
        departmentsApi.getDepartments(),
        usersApi.getEmployeesByDepartment(departmentId),
        dailyShiftSchedulesApi.getSchedules({
          date: params.date,
          department: departmentId,
        }),
      ]);

      const currentDepartment = departmentData.find(d => d.id === departmentId);
      setDepartment(currentDepartment || null);
      setEmployees(employeesData);
      setSchedules(schedulesData);

      // Create employee assignments structure
      if (currentDepartment) {
        const assignments: EmployeeAssignment[] = currentDepartment.shifts.map(shift => {
          const assignedUsers = schedulesData
            .filter(schedule => schedule.shift === shift.id)
            .map(schedule => employeesData.find(emp => emp.id === schedule.user))
            .filter(Boolean) as User[];

          return {
            shift,
            assigned_users: assignedUsers,
          };
        });

        setEmployeeAssignments(assignments);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load shift assignment data');
    } finally {
      setLoading(false);
    }
  };

  const getUnassignedEmployees = () => {
    const assignedUserIds = schedules.map(schedule => schedule.user);
    return employees.filter(emp => !assignedUserIds.includes(emp.id));
  };

  const getFilteredEmployees = (targetEmployees: User[]) => {
    if (!searchTerm) return targetEmployees;
    return targetEmployees.filter(emp =>
      emp.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.username.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const handleAssignEmployee = async (shiftId: number, userId: number) => {
    try {
      setSaving(true);
      await dailyShiftSchedulesApi.createSchedule({
        date: params.date,
        shift: shiftId,
        user: userId,
      });
      
      // Refresh data
      await fetchData();
    } catch (err) {
      console.error('Error assigning employee:', err);
      alert('Failed to assign employee to shift');
    } finally {
      setSaving(false);
    }
  };

  const handleUnassignEmployee = async (scheduleId: number) => {
    try {
      setSaving(true);
      await dailyShiftSchedulesApi.deleteSchedule(scheduleId);
      
      // Refresh data
      await fetchData();
    } catch (err) {
      console.error('Error unassigning employee:', err);
      alert('Failed to unassign employee from shift');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkAssign = async (shiftId: number, assign: boolean) => {
    try {
      setSaving(true);
      const unassignedEmployees = getFilteredEmployees(getUnassignedEmployees());
      
      if (assign) {
        // Assign all unassigned employees to this shift
        const assignments = unassignedEmployees.map(emp => ({
          date: params.date,
          shift: shiftId,
          user: emp.id,
        }));

        await Promise.all(
          assignments.map(assignment =>
            dailyShiftSchedulesApi.createSchedule(assignment)
          )
        );
      } else {
        // Unassign all employees from this shift
        const assignment = employeeAssignments.find(a => a.shift.id === shiftId);
        if (assignment) {
          const schedulesToDelete = schedules.filter(s => 
            s.shift === shiftId && 
            assignment.assigned_users.some(u => u.id === s.user)
          );

          await Promise.all(
            schedulesToDelete.map(schedule =>
              dailyShiftSchedulesApi.deleteSchedule(schedule.id)
            )
          );
        }
      }
      
      // Refresh data
      await fetchData();
    } catch (err) {
      console.error('Error with bulk assignment:', err);
      alert('Failed to perform bulk assignment');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  if (error || !department) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Department not found'}</p>
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const unassignedEmployees = getFilteredEmployees(getUnassignedEmployees());

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center mb-8">
          <button
            onClick={() => router.back()}
            className="flex items-center text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white mr-4"
          >
            <ArrowLeft className="h-5 w-5 mr-1" />
            Back
          </button>
          <div className="flex items-center">
            <Calendar className="h-8 w-8 text-blue-600 mr-3" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Assign Shifts
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                {department.name} • {formatDate(selectedDate)}
              </p>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6">
          <div className="relative max-w-md mx-auto">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search employees..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
        </div>

        {/* Shift Cards */}
        {employeeAssignments.length > 0 ? (
          <div className="grid lg:grid-cols-3 gap-6">
            {employeeAssignments.map((assignment) => (
              <EmployeeShiftCard
                key={assignment.shift.id}
                assignment={assignment}
                unassignedEmployees={unassignedEmployees}
                schedules={schedules}
                onAssignEmployee={handleAssignEmployee}
                onUnassignEmployee={handleUnassignEmployee}
                onBulkAssign={handleBulkAssign}
                saving={saving}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-12 text-center">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No Shifts Available
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              This department has no shifts configured. Please configure shifts in the Shift Settings first.
            </p>
            <button
              onClick={() => router.push('/shift-management')}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Go to Shift Management
            </button>
          </div>
        )}

        {saving && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 flex items-center">
              <LoadingSpinner className="mr-3" />
              <span className="text-gray-700 dark:text-gray-300">Saving changes...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}