'use client';

import { useState } from 'react';
import { Clock, Users, UserPlus, UserMinus, Check, X } from 'lucide-react';
import { EmployeeAssignment, DailyShiftSchedule } from '@/types/shift';
import { User } from '@/types/user';

interface EmployeeShiftCardProps {
  assignment: EmployeeAssignment;
  unassignedEmployees: User[];
  schedules: DailyShiftSchedule[];
  onAssignEmployee: (shiftId: number, userId: number) => Promise<void>;
  onUnassignEmployee: (scheduleId: number) => Promise<void>;
  onBulkAssign: (shiftId: number, assign: boolean) => Promise<void>;
  saving: boolean;
}

export default function EmployeeShiftCard({
  assignment,
  unassignedEmployees,
  schedules,
  onAssignEmployee,
  onUnassignEmployee,
  onBulkAssign,
  saving,
}: EmployeeShiftCardProps) {
  const { shift, assigned_users } = assignment;
  const [selectedEmployees, setSelectedEmployees] = useState<Set<number>>(new Set());

  const handleEmployeeToggle = async (employee: User, isAssigned: boolean) => {
    if (saving) return;

    if (isAssigned) {
      // Find the schedule to unassign
      const schedule = schedules.find(s => s.shift === shift.id && s.user === employee.id);
      if (schedule) {
        await onUnassignEmployee(schedule.id);
      }
    } else {
      await onAssignEmployee(shift.id, employee.id);
    }
  };

  const handleBulkSelect = (employee: User, selected: boolean) => {
    const newSelection = new Set(selectedEmployees);
    if (selected) {
      newSelection.add(employee.id);
    } else {
      newSelection.delete(employee.id);
    }
    setSelectedEmployees(newSelection);
  };

  const handleSelectAll = () => {
    setSelectedEmployees(new Set(unassignedEmployees.map(emp => emp.id)));
  };

  const handleDeselectAll = () => {
    setSelectedEmployees(new Set());
  };

  const handleBulkAssign = async () => {
    if (selectedEmployees.size === 0 || saving) return;

    for (const userId of selectedEmployees) {
      await onAssignEmployee(shift.id, userId);
    }
    setSelectedEmployees(new Set());
  };

  const getEmployeeName = (user: User) => {
    return `${user.first_name} ${user.last_name}`.trim() || user.username;
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {shift.description}
          </h3>
          <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
            <Clock className="h-4 w-4 mr-1" />
            {shift.twelve_hour_format}
          </div>
        </div>
        
        {shift.second_shift_format && (
          <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
            <Clock className="h-4 w-4 mr-1" />
            {shift.second_shift_format}
          </div>
        )}

        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center text-sm text-blue-600 dark:text-blue-400">
            <Users className="h-4 w-4 mr-1" />
            {assigned_users.length} assigned
          </div>
          
          {/* Bulk actions for unassigned employees */}
          {unassignedEmployees.length > 0 && (
            <div className="flex items-center space-x-2">
              {selectedEmployees.size > 0 && (
                <button
                  onClick={handleBulkAssign}
                  disabled={saving}
                  className="text-xs px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  Assign Selected ({selectedEmployees.size})
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Employee List */}
      <div className="h-64 overflow-y-auto p-3">
        <div className="space-y-2">
          {/* Assigned Employees */}
          {assigned_users.map((employee) => (
            <div
              key={employee.id}
              className="flex items-center justify-between p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800"
            >
              <div className="flex items-center">
                <div className="h-8 w-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mr-3">
                  <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                    {getEmployeeName(employee).charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {getEmployeeName(employee)}
                </span>
              </div>
              
              <button
                onClick={() => handleEmployeeToggle(employee, true)}
                disabled={saving}
                className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50"
                title="Remove from shift"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}

          {/* Unassigned Employees */}
          {unassignedEmployees.map((employee) => (
            <div
              key={employee.id}
              className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-center flex-1">
                <input
                  type="checkbox"
                  checked={selectedEmployees.has(employee.id)}
                  onChange={(e) => handleBulkSelect(employee, e.target.checked)}
                  className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 mr-3"
                />
                <div className="h-8 w-8 bg-gray-100 dark:bg-gray-600 rounded-full flex items-center justify-center mr-3">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                    {getEmployeeName(employee).charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  {getEmployeeName(employee)}
                </span>
              </div>
              
              <button
                onClick={() => handleEmployeeToggle(employee, false)}
                disabled={saving}
                className="text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300 disabled:opacity-50"
                title="Add to shift"
              >
                <UserPlus className="h-4 w-4" />
              </button>
            </div>
          ))}

          {/* Empty states */}
          {assigned_users.length === 0 && unassignedEmployees.length === 0 && (
            <div className="text-center text-gray-500 dark:text-gray-400 py-8">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
              <p>No employees available</p>
            </div>
          )}

          {assigned_users.length === 0 && unassignedEmployees.length > 0 && (
            <div className="text-center text-gray-500 dark:text-gray-400 py-4">
              <p className="text-sm">No employees assigned to this shift</p>
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      {unassignedEmployees.length > 0 && (
        <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-2">
              <button
                onClick={handleSelectAll}
                className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                Select All
              </button>
              <span className="text-gray-300 dark:text-gray-600">|</span>
              <button
                onClick={handleDeselectAll}
                className="text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-300"
              >
                Clear
              </button>
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => onBulkAssign(shift.id, true)}
                disabled={saving}
                className="flex items-center text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300 disabled:opacity-50"
                title="Assign all available employees"
              >
                <UserPlus className="h-4 w-4 mr-1" />
                All
              </button>
              {assigned_users.length > 0 && (
                <button
                  onClick={() => onBulkAssign(shift.id, false)}
                  disabled={saving}
                  className="flex items-center text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50"
                  title="Remove all assigned employees"
                >
                  <UserMinus className="h-4 w-4 mr-1" />
                  None
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}