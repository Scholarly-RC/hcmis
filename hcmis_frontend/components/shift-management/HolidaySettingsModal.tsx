'use client';

import { useState } from 'react';
import { Calendar, Plus, Trash2, Filter } from 'lucide-react';
import { holidaysApi } from '@/lib/api/shifts';
import { Holiday, CreateHolidayRequest } from '@/types/shift';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

interface HolidaySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  holidays: Holiday[];
  onUpdate: () => void;
}

export default function HolidaySettingsModal({
  isOpen,
  onClose,
  holidays,
  onUpdate,
}: HolidaySettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'create' | 'manage'>('create');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterYear, setFilterYear] = useState<number>(new Date().getFullYear());

  // Create holiday form
  const [newHoliday, setNewHoliday] = useState<CreateHolidayRequest>({
    name: '',
    day: 1,
    month: 1,
    year: new Date().getFullYear(),
    is_regular: false,
  });

  const handleCreateHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHoliday.name || !newHoliday.day || !newHoliday.month) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const holidayData = {
        ...newHoliday,
        year: newHoliday.is_regular ? undefined : newHoliday.year,
      };

      await holidaysApi.createHoliday(holidayData);
      
      // Reset form
      setNewHoliday({
        name: '',
        day: 1,
        month: 1,
        year: new Date().getFullYear(),
        is_regular: false,
      });
      
      onUpdate();
      alert('Holiday created successfully!');
    } catch (err) {
      setError('Failed to create holiday');
      console.error('Error creating holiday:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteHoliday = async (holidayId: number) => {
    if (!confirm('Are you sure you want to delete this holiday?')) {
      return;
    }

    try {
      setLoading(true);
      await holidaysApi.deleteHoliday(holidayId);
      onUpdate();
      alert('Holiday deleted successfully!');
    } catch (err) {
      setError('Failed to delete holiday');
      console.error('Error deleting holiday:', err);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredHolidays = () => {
    return holidays.filter(holiday => {
      if (filterYear === 0) return true; // Show all
      return holiday.is_regular || holiday.year === filterYear;
    });
  };

  const regularHolidays = getFilteredHolidays().filter(h => h.is_regular);
  const specialHolidays = getFilteredHolidays().filter(h => !h.is_regular);
  const availableYears = [...new Set(holidays.filter(h => h.year).map(h => h.year!))].sort();

  const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Holiday Settings" size="xl">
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
            Add Holiday
          </button>
          <button
            onClick={() => setActiveTab('manage')}
            className={`px-4 py-2 text-sm font-medium border-b-2 ${
              activeTab === 'manage'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Manage Holidays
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
            <form onSubmit={handleCreateHoliday} className="space-y-4 max-w-md mx-auto">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Holiday Name *
                </label>
                <input
                  type="text"
                  value={newHoliday.name}
                  onChange={(e) => setNewHoliday({ ...newHoliday, name: e.target.value })}
                  placeholder="e.g., New Year's Day, Christmas"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Month *
                  </label>
                  <select
                    value={newHoliday.month}
                    onChange={(e) => setNewHoliday({ ...newHoliday, month: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    required
                  >
                    {MONTHS.map((month, index) => (
                      <option key={index + 1} value={index + 1}>
                        {month}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Day *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={newHoliday.day}
                    onChange={(e) => setNewHoliday({ ...newHoliday, day: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    required
                  />
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <input
                  type="checkbox"
                  id="is_regular"
                  checked={newHoliday.is_regular}
                  onChange={(e) => setNewHoliday({ ...newHoliday, is_regular: e.target.checked })}
                  className="mt-1 h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
                <div>
                  <label htmlFor="is_regular" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Regular Holiday
                  </label>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Check if this holiday occurs every year (e.g., Christmas, New Year)
                  </p>
                </div>
              </div>

              {!newHoliday.is_regular && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Year *
                  </label>
                  <input
                    type="number"
                    min="2024"
                    max="2030"
                    value={newHoliday.year}
                    onChange={(e) => setNewHoliday({ ...newHoliday, year: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    required
                  />
                </div>
              )}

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
                Add Holiday
              </button>
            </form>
          )}

          {activeTab === 'manage' && (
            <div className="space-y-6">
              {/* Filter */}
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Holidays
                </h4>
                <div className="flex items-center space-x-2">
                  <Filter className="h-4 w-4 text-gray-400" />
                  <select
                    value={filterYear}
                    onChange={(e) => setFilterYear(parseInt(e.target.value))}
                    className="px-3 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value={0}>All Years</option>
                    {availableYears.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Regular Holidays */}
              <div>
                <h5 className="text-md font-semibold text-gray-900 dark:text-white mb-3">
                  Regular Holidays
                </h5>
                <div className="space-y-2">
                  {regularHolidays.length === 0 ? (
                    <div className="text-center text-gray-500 dark:text-gray-400 py-4">
                      <p className="text-sm">No regular holidays</p>
                    </div>
                  ) : (
                    regularHolidays.map((holiday) => (
                      <HolidayItem
                        key={holiday.id}
                        holiday={holiday}
                        onDelete={handleDeleteHoliday}
                        loading={loading}
                      />
                    ))
                  )}
                </div>
              </div>

              {/* Special Holidays */}
              <div>
                <h5 className="text-md font-semibold text-gray-900 dark:text-white mb-3">
                  Special Holidays
                </h5>
                <div className="space-y-2">
                  {specialHolidays.length === 0 ? (
                    <div className="text-center text-gray-500 dark:text-gray-400 py-4">
                      <p className="text-sm">No special holidays</p>
                    </div>
                  ) : (
                    specialHolidays.map((holiday) => (
                      <HolidayItem
                        key={holiday.id}
                        holiday={holiday}
                        onDelete={handleDeleteHoliday}
                        loading={loading}
                      />
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

interface HolidayItemProps {
  holiday: Holiday;
  onDelete: (id: number) => void;
  loading: boolean;
}

function HolidayItem({ holiday, onDelete, loading }: HolidayItemProps) {
  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
      <div>
        <h6 className="font-medium text-gray-900 dark:text-white">
          {holiday.name}
        </h6>
        <div className="flex items-center text-sm text-gray-600 dark:text-gray-400 mt-1">
          <Calendar className="h-4 w-4 mr-1" />
          {holiday.display_date}
        </div>
      </div>
      <button
        onClick={() => onDelete(holiday.id)}
        disabled={loading}
        className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50"
        title="Delete holiday"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}