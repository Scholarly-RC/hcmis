export interface Shift {
  id: number;
  description: string;
  start_time: string;
  end_time: string;
  start_time_2?: string;
  end_time_2?: string;
  twelve_hour_format: string;
  second_shift_format?: string;
  is_active: boolean;
  created: string;
  updated: string;
}

export interface DailyShiftSchedule {
  id: number;
  date: string;
  shift: number;
  shift_info: Shift;
  user: number;
  user_name: string;
  created: string;
  updated: string;
}

export interface DailyShiftRecord {
  id: number;
  date: string;
  shifts: number[];
  shifts_info: DailyShiftSchedule[];
  department: number;
  department_name: string;
  is_approved: boolean;
  created: string;
  updated: string;
}

export interface Holiday {
  id: number;
  name: string;
  name_display: string;
  day: number;
  month: number;
  year?: number;
  display_date: string;
  is_regular: boolean;
}

export interface Department {
  id: number;
  name: string;
  shifts: Shift[];
  workweek: string[];
  has_fixed_schedule: boolean;
  is_active: boolean;
}

export interface EmployeeAssignment {
  shift: Shift;
  assigned_users: any[]; // Will be properly typed when User interface is available
}

export interface ShiftCalendarDay {
  day: number;
  date: string;
  holidays: Holiday[];
  hasAssignments: boolean;
  employeeCount: number;
}

export interface CreateShiftRequest {
  description: string;
  start_time: string;
  end_time: string;
  start_time_2?: string;
  end_time_2?: string;
}

export interface CreateHolidayRequest {
  name: string;
  day: number;
  month: number;
  year?: number;
  is_regular: boolean;
}

export interface AssignShiftRequest {
  date: string;
  shift_id: number;
  user_ids: number[];
  department_id: number;
}

export interface ShiftSwapRequest {
  requested_by: number;
  requested_for: number;
  current_shift: number;
  requested_shift: number;
  approver: number;
  info?: string;
  is_approved: boolean;
  is_rejected: boolean;
}