"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { User, UpdateUserData, Department, ChoiceOption } from '@/types/user';
import { userManagementApi } from '@/lib/userManagement';
import Navbar from '@/components/Navbar';
import { fetchUserData } from '@/lib/api';

interface PageProps {
  params: {
    id: string;
  };
}

export default function UserEditPage({ params }: PageProps) {
  const router = useRouter();
  const userId = parseInt(params.id);
  
  const [user, setUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [choiceOptions, setChoiceOptions] = useState<{
    education: ChoiceOption[];
    civil_status: ChoiceOption[];
    religion: ChoiceOption[];
    roles: ChoiceOption[];
    genders: ChoiceOption[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDegreesEarned, setShowDegreesEarned] = useState(false);

  const [formData, setFormData] = useState<UpdateUserData>({
    first_name: '',
    middle_name: '',
    last_name: '',
    address: '',
    date_of_birth: '',
    gender: '',
    phone_number: '',
    civil_status: '',
    religion: '',
    education: '',
    degrees_earned: '',
    department: undefined,
    rank: '',
    role: '',
    date_of_hiring: '',
    employee_number: '',
  });

  const [passwordData, setPasswordData] = useState({
    new_password: '',
    confirm_password: '',
  });

  const [biometricData, setBiometricData] = useState({
    user_id_in_device: '',
  });

  const [resignationDate, setResignationDate] = useState('');
  const [canModifyShift, setCanModifyShift] = useState(false);

  // Load data on component mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Load current user and check permissions
        const currentUserData = await fetchUserData();
        setCurrentUser(currentUserData);
        
        if (!currentUserData?.userdetails?.is_hr) {
          router.push('/dashboard');
          return;
        }

        // Load user data
        const userData = await userManagementApi.getUser(userId);
        setUser(userData);
        
        // Populate form data
        setFormData({
          first_name: userData.first_name,
          middle_name: userData.userdetails?.middle_name || '',
          last_name: userData.last_name,
          address: userData.userdetails?.address || '',
          date_of_birth: userData.userdetails?.date_of_birth || '',
          gender: userData.userdetails?.gender || '',
          phone_number: userData.userdetails?.phone_number || '',
          civil_status: userData.userdetails?.civil_status || '',
          religion: userData.userdetails?.religion || '',
          education: userData.userdetails?.education || '',
          degrees_earned: userData.userdetails?.degrees_earned || '',
          department: userData.userdetails?.department?.id,
          rank: userData.userdetails?.rank || '',
          role: userData.userdetails?.role || '',
          date_of_hiring: userData.userdetails?.date_of_hiring || '',
          employee_number: userData.userdetails?.employee_number || '',
        });

        setResignationDate(userData.userdetails?.resignation_date || '');
        setCanModifyShift(userData.userdetails?.can_modify_shift || false);
        
        // Check if degrees earned should be shown
        const degreeLevels = ['BA', 'MA', 'DR']; // Bachelor, Master, Doctorate
        setShowDegreesEarned(degreeLevels.includes(userData.userdetails?.education || ''));

        // Load departments and choice options
        const [departmentsData, choiceOptionsData] = await Promise.all([
          userManagementApi.getDepartments(),
          userManagementApi.getChoiceOptions(),
        ]);
        
        setDepartments(departmentsData);
        setChoiceOptions(choiceOptionsData);

      } catch (error) {
        console.error('Error loading data:', error);
        router.push('/user-management');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [userId, router]);

  // Handle form input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    if (name === 'education') {
      const degreeLevels = ['BA', 'MA', 'DR'];
      setShowDegreesEarned(degreeLevels.includes(value));
    }
    
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setSaving(true);
      await userManagementApi.updateUser(userId, formData);
      
      // Show success message
      alert('User updated successfully!');
      
    } catch (error) {
      console.error('Error updating user:', error);
      alert('Error updating user. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Handle password change
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (passwordData.new_password !== passwordData.confirm_password) {
      alert('Passwords do not match');
      return;
    }

    try {
      await userManagementApi.changePassword(userId, passwordData.new_password);
      setPasswordData({ new_password: '', confirm_password: '' });
      alert('Password changed successfully!');
    } catch (error) {
      console.error('Error changing password:', error);
      alert('Error changing password. Please try again.');
    }
  };

  // Handle biometric update
  const handleBiometricUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await userManagementApi.updateBiometricDetails(userId, parseInt(biometricData.user_id_in_device));
      alert('Biometric details updated successfully!');
    } catch (error) {
      console.error('Error updating biometric details:', error);
      alert('Error updating biometric details. Please try again.');
    }
  };

  // Handle resignation date update
  const handleResignationUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await userManagementApi.setResignationDate(userId, resignationDate || undefined);
      alert('Resignation date updated successfully!');
    } catch (error) {
      console.error('Error updating resignation date:', error);
      alert('Error updating resignation date. Please try again.');
    }
  };

  // Handle shift permission update
  const handleShiftPermissionUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await userManagementApi.updateShiftPermission(userId, canModifyShift);
      alert('Shift permission updated successfully!');
    } catch (error) {
      console.error('Error updating shift permission:', error);
      alert('Error updating shift permission. Please try again.');
    }
  };

  if (loading || !currentUser || !user || !choiceOptions) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <>
      <Navbar user={currentUser} />
      <div className="flex flex-col items-center px-4 2xl:px-0 pt-6 xl:gap-4 dark:bg-gray-900 min-h-screen">
        <div className="w-full px-2 lg:px-10">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-semibold text-gray-900 sm:text-2xl dark:text-white py-3 mt-10">
              User #{user.id}
            </h1>
            <button
              onClick={() => router.push('/user-management')}
              className="inline-flex items-center px-3 py-2 text-sm font-medium text-center text-gray-900 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 focus:ring-4 focus:ring-blue-300 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600 dark:hover:text-white dark:hover:bg-gray-700"
            >
              ← Back to User Management
            </button>
          </div>

          {/* General Profile Information */}
          <div className="p-4 mb-4 bg-white border border-gray-200 rounded-lg shadow-sm dark:border-gray-700 sm:p-6 dark:bg-gray-800">
            <h3 className="mb-4 text-xl font-semibold dark:text-white">General Profile Information</h3>
            
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-6 gap-6">
                {/* Basic Information */}
                <div className="col-span-6 sm:col-span-3">
                  <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                    First Name
                  </label>
                  <input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleInputChange}
                    className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                    required
                  />
                </div>

                <div className="col-span-6 sm:col-span-3">
                  <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                    Middle Name
                  </label>
                  <input
                    type="text"
                    name="middle_name"
                    value={formData.middle_name}
                    onChange={handleInputChange}
                    className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                  />
                </div>

                <div className="col-span-6 sm:col-span-3">
                  <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                    Last Name
                  </label>
                  <input
                    type="text"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleInputChange}
                    className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                    required
                  />
                </div>

                <div className="col-span-6 sm:col-span-3">
                  <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                    Email
                  </label>
                  <input
                    type="email"
                    value={user.email}
                    className="bg-gray-100 border border-gray-300 text-gray-900 text-sm rounded-lg block w-full p-2.5 cursor-not-allowed dark:bg-gray-700 dark:border-gray-600 dark:text-gray-400"
                    disabled
                    readOnly
                  />
                </div>

                {/* Personal Details */}
                <div className="col-span-6 sm:col-span-3">
                  <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                    Address
                  </label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                    rows={3}
                  />
                </div>

                <div className="col-span-6 sm:col-span-3">
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm font-medium text-gray-900 dark:text-white">
                      Birthday
                    </label>
                    {user.userdetails?.get_age && (
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        Age: <u>{user.userdetails.get_age}</u>
                      </p>
                    )}
                  </div>
                  <input
                    type="date"
                    name="date_of_birth"
                    value={formData.date_of_birth}
                    onChange={handleInputChange}
                    className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                  />
                </div>

                {/* Gender */}
                <div className="col-span-6 sm:col-span-3">
                  <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                    Gender
                  </label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleInputChange}
                    className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="">Choose Gender...</option>
                    {choiceOptions.genders.map(gender => (
                      <option key={gender.value} value={gender.value}>
                        {gender.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Phone */}
                <div className="col-span-6 sm:col-span-3">
                  <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone_number"
                    value={formData.phone_number}
                    onChange={handleInputChange}
                    className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                    maxLength={15}
                  />
                </div>

                {/* Civil Status */}
                <div className="col-span-6 sm:col-span-3">
                  <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                    Civil Status
                  </label>
                  <select
                    name="civil_status"
                    value={formData.civil_status}
                    onChange={handleInputChange}
                    className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="">Choose Civil Status...</option>
                    {choiceOptions.civil_status.map(status => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Religion */}
                <div className="col-span-6 sm:col-span-3">
                  <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                    Religious Affiliation
                  </label>
                  <select
                    name="religion"
                    value={formData.religion}
                    onChange={handleInputChange}
                    className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="">Choose Religious Affiliation...</option>
                    {choiceOptions.religion.map(religion => (
                      <option key={religion.value} value={religion.value}>
                        {religion.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Education */}
                <div className="col-span-6 sm:col-span-3">
                  <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                    Education
                  </label>
                  <select
                    name="education"
                    value={formData.education}
                    onChange={handleInputChange}
                    className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="">Choose Educational Attainment...</option>
                    {choiceOptions.education.map(education => (
                      <option key={education.value} value={education.value}>
                        {education.label}
                      </option>
                    ))}
                  </select>
                  
                  {/* Degrees Earned (conditional) */}
                  {showDegreesEarned && (
                    <div className="mt-2">
                      <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                        Degree/s Earned
                      </label>
                      <textarea
                        name="degrees_earned"
                        value={formData.degrees_earned}
                        onChange={handleInputChange}
                        className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                        rows={3}
                        placeholder="Enter degrees earned (separate with newline if multiple)"
                      />
                    </div>
                  )}
                </div>

                {/* Department */}
                <div className="col-span-6 sm:col-span-3">
                  <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                    Department
                  </label>
                  <select
                    name="department"
                    value={formData.department || ''}
                    onChange={handleInputChange}
                    className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="">Choose a Department...</option>
                    {departments.map(dept => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Rank */}
                <div className="col-span-6 sm:col-span-3">
                  <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                    Rank
                  </label>
                  <input
                    type="text"
                    name="rank"
                    value={formData.rank}
                    onChange={handleInputChange}
                    className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                  />
                </div>

                {/* Role */}
                <div className="col-span-6 sm:col-span-3">
                  <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                    Role
                  </label>
                  <select
                    name="role"
                    value={formData.role}
                    onChange={handleInputChange}
                    className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="">Choose a Role...</option>
                    {choiceOptions.roles.map(role => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date of Hiring */}
                <div className="col-span-6 sm:col-span-3">
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm font-medium text-gray-900 dark:text-white">
                      Date Hired
                    </label>
                    {user.userdetails?.get_years_and_months_in_service && (
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        Length of Service: <u>
                          {user.userdetails.get_years_and_months_in_service[0]} years, {user.userdetails.get_years_and_months_in_service[1]} months
                        </u>
                      </p>
                    )}
                  </div>
                  <input
                    type="date"
                    name="date_of_hiring"
                    value={formData.date_of_hiring}
                    onChange={handleInputChange}
                    className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                  />
                </div>

                {/* Employee Number */}
                <div className="col-span-6 sm:col-span-3">
                  <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                    Employee Number
                  </label>
                  <input
                    type="text"
                    name="employee_number"
                    value={formData.employee_number}
                    onChange={handleInputChange}
                    className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                  />
                </div>

                {/* Submit Button */}
                <div className="col-span-6">
                  <button
                    type="submit"
                    disabled={saving}
                    className="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Additional Management Sections */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Password Change */}
            <div className="p-4 bg-white border border-gray-200 rounded-lg shadow-sm dark:border-gray-700 sm:p-6 dark:bg-gray-800">
              <h3 className="mb-4 text-xl font-semibold dark:text-white">Change Password</h3>
              
              <form onSubmit={handlePasswordChange}>
                <div className="space-y-4">
                  <div>
                    <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                      New Password
                    </label>
                    <input
                      type="password"
                      value={passwordData.new_password}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, new_password: e.target.value }))}
                      className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      value={passwordData.confirm_password}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, confirm_password: e.target.value }))}
                      className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                      required
                    />
                  </div>
                  
                  <button
                    type="submit"
                    className="text-white bg-orange-600 hover:bg-orange-700 focus:ring-4 focus:ring-orange-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-orange-600 dark:hover:bg-orange-700"
                  >
                    Change Password
                  </button>
                </div>
              </form>
            </div>

            {/* Biometric Configuration */}
            <div className="p-4 bg-white border border-gray-200 rounded-lg shadow-sm dark:border-gray-700 sm:p-6 dark:bg-gray-800">
              <h3 className="mb-4 text-xl font-semibold dark:text-white">Biometric Configuration</h3>
              
              <form onSubmit={handleBiometricUpdate}>
                <div className="space-y-4">
                  <div>
                    <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                      Biometric Device User ID
                    </label>
                    <input
                      type="number"
                      value={biometricData.user_id_in_device}
                      onChange={(e) => setBiometricData(prev => ({ ...prev, user_id_in_device: e.target.value }))}
                      className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                      placeholder="Enter biometric device user ID"
                    />
                  </div>
                  
                  <button
                    type="submit"
                    className="text-white bg-green-600 hover:bg-green-700 focus:ring-4 focus:ring-green-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-green-600 dark:hover:bg-green-700"
                  >
                    Update Biometric
                  </button>
                </div>
              </form>
            </div>

            {/* Shift Permission */}
            <div className="p-4 bg-white border border-gray-200 rounded-lg shadow-sm dark:border-gray-700 sm:p-6 dark:bg-gray-800">
              <h3 className="mb-4 text-xl font-semibold dark:text-white">Shift Modification Permission</h3>
              
              <form onSubmit={handleShiftPermissionUpdate}>
                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={canModifyShift}
                      onChange={(e) => setCanModifyShift(e.target.checked)}
                      className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                    />
                    <label className="ml-2 text-sm font-medium text-gray-900 dark:text-gray-300">
                      Can modify shifts
                    </label>
                  </div>
                  
                  <button
                    type="submit"
                    className="text-white bg-purple-600 hover:bg-purple-700 focus:ring-4 focus:ring-purple-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-purple-600 dark:hover:bg-purple-700"
                  >
                    Update Permission
                  </button>
                </div>
              </form>
            </div>

            {/* Resignation */}
            <div className="p-4 bg-white border border-gray-200 rounded-lg shadow-sm dark:border-gray-700 sm:p-6 dark:bg-gray-800">
              <h3 className="mb-4 text-xl font-semibold dark:text-white">User Resignation</h3>
              
              <form onSubmit={handleResignationUpdate}>
                <div className="space-y-4">
                  <div>
                    <label className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
                      Resignation Date
                    </label>
                    <input
                      type="date"
                      value={resignationDate}
                      onChange={(e) => setResignationDate(e.target.value)}
                      className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                    />
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      Leave empty to clear resignation date
                    </p>
                  </div>
                  
                  <button
                    type="submit"
                    className="text-white bg-red-600 hover:bg-red-700 focus:ring-4 focus:ring-red-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-red-600 dark:hover:bg-red-700"
                  >
                    Update Resignation
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}