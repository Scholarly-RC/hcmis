export interface Department {
  id: number;
  name: string;
  code: string;
  is_active: boolean;
  created: string;
  updated: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  department?: Department;
  user_role?: string;
  is_active: boolean;
  // Add other fields as needed
}

export interface Shift {
  id: number;
  description: string;
  start_time: string;
  end_time: string;
  multi_day: boolean;
  departments: Department[];
  created: string;
  updated: string;
}

export interface ShiftAssignment {
  id: number;
  shift: number;
  user: number;
  date: string;
  created: string;
  updated: string;
  shift_details: Shift;
  user_details: {
    id: number;
    username: string;
    full_name: string;
  };
}
