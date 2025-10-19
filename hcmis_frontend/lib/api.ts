import { User, NotificationButtonIndicator } from "@/types/user";

export async function fetchApiData(endpoint: string): Promise<any> {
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

export async function fetchUserData(): Promise<User | null> {
  return await fetchApiData("auth/me");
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
