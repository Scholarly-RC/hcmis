export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  is_staff: boolean;
  date_joined: string;
  userdetails?: UserDetails;
}

export interface UserDetails {
  id: number;
  is_hr: boolean;
  can_modify_shift: boolean;
  profile_picture?: string;
  get_user_fullname: string;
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
