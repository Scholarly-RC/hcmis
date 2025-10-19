import { User, CreateUserData, UpdateUserData, Department, ChoiceOption } from '@/types/user';

// Generic API function with authentication
async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/proxy/${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.statusText}`);
  }

  return response.json();
}

// User Management API functions
export const userManagementApi = {
  // Get all users
  getUsers: async (search?: string): Promise<User[]> => {
    const queryParams = search ? `?search=${encodeURIComponent(search)}` : '';
    const data = await apiRequest<any>(`users/${queryParams}`);
    const items = Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];
    return items.map(normalizeUser);
  },

  // Get single user
  getUser: async (id: number): Promise<User> => {
    const data = await apiRequest<any>(`users/${id}/`);
    return normalizeUser(data);
  },

  // Create new user
  createUser: async (userData: CreateUserData): Promise<User> => {
    return apiRequest<User>('users/', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  // Update user
  updateUser: async (id: number, userData: UpdateUserData): Promise<User> => {
    return apiRequest<User>(`users/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(userData),
    });
  },

  // Toggle user status (activate/deactivate)
  toggleUserStatus: async (id: number): Promise<User> => {
    // Fallback: emulate toggle by PATCHing is_active when backend allows it
    // If backend is read-only, this will 405.
    const current = await apiRequest<any>(`users/${id}/`);
    const nextActive = !current.is_active;
    const updated = await apiRequest<any>(`users/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: nextActive }),
    });
    return normalizeUser(updated);
  },

  // Bulk import users
  bulkImportUsers: async (file: File): Promise<{ success: number; errors: string[] }> => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch(`/api/proxy/users/bulk-import/`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Bulk import failed: ${response.statusText}`);
    }

    return response.json();
  },

  // Get departments
  getDepartments: async (): Promise<Department[]> => {
    return apiRequest<Department[]>('departments/?is_active=true');
  },

  // Get choice options for dropdowns
  getChoiceOptions: async () => {
    try {
      return await apiRequest<{
        education: ChoiceOption[];
        civil_status: ChoiceOption[];
        religion: ChoiceOption[];
        roles: ChoiceOption[];
        genders: ChoiceOption[];
      }>('user-choices/');
    } catch {
      // Fallback to static choices mirroring Django enums
      return {
        education: [
          { value: 'HS', label: 'High School' },
          { value: 'VC', label: 'Vocational' },
          { value: 'BA', label: 'Bachelor' },
          { value: 'MA', label: 'Master' },
          { value: 'DR', label: 'Doctorate' },
        ],
        civil_status: [
          { value: 'SI', label: 'Single' },
          { value: 'MA', label: 'Married' },
          { value: 'DI', label: 'Divorced' },
          { value: 'WI', label: 'Widowed' },
          { value: 'SE', label: 'Separated' },
        ],
        religion: [
          { value: 'RC', label: 'Roman Catholic' },
          { value: 'IS', label: 'Islam' },
          { value: 'EV', label: 'Evangelical' },
          { value: 'INC', label: 'Iglesia ni Cristo' },
          { value: 'AG', label: 'Aglipayan' },
          { value: 'JW', label: "Jehovah's Witnesses" },
          { value: 'BAC', label: 'Born Again Christian' },
          { value: 'SDA', label: 'Seventh-day Adventist' },
          { value: 'UPC', label: 'United Pentecostal Church' },
          { value: 'BAP', label: 'Baptist' },
          { value: 'MET', label: 'Methodist' },
          { value: 'COC', label: 'Church of Christ' },
        ],
        roles: [
          { value: 'HR', label: 'Human Resource' },
          { value: 'PRES', label: 'President' },
          { value: 'DIR', label: 'Director' },
          { value: 'DH', label: 'Department Head' },
          { value: 'EMP', label: 'Employee' },
        ],
        genders: [
          { value: 'M', label: 'Male' },
          { value: 'F', label: 'Female' },
        ],
      };
    }
  },

  // Update biometric details
  updateBiometricDetails: async (userId: number, userIdInDevice: number): Promise<void> => {
    return apiRequest<void>(`users/${userId}/biometric/`, {
      method: 'PATCH',
      body: JSON.stringify({ user_id_in_device: userIdInDevice }),
    });
  },

  // Set resignation date
  setResignationDate: async (userId: number, resignationDate?: string): Promise<User> => {
    return apiRequest<User>(`users/${userId}/resignation/`, {
      method: 'PATCH',
      body: JSON.stringify({ resignation_date: resignationDate }),
    });
  },

  // Update shift modification permission
  updateShiftPermission: async (userId: number, canModifyShift: boolean): Promise<User> => {
    return apiRequest<User>(`users/${userId}/shift-permission/`, {
      method: 'PATCH',
      body: JSON.stringify({ can_modify_shift: canModifyShift }),
    });
  },

  // Change password
  changePassword: async (userId: number, newPassword: string, currentPassword?: string): Promise<void> => {
    return apiRequest<void>(`users/${userId}/change-password/`, {
      method: 'POST',
      body: JSON.stringify({
        new_password: newPassword,
        current_password: currentPassword,
      }),
    });
  },
};

// Utility functions for formatting
// Normalizer (duplicate of lib/api normalize to avoid circular imports)
function normalizeUser(apiUser: any): User {
  const details = apiUser.user_details || apiUser.userdetails || {};
  const department = details.department || undefined;
  const role = details.role || undefined;
  return {
    id: apiUser.id,
    username: apiUser.username,
    email: apiUser.email,
    first_name: apiUser.first_name,
    last_name: apiUser.last_name,
    full_name: apiUser.full_name,
    is_staff: apiUser.is_staff,
    is_active: apiUser.is_active,
    last_login: apiUser.last_login,
    date_joined: apiUser.date_joined,
    userdetails: {
      id: apiUser.id,
      middle_name: details.middle_name,
      profile_picture: details.profile_picture,
      date_of_birth: details.date_of_birth,
      gender: details.gender,
      phone_number: details.phone_number,
      address: details.address,
      education: details.education,
      degrees_earned: details.degrees_earned,
      civil_status: details.civil_status,
      religion: details.religion,
      date_of_hiring: details.date_of_hiring,
      employee_number: details.employee_number,
      rank: details.rank,
      department,
      role,
      can_modify_shift: Boolean(details.can_modify_shift),
      resignation_date: details.resignation_date,
      is_hr: role === 'HR',
      get_user_fullname: apiUser.full_name || `${apiUser.first_name} ${apiUser.last_name}`.trim(),
    },
  } as User;
}

export const userUtils = {
  getFullName: (user: User): string => {
    if (user.userdetails?.get_user_fullname) {
      return user.userdetails.get_user_fullname;
    }
    return `${user.first_name} ${user.last_name}`.trim();
  },

  getStatusColor: (isActive: boolean): string => {
    return isActive ? 'bg-green-400' : 'bg-red-500';
  },

  getStatusText: (isActive: boolean): string => {
    return isActive ? 'Active' : 'Inactive';
  },

  formatDate: (dateString?: string): string => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  },

  getRoleDisplay: (role?: string): string => {
    if (!role) return 'Employee';
    return role.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
  },
};

// Form validation utilities
export const validationUtils = {
  validateEmail: (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  validatePassword: (password: string): string[] => {
    const errors: string[] = [];
    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }
    return errors;
  },

  validatePasswordMatch: (password: string, confirmPassword: string): boolean => {
    return password === confirmPassword;
  },

  validateRequired: (value: string): boolean => {
    return value.trim().length > 0;
  },
};