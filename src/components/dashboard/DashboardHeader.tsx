"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Bell, ChevronRight, Sparkles, User } from "lucide-react";

interface HeaderProps {
  member?: {
    name: string;
    userId: string;
    avatarUrl?: string | null;
  } | null;
  unreadCount?: number;
}

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/profile": "My Profile",
  "/dashboard/profile/personal": "Personal Information",
  "/dashboard/profile/address": "Address Details",
  "/dashboard/profile/bank": "Bank Details",
  "/dashboard/profile/change-password": "Change Password",
  "/dashboard/team": "My Team",
  "/dashboard/shop": "Ayurvedic Store",
  "/dashboard/orders": "My Orders",
  "/dashboard/wallet": "Amaze Wallet",
  "/dashboard/network": "My Network",
  "/dashboard/referrals": "My Referrals",
  "/dashboard/rewards": "Rewards & Achievements",
  "/dashboard/activation": "Activation Details",
  "/dashboard/kyc": "KYC Verification",
  "/dashboard/notifications": "Notifications",
  "/dashboard/support": "Help & Support",
  "/dashboard/settings": "Settings",
  "/dashboard/login-history": "Login History",
};

function formatSlugTitle(segment: string): string {
  return segment
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getPageTitle(pathname: string): string {
  const cleanPath = pathname.replace(/\/+$/, "") || "/dashboard";
  if (pageTitles[cleanPath]) return pageTitles[cleanPath];

  const matchedRoute = Object.keys(pageTitles)
    .filter((route) => route !== "/dashboard")
    .sort((a, b) => b.length - a.length)
    .find((route) => cleanPath.startsWith(`${route}/`));

  if (matchedRoute) return pageTitles[matchedRoute];

  const lastSegment = cleanPath.split("/").filter(Boolean).pop();
  return lastSegment ? formatSlugTitle(lastSegment) : "Member Workspace";
}

export function DashboardHeader({ member, unreadCount = 0 }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const cleanPath = pathname.replace(/\/+$/, "") || "/dashboard";
  const pageTitle = getPageTitle(cleanPath);
  const isDashboardHome = cleanPath === "/dashboard";

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-3 border-b border-[#e5e2d5] bg-[#fcfbf7]/90 px-4 shadow-[0_4px_20px_rgba(28,51,36,0.03)] backdrop-blur-xl sm:px-6">
      {/* Left: Back Button + Active Page Title (Mobile & Desktop) */}
      <div className="flex min-w-0 items-center gap-3">
        {isDashboardHome ? (
          <>
            {/* Mobile Brand Logo on Dashboard Home */}
            <Link
              href="/dashboard"
              className="relative h-8 w-24 shrink-0 lg:hidden"
            >
              <Image
                src="/amaze-logo.png"
                alt="Amaze Ayurveda"
                fill
                sizes="96px"
                className="object-contain"
                priority
              />
            </Link>

            {/* Desktop Home Header */}
            <div className="hidden min-w-0 flex-col lg:flex">
              <h1
                className="truncate text-lg font-bold tracking-tight text-[#1c3324]"
                style={{ fontFamily: "Georgia, serif" }}
              >
                Dashboard Overview
              </h1>
            </div>
          </>
        ) : (
          <motion.div
            key={cleanPath}
            initial={prefersReducedMotion ? false : { opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className="flex min-w-0 items-center gap-3"
          >
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              className="group flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#dce2d4] bg-white text-[#1c3324] shadow-2xs transition hover:border-[#1c3324] hover:bg-[#1c3324] hover:text-white active:scale-95"
            >
              <ArrowLeft
                size={17}
                className="transition-transform duration-150 group-hover:-translate-x-0.5"
              />
            </button>

            <div className="min-w-0">
              {/* Desktop Mini Breadcrumb */}
              <div className="hidden items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#7a8678] sm:flex">
                <Link
                  href="/dashboard"
                  className="transition-colors hover:text-[#1c3324]"
                >
                  Dashboard
                </Link>
                <ChevronRight size={11} className="text-[#b3bcb0]" />
                <span className="truncate text-[#55784c]">{pageTitle}</span>
              </div>

              {/* Active Page Title (Mobile + Desktop) */}
              <h1 className="truncate text-sm font-extrabold tracking-tight text-[#1c3324] sm:text-base">
                {pageTitle}
              </h1>
            </div>
          </motion.div>
        )}
      </div>

      {/* Right: Notifications & Member Profile Pill */}
      <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
        <Link
          href="/dashboard/notifications"
          aria-label="Notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#e5e2d5] bg-white text-[#1c3324] transition hover:border-[#55784c] hover:bg-[#f4f7f0]"
        >
          <Bell size={17} />

          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e8a020] px-1 font-mono text-[9px] font-extrabold text-[#162a1e] shadow-2xs">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Link>

        {member && (
          <Link
            href="/dashboard/profile"
            className="flex items-center gap-2.5 rounded-full border border-[#e5e2d5] bg-white py-1 pl-3 pr-1 shadow-2xs transition hover:border-[#1c3324]"
          >
            <div className="hidden text-right sm:block">
              <p className="max-w-[130px] truncate text-xs font-bold leading-tight text-[#1c3324]">
                {member.name}
              </p>
              <p className="font-mono text-[10px] font-semibold leading-tight text-[#6e7b6c]">
                {member.userId}
              </p>
            </div>

            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1c3324]/10 ring-1 ring-[#1c3324]/15">
              {member.avatarUrl ? (
                <Image
                  src={member.avatarUrl}
                  alt={member.name}
                  fill
                  sizes="32px"
                  className="object-cover"
                />
              ) : (
                <User size={15} className="text-[#1c3324]" />
              )}
            </div>
          </Link>
        )}
      </div>
    </header>
  );
}
