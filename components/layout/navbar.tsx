import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/current-user";
import { Logo } from "@/components/layout/logo";
import { MobileDrawer } from "@/components/layout/mobile-drawer";
import { NavExploreDropdown } from "@/components/layout/nav-explore-dropdown";
import { NavProfileDropdown } from "@/components/layout/nav-profile-dropdown";
import { NavSearch } from "@/components/layout/nav-search";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { containerClass } from "@/lib/utils";

export async function Navbar() {
  const user = await getCurrentUser();

  return (
    <div className="sticky top-0 z-40">
      <header className="border-b border-line bg-surface/90 backdrop-blur-md transition-colors">
        <div className={`${containerClass} flex h-18 items-center justify-between gap-4`}>
          <div className="flex items-center min-w-[170px] lg:min-w-[210px] flex-shrink-0">
            <Logo />
          </div>

          <div className="hidden md:flex flex-1 items-center justify-center max-w-xl mx-auto px-2">
            <Suspense
              fallback={
                <div className="h-10 sm:h-11 w-full max-w-lg rounded-full bg-canvas animate-pulse" />
              }
            >
              <NavSearch />
            </Suspense>
          </div>

          <div className="flex items-center justify-end min-w-[170px] lg:min-w-[210px] flex-shrink-0">
            <nav className="hidden items-center gap-1.5 md:flex">
              <NavExploreDropdown />

              <Link
                href="/about"
                className="rounded-full px-3.5 py-2 text-xs sm:text-sm font-bold text-ink/80 hover:text-brand-text hover:bg-brand-soft/60 transition"
              >
                About
              </Link>
              <Link
                href="/contact"
                className="rounded-full px-3.5 py-2 text-xs sm:text-sm font-bold text-ink/80 hover:text-brand-text hover:bg-brand-soft/60 transition"
              >
                Contact
              </Link>

              <ThemeToggle className="mx-1" />

              {user ? (
                <NavProfileDropdown user={user} />
              ) : (
                <div className="flex items-center gap-2 pl-1">
                  <Link
                    href="/login"
                    className="rounded-full border border-line bg-elevated px-4 py-2 text-xs sm:text-sm font-bold text-ink hover:text-brand-text hover:border-brand/40 hover:bg-brand-soft/40 transition"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-full bg-brand px-5 py-2 text-xs sm:text-sm font-bold text-white shadow-md shadow-brand/20 hover:bg-brand-dark transition"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </nav>

            <div className="flex items-center gap-2 ml-auto md:hidden">
              <ThemeToggle />
              <MobileDrawer user={user} />
            </div>
          </div>
        </div>

        <div className="border-t border-line px-4 py-2.5 md:hidden">
          <Suspense fallback={null}>
            <NavSearch />
          </Suspense>
        </div>
      </header>
    </div>
  );
}
