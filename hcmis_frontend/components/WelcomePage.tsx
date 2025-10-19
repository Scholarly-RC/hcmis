import { User } from "@/types/user";
import { getFullUserName } from "@/lib/api";
import Navbar from "./Navbar";

interface WelcomePageProps {
  user: User | null;
  hasUnreadNotification?: boolean;
}

export default function WelcomePage({
  user,
  hasUnreadNotification = false,
}: WelcomePageProps) {
  return (
    <>
      <Navbar user={user} hasUnreadNotification={hasUnreadNotification} />
      <div className="flex flex-col items-center justify-center min-h-screen px-4 2xl:px-0 pt-6 xl:gap-4 dark:bg-gray-900">
        <section className="bg-white dark:bg-gray-900">
          <div className="py-12 px-6 mx-auto max-w-screen-xl text-center lg:py-24">
            <p className="mb-6 text-lg font-normal text-gray-600 lg:text-xl sm:px-16 lg:px-48 dark:text-gray-400">
              Hi, {user ? getFullUserName(user) : "User"}
            </p>
            <h1 className="mb-6 text-4xl font-extrabold tracking-tight leading-none text-gray-900 md:text-5xl lg:text-6xl dark:text-white">
              Welcome to
              <br />
              <span className="text-transparent bg-clip-text bg-custom-scholarly-gradient drop-shadow-custom-scholarly">
                Scholarly Human Capital Management Information System
              </span>
            </h1>
            <p className="mt-4 text-md text-gray-500 lg:text-lg dark:text-gray-400"></p>
          </div>
        </section>
      </div>
    </>
  );
}
