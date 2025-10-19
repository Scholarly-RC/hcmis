export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  is_staff: boolean;
  is_active: boolean;
  last_login?: string;
  date_joined: string;
  userdetails?: UserDetails;
}

export interface UserDetails {
  id: number;
  middle_name?: string;
  profile_picture?: string;
  date_of_birth?: string;
  gender?: string;
  phone_number?: string;
  address?: string;
  education?: string;
  degrees_earned?: string;
  civil_status?: string;
  religion?: string;
  date_of_hiring?: string;
  employee_number?: string;
  rank?: string;
  department?: Department;
  role?: string;
  can_modify_shift: boolean;
  resignation_date?: string;
  is_hr: boolean;
  get_user_fullname: string;
  get_user_complete_fullname?: string;
  get_age?: number;
  get_years_and_months_in_service?: [number, number];
}

export interface Department {
  id: number;
  name: string;
  code?: string;
  workweek?: string[];
  is_active: boolean;
  created?: string;
  updated?: string;
}

export interface PersonalFile {
  id: number;
  owner: number;
  name: string;
  file: string;
  category: string;
  academic_degree?: string;
  year?: number;
  created: string;
  updated: string;
  get_file_display: string;
  get_file_extension: string;
  is_file_image: boolean;
  is_file_pdf: boolean;
}

export interface BiometricDetail {
  user: number;
  user_id_in_device?: number;
}

// Form interfaces for user management
export interface CreateUserData {
  first_name: string;
  middle_name?: string;
  last_name: string;
  email: string;
  employee_id?: string;
  password?: string;
  confirm_password?: string;
}

export interface UpdateUserData {
  first_name: string;
  middle_name?: string;
  last_name: string;
  address?: string;
  date_of_birth?: string;
  gender?: string;
  phone_number?: string;
  civil_status?: string;
  religion?: string;
  education?: string;
  degrees_earned?: string;
  department?: number;
  rank?: string;
  role?: string;
  date_of_hiring?: string;
  employee_number?: string;
}

// Choice interfaces
export interface ChoiceOption {
  value: string;
  label: string;
}

export interface NotificationButtonIndicator {
  has_unread_notification: boolean;
}

export interface MenuItem {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  condition?: boolean;
}
