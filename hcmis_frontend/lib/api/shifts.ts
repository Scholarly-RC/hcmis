import { 
  Shift, 
  DailyShiftSchedule, 
  DailyShiftRecord, 
  Holiday, 
  Department,
  CreateShiftRequest,
  CreateHolidayRequest,
  AssignShiftRequest
} from '@/types/shift';

// Generic API call helper using the same proxy mechanism as the rest of the app
async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`/api/proxy/${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    credentials: 'include',
  });

  if (!response.ok) {
    if (response.status === 401) {
      // Unauthorized, redirect to login
      window.location.href = '/login';
    }
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// Shifts API
export const shiftsApi = {
  // Get all shifts
  getShifts: async (): Promise<Shift[]> => {
    return apiCall<Shift[]>('shifts/');
  },

  // Create a new shift
  createShift: async (shiftData: CreateShiftRequest): Promise<Shift> => {
    return apiCall<Shift>('shifts/', {
      method: 'POST',
      body: JSON.stringify(shiftData),
    });
  },

  // Update a shift
  updateShift: async (id: number, shiftData: Partial<CreateShiftRequest>): Promise<Shift> => {
    return apiCall<Shift>(`shifts/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(shiftData),
    });
  },

  // Delete a shift
  deleteShift: async (id: number): Promise<void> => {
    return apiCall<void>(`shifts/${id}/`, {
      method: 'DELETE',
    });
  },
};

// Daily Shift Schedules API
export const dailyShiftSchedulesApi = {
  // Get schedules with filters
  getSchedules: async (params?: {
    date?: string;
    user?: number;
    shift?: number;
    department?: number;
  }): Promise<DailyShiftSchedule[]> => {
    const searchParams = new URLSearchParams();
    if (params?.date) searchParams.append('date', params.date);
    if (params?.user) searchParams.append('user', params.user.toString());
    if (params?.shift) searchParams.append('shift', params.shift.toString());
    if (params?.department) searchParams.append('department', params.department.toString());

    const query = searchParams.toString();
    return apiCall<DailyShiftSchedule[]>(`daily-shift-schedules/${query ? `?${query}` : ''}`);
  },

  // Create a daily shift schedule
  createSchedule: async (scheduleData: {
    date: string;
    shift: number;
    user: number;
  }): Promise<DailyShiftSchedule> => {
    return apiCall<DailyShiftSchedule>('daily-shift-schedules/', {
      method: 'POST',
      body: JSON.stringify(scheduleData),
    });
  },

  // Bulk assign shifts
  bulkAssignShift: async (assignmentData: AssignShiftRequest): Promise<DailyShiftSchedule[]> => {
    const schedules = assignmentData.user_ids.map(userId => ({
      date: assignmentData.date,
      shift: assignmentData.shift_id,
      user: userId,
    }));

    return Promise.all(
      schedules.map(schedule => 
        apiCall<DailyShiftSchedule>('daily-shift-schedules/', {
          method: 'POST',
          body: JSON.stringify(schedule),
        })
      )
    );
  },

  // Delete a schedule
  deleteSchedule: async (id: number): Promise<void> => {
    return apiCall<void>(`daily-shift-schedules/${id}/`, {
      method: 'DELETE',
    });
  },

  // Get current user's schedule
  getMySchedule: async (): Promise<DailyShiftSchedule[]> => {
    return apiCall<DailyShiftSchedule[]>('daily-shift-schedules/my_schedule/');
  },
};

// Daily Shift Records API
export const dailyShiftRecordsApi = {
  // Get shift records with filters
  getRecords: async (params?: {
    date?: string;
    department?: number;
    is_approved?: boolean;
  }): Promise<DailyShiftRecord[]> => {
    const searchParams = new URLSearchParams();
    if (params?.date) searchParams.append('date', params.date);
    if (params?.department) searchParams.append('department', params.department.toString());
    if (params?.is_approved !== undefined) searchParams.append('is_approved', params.is_approved.toString());

    const query = searchParams.toString();
    return apiCall<DailyShiftRecord[]>(`daily-shift-records/${query ? `?${query}` : ''}`);
  },

  // Approve a shift record
  approveRecord: async (id: number): Promise<DailyShiftRecord> => {
    return apiCall<DailyShiftRecord>(`daily-shift-records/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify({ is_approved: true }),
    });
  },
};

// Holidays API
export const holidaysApi = {
  // Get all holidays
  getHolidays: async (params?: {
    year?: number;
    month?: number;
    is_regular?: boolean;
  }): Promise<Holiday[]> => {
    const searchParams = new URLSearchParams();
    if (params?.year) searchParams.append('year', params.year.toString());
    if (params?.month) searchParams.append('month', params.month.toString());
    if (params?.is_regular !== undefined) searchParams.append('is_regular', params.is_regular.toString());

    const query = searchParams.toString();
    return apiCall<Holiday[]>(`holidays/${query ? `?${query}` : ''}`);
  },

  // Create a holiday
  createHoliday: async (holidayData: CreateHolidayRequest): Promise<Holiday> => {
    return apiCall<Holiday>('holidays/', {
      method: 'POST',
      body: JSON.stringify(holidayData),
    });
  },

  // Delete a holiday
  deleteHoliday: async (id: number): Promise<void> => {
    return apiCall<void>(`holidays/${id}/`, {
      method: 'DELETE',
    });
  },
};

// Departments API (assuming it exists)
export const departmentsApi = {
  // Get all departments
  getDepartments: async (): Promise<Department[]> => {
    return apiCall<Department[]>('departments/');
  },

  // Update department shift settings
  updateDepartmentShifts: async (id: number, data: {
    shift_ids: number[];
    workweek?: string[];
  }): Promise<Department> => {
    return apiCall<Department>(`departments/${id}/update_shifts/`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

// Users/Employees API
export const usersApi = {
  // Get employees by department
  getEmployeesByDepartment: async (departmentId: number): Promise<any[]> => {
    return apiCall<any[]>(`users/?userdetails__department=${departmentId}`);
  },

  // Get all employees
  getEmployees: async (): Promise<any[]> => {
    return apiCall<any[]>('users/?role=employee');
  },
};