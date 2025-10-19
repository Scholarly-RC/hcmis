'use client';

import { useState, useEffect } from 'react';
import { X, Clock, Plus, Trash2, Save } from 'lucide-react';
import { shiftsApi, departmentsApi } from '@/lib/api/shifts';
import { Shift, Department, CreateShiftRequest } from '@/types/shift';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

interface ShiftSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  shifts: Shift[];
  departments: Department[];
  onUpdate: () => void;
}

export default function ShiftSettingsModal({
  isOpen,
  onClose,
  shifts,
  departments,
  onUpdate,
}: ShiftSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'create' | 'manage' | 'departments'>('create');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create shift form
  const [newShift, setNewShift] = useState<CreateShiftRequest>({
    description: '',
    start_time: '',
    end_time: '',
    start_time_2: '',
    end_time_2: '',
  });

  const handleCreateShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShift.description || !newShift.start_time || !newShift.end_time) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const shiftData = {
        ...newShift,
        start_time_2: newShift.start_time_2 || undefined,
        end_time_2: newShift.end_time_2 || undefined,
      };

      await shiftsApi.createShift(shiftData);
      
      // Reset form
      setNewShift({
        description: '',
        start_time: '',
        end_time: '',
        start_time_2: '',
        end_time_2: '',
      });
      
      onUpdate();
      alert('Shift created successfully!');
    } catch (err) {
      setError('Failed to create shift');
      console.error('Error creating shift:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteShift = async (shiftId: number) => {
    if (!confirm('Are you sure you want to delete this shift? This action cannot be undone.')) {
      return;
    }

    try {
      setLoading(true);
      await shiftsApi.deleteShift(shiftId);
      onUpdate();
      alert('Shift deleted successfully!');
    } catch (err) {
      setError('Failed to delete shift. It may be in use.');
      console.error('Error deleting shift:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDepartmentShiftUpdate = async (departmentId: number, shiftIds: number[]) => {
    try {
      setLoading(true);
      await departmentsApi.updateDepartmentShifts(departmentId, {
        shift_ids: shiftIds,
      });
      onUpdate();
      alert('Department shifts updated successfully!');
    } catch (err) {
      setError('Failed to update department shifts');
      console.error('Error updating department shifts:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Shift Settings" size="2xl">
      <div className="h-[600px] flex flex-col">
        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6">
          <button
            onClick={() => setActiveTab('create')}
            className={`px-4 py-2 text-sm font-medium border-b-2 ${
              activeTab === 'create'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Create Shift
          </button>
          <button
            onClick={() => setActiveTab('manage')}
            className={`px-4 py-2 text-sm font-medium border-b-2 ${
              activeTab === 'manage'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Manage Shifts
          </button>
          <button
            onClick={() => setActiveTab('departments')}
            className={`px-4 py-2 text-sm font-medium border-b-2 ${
              activeTab === 'departments'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Department Settings
          </button>
        </div>

        {/* Error display */}
        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'create' && (
            <form onSubmit={handleCreateShift} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Shift Description *
                </label>
                <input
                  type="text"
                  value={newShift.description}
                  onChange={(e) => setNewShift({ ...newShift, description: e.target.value })}
                  placeholder="e.g., Morning Shift, Night Shift"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Start Time *
                  </label>
                  <input
                    type="time"
                    value={newShift.start_time}
                    onChange={(e) => setNewShift({ ...newShift, start_time: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    End Time *
                  </label>
                  <input
                    type="time"
                    value={newShift.end_time}
                    onChange={(e) => setNewShift({ ...newShift, end_time: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Second Start Time (Optional)
                  </label>
                  <input
                    type="time"
                    value={newShift.start_time_2}
                    onChange={(e) => setNewShift({ ...newShift, start_time_2: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Second End Time (Optional)
                  </label>
                  <input
                    type="time"
                    value={newShift.end_time_2}
                    onChange={(e) => setNewShift({ ...newShift, end_time_2: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
              </div>

              <p className="text-sm text-gray-500 dark:text-gray-400">
                Optional second time slots are useful for shifts with break periods (e.g., lunch break).
              </p>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {loading ? (
                  <LoadingSpinner className="mr-2" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                Create Shift
              </button>
            </form>
          )}

          {activeTab === 'manage' && (
            <div className="space-y-4">
              {shifts.length === 0 ? (
                <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                  <Clock className="h-12 w-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                  <p>No shifts created yet</p>
                  <p className="text-sm">Create your first shift in the Create Shift tab</p>
                </div>
              ) : (
                shifts.map((shift) => (
                  <div
                    key={shift.id}
                    className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg"
                  >
                    <div>
                      <h4 className="font-semibold text-gray-900 dark:text-white">
                        {shift.description}
                      </h4>
                      <div className="flex items-center text-sm text-gray-600 dark:text-gray-400 mt-1">
                        <Clock className="h-4 w-4 mr-1" />
                        {shift.twelve_hour_format}
                        {shift.second_shift_format && (
                          <span className="ml-2">• {shift.second_shift_format}</span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteShift(shift.id)}
                      disabled={loading}
                      className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50"
                      title="Delete shift"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'departments' && (
            <div className="space-y-6">
              {departments.map((department) => (
                <DepartmentShiftSettings
                  key={department.id}
                  department={department}
                  availableShifts={shifts}
                  onUpdate={(shiftIds) => handleDepartmentShiftUpdate(department.id, shiftIds)}
                  loading={loading}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

interface DepartmentShiftSettingsProps {
  department: Department;
  availableShifts: Shift[];
  onUpdate: (shiftIds: number[]) => void;
  loading: boolean;
}

function DepartmentShiftSettings({
  department,
  availableShifts,
  onUpdate,
  loading,
}: DepartmentShiftSettingsProps) {
  const [selectedShifts, setSelectedShifts] = useState<Set<number>>(
    new Set(department.shifts.map(s => s.id))
  );

  const handleShiftToggle = (shiftId: number, selected: boolean) => {
    const newSelection = new Set(selectedShifts);
    if (selected) {
      newSelection.add(shiftId);
    } else {
      newSelection.delete(shiftId);
    }
    setSelectedShifts(newSelection);
  };

  const handleSave = () => {
    onUpdate(Array.from(selectedShifts));
  };

  return (
    <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
          {department.name}
        </h4>
        <button
          onClick={handleSave}
          disabled={loading}
          className="flex items-center px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? (
            <LoadingSpinner className="mr-1" />
          ) : (
            <Save className="h-4 w-4 mr-1" />
          )}
          Save
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {availableShifts.map((shift) => (
          <label
            key={shift.id}
            className="flex items-center p-3 border border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            <input
              type="checkbox"
              checked={selectedShifts.has(shift.id)}
              onChange={(e) => handleShiftToggle(shift.id, e.target.checked)}
              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 mr-3"
            />
            <div>
              <div className="font-medium text-gray-900 dark:text-white">
                {shift.description}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {shift.twelve_hour_format}
                {shift.second_shift_format && (
                  <span> • {shift.second_shift_format}</span>
                )}
              </div>
            </div>
          </label>
        ))}
      </div>

      {availableShifts.length === 0 && (
        <div className="text-center text-gray-500 dark:text-gray-400 py-4">
          <p>No shifts available. Create shifts first.</p>
        </div>
      )}
    </div>
  );
}