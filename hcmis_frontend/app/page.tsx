"use client";

import { useEffect, useState } from "react";
import WelcomePage from "@/components/WelcomePage";
import { fetchUserData, fetchNotificationStatus } from "@/lib/api";
import type { User } from "@/types/user";

export default function RootPage() {
  const [user, setUser] = useState<User | null>(null);
  const [hasUnread, setHasUnread] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [u, notif] = await Promise.all([
        fetchUserData(),
        fetchNotificationStatus(),
      ]);
      if (!mounted) return;
      setUser(u);
      setHasUnread(Boolean(notif?.has_unread_notification));
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return <WelcomePage user={user} hasUnreadNotification={hasUnread} />;
}
