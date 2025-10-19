"use client";

import { useState, useEffect } from 'react';
import { User, CreateUserData } from '@/types/user';
import { userManagementApi } from '@/lib/userManagement';
import UserTable from '@/components/UserManagement/UserTable';
import AddUserModal from '@/components/UserManagement/AddUserModal';
import ImportUsersModal from '@/components/UserManagement/ImportUsersModal';
import Navbar from '@/components/Navbar';
import { fetchUserData } from '@/lib/api';

export default function UserManagementPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Load current user and check permissions
  useEffect(() => {
    const loadCurrentUser = async () => {
      try {
        const userData = await fetchUserData();
        setCurrentUser(userData);
        
        // Check if user has HR permissions
        if (!userData?.userdetails?.is_hr) {
          // Redirect to dashboard if not HR
          window.location.href = '/dashboard';
          return;
        }
        
        await loadUsers();
      } catch (error) {
        console.error('Error loading user data:', error);
        window.location.href = '/login';
      }
    };

    loadCurrentUser();
  }, []);

  // Load users with optional search
  const loadUsers = async (search?: string) => {
    try {
      setLoading(true);
      const usersData = await userManagementApi.getUsers(search);
      setUsers(usersData);
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle search
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    
    // Debounce search
    const timeoutId = setTimeout(() => {
      loadUsers(query);
    }, 300);

    return () => clearTimeout(timeoutId);
  };

  // Handle add user
  const handleAddUser = async (userData: CreateUserData) => {
    try {
      setActionLoading(true);
      await userManagementApi.createUser(userData);
      await loadUsers(searchQuery);
    } catch (error) {
      console.error('Error adding user:', error);
      throw error;
    } finally {
      setActionLoading(false);
    }
  };

  // Handle import users
  const handleImportUsers = async (file: File) => {
    try {
      setActionLoading(true);
      const result = await userManagementApi.bulkImportUsers(file);
      await loadUsers(searchQuery);
      
      // Show success message
      if (result.success > 0) {
        alert(`Successfully imported ${result.success} users.`);
      }
      if (result.errors.length > 0) {
        console.warn('Import errors:', result.errors);
      }
    } catch (error) {
      console.error('Error importing users:', error);
      throw error;
    } finally {
      setActionLoading(false);
    }
  };

  // Handle toggle user status
  const handleToggleUserStatus = async (userId: number) => {
    try {
      await userManagementApi.toggleUserStatus(userId);
      await loadUsers(searchQuery);
    } catch (error) {
      console.error('Error toggling user status:', error);
    }
  };

  // Show loading if current user not loaded
  if (!currentUser) {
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
          <h1 className="text-xl font-semibold text-gray-900 sm:text-2xl dark:text-white py-3 mt-10">
            User Management
          </h1>
          
          <div className="flex flex-col gap-6 p-4 mb-4 bg-white border border-gray-200 rounded-lg shadow-sm 2xl:col-span-2 dark:border-gray-700 sm:p-6 dark:bg-gray-800">
            {/* Search and Actions Bar */}
            <div className="sm:flex">
              <div className="items-center hidden mb-3 sm:flex sm:divide-x sm:divide-gray-100 sm:mb-0 dark:divide-gray-700">
                <form className="lg:pr-3" onSubmit={(e) => e.preventDefault()}>
                  <div className="relative mt-1 lg:w-64 xl:w-96">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={handleSearch}
                      className="bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
                      placeholder="Search for users"
                    />
                  </div>
                </form>
              </div>
              
              <div className="flex items-center ml-auto space-x-2 sm:space-x-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center justify-center w-1/2 px-3 py-2 text-sm font-medium text-center text-white rounded-lg bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 sm:w-auto dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
                >
                  <svg className="w-5 h-5 mr-2 -ml-1" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd"></path>
                  </svg>
                  Add user
                </button>
                
                <button
                  onClick={() => setShowImportModal(true)}
                  className="inline-flex items-center justify-center w-1/2 px-3 py-2 text-sm font-medium text-center text-gray-900 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 focus:ring-4 focus:ring-blue-300 sm:w-auto dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600 dark:hover:text-white dark:hover:bg-gray-700 dark:focus:ring-gray-700"
                >
                  <svg className="w-5 h-5 mr-2 -ml-1" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0015.414 6L12 2.586A2 2 0 0010.586 2H6zm5 6a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V8z" clipRule="evenodd"></path>
                  </svg>
                  Import
                </button>
              </div>
            </div>

            {/* Users Table */}
            <div id="user_management_table_content_container">
              <UserTable 
                users={users}
                onToggleStatus={handleToggleUserStatus}
                loading={loading}
              />
              
              {/* Results Count */}
              <div className="sticky bottom-0 right-0 items-center w-full p-4 bg-white border-t border-gray-200 sm:flex sm:justify-between dark:bg-gray-800 dark:border-gray-700">
                <div className="flex items-center mb-4 sm:mb-0">
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    Showing <span className="font-semibold text-gray-900 dark:text-white">{users.length}</span> results
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <AddUserModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSubmit={handleAddUser}
        loading={actionLoading}
      />

      <ImportUsersModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onSubmit={handleImportUsers}
        loading={actionLoading}
      />
    </>
  );
}