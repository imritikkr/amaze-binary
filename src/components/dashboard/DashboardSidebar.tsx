"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  LayoutDashboard,
  Loader2,
  LogOut,
  Package,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  User,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    title: "MAIN",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "My Profile", href: "/dashboard/profile", icon: User },
      { label: "My Team", href: "/dashboard/team", icon: Users },
      { label: "Shop", href: "/dashboard/shop", icon: ShoppingCart },
      { label: "My Orders", href: "/dashboard/orders", icon: Package },
      { label: "Wallet", href: "/dashboard/wallet", icon: Wallet },
    ],
  },
  {
    title: "ACCOUNT",
    items: [
      { label: "KYC Verification", href: "/dashboard/kyc", icon: ShieldCheck },
      { label: "Notifications", href: "/dashboard/notifications", icon: Bell },
      { label: "Help & Support", href: "/dashboard/support", icon: HelpCircle },
    ],
  },
];

export function DashboardSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isItemActive = (href: string) =>
    href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname === href || pathname.startsWith(`${href}/`);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("Logged out successfully");
      router.push("/login");
    } catch {
      toast.error("Logout failed");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <aside
      className={cn(
        "fixed bottom-0 left-0 top-0 z-40 hidden border-r border-white/10 transition-[width] duration-300 lg:block",
        collapsed ? "w-[82px]" : "w-[264px]",
      )}
    >
      <div className="relative flex h-full flex-col overflow-hidden bg-gradient-to-b from-[#162a1e] via-[#1c3324] to-[#122218] text-white select-none">
        {/* Subtle Architectural Grid + Organic Radial Glow Texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.28) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#e8a020]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 bottom-12 h-48 w-48 rounded-full bg-[#55784c]/20 blur-3xl"
        />

        {/* Brand Header */}
        <div
          className={cn(
            "relative z-10 flex h-18 items-center border-b border-white/10 px-5",
            collapsed ? "justify-center px-3" : "justify-between",
          )}
        >
          <Link href="/dashboard" className="flex items-center gap-2.5">
            {collapsed ? (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e8a020]/30 bg-white/10 shadow-inner">
                <Sparkles size={18} className="text-[#e8a020]" />
              </div>
            ) : (
              <>
                <div className="relative h-9 w-28">
                  <Image
                    src="/amaze-logo.png"
                    alt="Amaze Ayurveda"
                    fill
                    sizes="112px"
                    className="object-contain"
                    priority
                  />
                </div>
                <span className="rounded-full border border-[#e8a020]/30 bg-[#e8a020]/15 px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.18em] text-[#f3ce7b]">
                  Member
                </span>
              </>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/15 hover:text-white"
          >
            {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>

        {/* Navigation Sections */}
        <nav
          aria-label="Member navigation"
          className="relative z-10 flex-1 space-y-6 overflow-y-auto px-3.5 py-5 scrollbar-thin scrollbar-thumb-white/10"
        >
          {navSections.map((sec) => (
            <div key={sec.title} className="space-y-1.5">
              {!collapsed && (
                <span className="block px-3 text-[10px] font-extrabold tracking-[0.2em] text-emerald-100/40">
                  {sec.title}
                </span>
              )}

              <div className="space-y-1">
                {sec.items.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "group relative flex items-center rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors duration-200",
                        collapsed ? "justify-center" : "justify-between",
                        active
                          ? "font-extrabold text-[#162a1e]"
                          : "text-white/75 hover:bg-white/8 hover:text-white",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="desktop-sidebar-active-pill"
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : {
                                  type: "spring",
                                  stiffness: 380,
                                  damping: 32,
                                }
                          }
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#e8a020] via-[#efb03b] to-[#f4c668] shadow-[0_6px_20px_rgba(232,160,32,0.32)]"
                        />
                      )}

                      <div className="relative z-10 flex items-center gap-3">
                        <Icon
                          size={17}
                          className={cn(
                            "shrink-0 transition-transform duration-200 group-hover:scale-105",
                            active
                              ? "text-[#162a1e]"
                              : "text-emerald-100/60 group-hover:text-[#f3ce7b]",
                          )}
                        />
                        {!collapsed && (
                          <span className="tracking-wide">{item.label}</span>
                        )}
                      </div>

                      {!collapsed && active && (
                        <ChevronRight
                          size={14}
                          className="relative z-10 stroke-[2.5] text-[#162a1e]"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Logout Footer */}
        <div className="relative z-10 border-t border-white/10 bg-[#112017]/85 p-3.5 backdrop-blur-md">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title={collapsed ? "Log Out" : undefined}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl border border-rose-400/15 bg-rose-500/10 px-3 py-2.5 text-xs font-bold text-rose-200 transition hover:border-rose-400/30 hover:bg-rose-500/20 hover:text-white active:scale-[0.98] disabled:opacity-60",
              collapsed && "justify-center",
            )}
          >
            {loggingOut ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <LogOut size={16} />
            )}
            {!collapsed && (
              <span>{loggingOut ? "Signing Out..." : "Log Out"}</span>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
