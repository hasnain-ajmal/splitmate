import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { initials } from "@/lib/utils";
import LogoutButton from "@/components/LogoutButton";
import NavLinks from "@/components/NavLinks";
import RealtimeRefresher from "@/components/RealtimeRefresher";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  return (
    <div className="page-glow min-h-screen">
      <nav className="glass sticky top-0 z-40">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-6">
            <Link href="/app" className="text-lg font-bold gradient-text">
              SplitMate
            </Link>
            <NavLinks />
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
                style={{ backgroundColor: user.avatarColor }}
              >
                {initials(user.name)}
              </span>
              <span className="text-sm hidden sm:inline">{user.name}</span>
            </div>
            <LogoutButton />
          </div>
        </div>
      </nav>
      <main className="max-w-5xl mx-auto px-6 py-8">{children}</main>
      <RealtimeRefresher userId={user.id} />
    </div>
  );
}
