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
