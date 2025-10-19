"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

async function fetchApiData(endpoint: string) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_APP_URL}/api/proxy/${endpoint}`,
      {
        cache: "no-store",
      },
    );
    return res.ok ? await res.json() : null;
  } catch (error) {
    console.error(`Failed to fetch ${endpoint}:`, error);
    return null;
  }
}

export default function DashboardPage() {
  const router = useRouter();
  const [me, setMe] = useState<any>(null);
  const [departments, setDepartments] = useState<any>(null);
  const [shifts, setShifts] = useState<any>(null);
  const [holidays, setHolidays] = useState<any>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [meRes, deptRes, shiftRes, holidayRes] = await Promise.all([
        fetchApiData("auth/me"),
        fetchApiData("departments?limit=5"),
        fetchApiData("shifts?limit=3"),
        fetchApiData("holidays?limit=5"),
      ]);
      if (!mounted) return;
      setMe(meRes);
      setDepartments(deptRes);
      setShifts(shiftRes);
      setHolidays(holidayRes);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
    }
  }

  return (
    <main className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">HRIS Dashboard</h1>
        <button
          onClick={handleLogout}
          className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Logout
        </button>
      </div>

      {/* User Info Card */}
      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <h2 className="text-lg font-medium mb-4">
          Welcome, {me?.full_name || "User"}!
        </h2>
        {me ? (
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p>
                <strong>Name:</strong>{" "}
                {me.full_name || `${me.first_name} ${me.last_name}`}
              </p>
              <p>
                <strong>Email:</strong> {me.email}
              </p>
              <p>
                <strong>Username:</strong> {me.username}
              </p>
            </div>
            <div className="space-y-2">
              <p>
                <strong>Department:</strong>{" "}
                {me.department_name || "Not assigned"}
              </p>
              <p>
                <strong>Role:</strong> {me.is_staff ? "Staff" : "Employee"}
              </p>
              <p>
                <strong>Joined:</strong>{" "}
                {me.date_joined
                  ? new Date(me.date_joined).toLocaleDateString()
                  : ""}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-gray-500">Unable to load user information</p>
        )}
      </div>

      {/* Quick Stats Grid */}
      <div className="grid md:grid-cols-3 gap-6 mb-6">
        {/* Departments Card */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-md font-medium mb-3 text-blue-600">
            Departments
          </h3>
          {departments?.results ? (
            <div className="space-y-2">
              {departments.results.map((dept: any) => (
                <div key={dept.id} className="flex justify-between text-sm">
                  <span>{dept.name}</span>
                  <span className="text-gray-500">
                    {dept.users_count} users
                  </span>
                </div>
              ))}
              <p className="text-xs text-gray-500 mt-2">
                Total: {departments.count} departments
              </p>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No departments data</p>
          )}
        </div>

        {/* Shifts Card */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-md font-medium mb-3 text-green-600">
            Active Shifts
          </h3>
          {shifts?.results ? (
            <div className="space-y-2">
              {shifts.results.map((shift: any) => (
                <div key={shift.id} className="text-sm">
                  <div className="font-medium">{shift.description}</div>
                  <div className="text-gray-500">
                    {shift.twelve_hour_format}
                  </div>
                </div>
              ))}
              <p className="text-xs text-gray-500 mt-2">
                Total: {shifts.count} shifts
              </p>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No shifts data</p>
          )}
        </div>

        {/* Holidays Card */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-md font-medium mb-3 text-purple-600">
            Upcoming Holidays
          </h3>
          {holidays?.results ? (
            <div className="space-y-2">
              {holidays.results.map((holiday: any) => (
                <div key={holiday.id} className="text-sm">
                  <div className="font-medium">{holiday.name}</div>
                  <div className="text-gray-500">
                    {holiday.display_date}{" "}
                    {holiday.is_regular ? "(Regular)" : "(Special)"}
                  </div>
                </div>
              ))}
              <p className="text-xs text-gray-500 mt-2">
                Total: {holidays.count} holidays
              </p>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No holidays data</p>
          )}
        </div>
      </div>

      {/* API Explorer Section */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-medium mb-4">API Explorer</h3>
        <p className="text-gray-600 mb-4">
          Your HRIS system is now fully API-enabled! Here are some endpoints you
          can explore:
        </p>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <h4 className="font-medium mb-2">Core Endpoints:</h4>
            <ul className="text-sm space-y-1 text-gray-600">
              <li>
                <code className="bg-gray-100 px-2 py-1 rounded">
                  /api/proxy/departments
                </code>
              </li>
              <li>
                <code className="bg-gray-100 px-2 py-1 rounded">
                  /api/proxy/users
                </code>
              </li>
              <li>
                <code className="bg-gray-100 px-2 py-1 rounded">
                  /api/proxy/user-details
                </code>
              </li>
              <li>
                <code className="bg-gray-100 px-2 py-1 rounded">
                  /api/proxy/notifications
                </code>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-medium mb-2">Attendance Endpoints:</h4>
            <ul className="text-sm space-y-1 text-gray-600">
              <li>
                <code className="bg-gray-100 px-2 py-1 rounded">
                  /api/proxy/attendance-records
                </code>
              </li>
              <li>
                <code className="bg-gray-100 px-2 py-1 rounded">
                  /api/proxy/shifts
                </code>
              </li>
              <li>
                <code className="bg-gray-100 px-2 py-1 rounded">
                  /api/proxy/daily-shift-schedules
                </code>
              </li>
              <li>
                <code className="bg-gray-100 px-2 py-1 rounded">
                  /api/proxy/holidays
                </code>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-4 p-3 bg-blue-50 rounded">
          <p className="text-sm text-blue-700">
            💡 <strong>Next Steps:</strong> Each API endpoint supports
            filtering, searching, and pagination. You can now build rich
            frontend interfaces that consume this data!
          </p>
        </div>
      </div>

      {/* Debug Info */}
      <div className="mt-6 p-4 bg-gray-100 rounded">
        <details>
          <summary className="cursor-pointer font-medium">
            Debug: Raw API Response
          </summary>
          <div className="mt-2 text-xs grid gap-4">
            <div>
              <strong>User Data:</strong>
              <pre className="mt-1 overflow-auto bg-white p-2 rounded">
                {JSON.stringify(me, null, 2)}
              </pre>
            </div>
          </div>
        </details>
      </div>
      <div className="mt-4">
        <a href="/jobs" className="text-blue-600 hover:underline">
          View Jobs
        </a>
      </div>
      <div className="mt-4 space-x-4">
        <a href="/jobs" className="text-blue-600 hover:underline">
          Jobs
        </a>
        <a href="/departments" className="text-blue-600 hover:underline">
          Departments
        </a>
        <a href="/attendance" className="text-blue-600 hover:underline">
          Attendance
        </a>
        <a href="/leaves" className="text-blue-600 hover:underline">
          Leaves
        </a>
        <a href="/payslips" className="text-blue-600 hover:underline">
          Payslips
        </a>
      </div>
    </main>
  );
}
