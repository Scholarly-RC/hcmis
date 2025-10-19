import { User, NotificationButtonIndicator } from "@/types/user";

export async function fetchApiData(endpoint: string): Promise<any> {
  try {
    const res = await fetch(`/api/proxy/${endpoint}` as string, {
      cache: "no-store",
      credentials: "include",
    });
    return res.ok ? await res.json() : null;
  } catch (error) {
    console.error(`Failed to fetch ${endpoint}:`, error);
    return null;
  }
}

function normalizeUser(apiUser: any): User {
  // Map API fields (user_details) to frontend expectations (userdetails)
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
      is_hr: role === "HR",
      get_user_fullname: apiUser.full_name || `${apiUser.first_name} ${apiUser.last_name}`.trim(),
    },
  } as User;
}

export async function fetchUserData(): Promise<User | null> {
  const raw = await fetchApiData("auth/me");
  if (!raw) return null;
  try {
    return normalizeUser(raw);
  } catch (e) {
    console.error("Failed to normalize user", e);
    return null;
  }
}

export async function fetchNotificationStatus(): Promise<NotificationButtonIndicator | null> {
  return await fetchApiData("notifications/indicator");
}

export function getFullUserName(user: User): string {
  if (user.userdetails?.get_user_fullname) {
    return user.userdetails.get_user_fullname;
  }
  if (user.full_name) {
    return user.full_name;
  }
  return `${user.first_name} ${user.last_name}`.trim() || user.username;
}
