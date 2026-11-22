// src/components/dashboard/VerifyEmailClient.tsx
"use client";

import React, { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { sendEmailOtp, verifyEmailOtp } from "@/actions/user/verify-email";
import { cn } from "@/lib/utils";

type VerifyEmailClientProps = {
  initialEmail: string;
  initialVerified: boolean;
  memberName: string;
  memberUserId: string;
};

export function VerifyEmailClient({
  initialEmail,
  initialVerified,
  memberName,
  memberUserId,
}: VerifyEmailClientProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const [email, setEmail] = useState(initialEmail);
  const [verified, setVerified] = useState(initialVerified);
  const [editingEmail, setEditingEmail] = useState(!initialVerified);

  const [step, setStep] = useState<"EMAIL" | "OTP">("EMAIL");
  const [otpDigits, setOtpDigits] = useState<string[]>([
    "",
    "",
    "",
    "",
    "",
    "",
  ]);
  const [cooldown, setCooldown] = useState(0);
  const [isPending, startTransition] = useTransition();

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Countdown timer for OTP resend
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isPending) return;

    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      toast.error("Please add your email address in Profile first.");
      return;
    }

    startTransition(async () => {
      const res = await sendEmailOtp();

      if (!res.success) {
        toast.error(res.message);
        const retryAfter = res.data?.retryAfter;
        if (retryAfter && retryAfter > 0) {
          setCooldown(retryAfter);
          setStep("OTP");
        }
        return;
      }

      toast.success(res.message);
      setStep("OTP");
      setOtpDigits(["", "", "", "", "", ""]);
      setCooldown(res.data?.resendAfter ?? 60);
      setTimeout(() => inputRefs.current[0]?.focus(), 80);
    });
  };

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    // Handle pasting full 6-digit OTP
    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split("");
      setOtpDigits((prev) => {
        const next = [...prev];
        chars.forEach((c, idx) => {
          if (index + idx < 6) next[index + idx] = c;
        });
        return next;
      });
      const focusIdx = Math.min(5, index + chars.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = clean;
      return next;
    });

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPending) return;

    const otp = otpDigits.join("");
    if (otp.length !== 6) {
      toast.error("Please enter the complete 6-digit OTP.");
      return;
    }

    startTransition(async () => {
      const res = await verifyEmailOtp(otp);

      if (!res.success) {
        toast.error(res.message);
        return;
      }

      toast.success(res.message);
      setVerified(true);
      setEditingEmail(false);
      setStep("EMAIL");
      router.refresh();
    });
  };

  const hasSavedEmail = Boolean(initialEmail.trim());

  return (
    <div className="mx-auto w-full max-w-xl space-y-6 pb-24">
      <motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="overflow-hidden rounded-3xl border border-[#e5e2d5] bg-white shadow-[0_16px_50px_rgba(28,51,36,0.06)]"
      >
        {/* Top Forest Banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#162a1e] via-[#1c3324] to-[#0f3d26] px-6 py-8 text-white sm:px-8">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full border-[22px] border-[#e8a020]/10" />

          <div className="relative flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#f3ce7b]">
                <Sparkles size={11} />
                Account Security
              </span>
              <h1
                className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl"
                style={{ fontFamily: "Georgia, serif" }}
              >
                Email Verification
              </h1>
              <p className="mt-1.5 text-xs leading-6 text-emerald-100/75 sm:text-sm">
                Verify your email for {memberName} (
                <span className="font-mono font-bold text-[#f3ce7b]">
                  {memberUserId}
                </span>
                ) to receive order invoices, payout alerts &amp; password
                recovery codes.
              </p>
            </div>

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#e8a020]/30 bg-white/10 text-[#f3ce7b]">
              <Mail size={22} />
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8">
          {!hasSavedEmail ? (
            /* NO EMAIL SAVED ON PROFILE YET */
            <div className="space-y-5">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
                <p className="text-sm font-extrabold text-amber-950">
                  No Email Address Saved
                </p>
                <p className="mt-1 text-xs leading-5 text-amber-800">
                  Please add your email address in your Personal Information
                  settings first, then return here to verify it via OTP.
                </p>
              </div>

              <Link
                href="/dashboard/profile/personal"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1c3324] px-6 text-xs font-extrabold uppercase tracking-wider text-white shadow-md transition hover:bg-[#2c4b36]"
              >
                <span>Add Email in Personal Profile</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          ) : verified && !editingEmail ? (
            /* VERIFIED STATE */
            <div className="space-y-6">
              <div className="flex items-start gap-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <CheckCircle2 size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-extrabold text-emerald-950">
                      Email Verified
                    </p>
                    <span className="rounded-full bg-emerald-600/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                      Active
                    </span>
                  </div>
                  <p className="mt-1 break-all font-mono text-xs font-bold text-emerald-900 sm:text-sm">
                    {email}
                  </p>
                  <p className="mt-1 text-xs text-emerald-700">
                    Your email is verified and protected for security alerts and
                    receipts.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/dashboard/profile/personal"
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#dce2d4] bg-[#fafbf8] px-4 text-xs font-extrabold uppercase tracking-wider text-[#1c3324] transition hover:border-[#1c3324] hover:bg-[#f0f4ed]"
                >
                  <Edit3 size={14} />
                  <span>Update Email in Profile</span>
                </Link>

                <Link
                  href="/dashboard"
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1c3324] px-4 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#2c4b36]"
                >
                  <span>Back to Dashboard</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ) : step === "EMAIL" ? (
            /* STEP 1: CONFIRM SAVED EMAIL & SEND OTP */
            <form onSubmit={handleSendOtp} className="space-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="verify-email-input"
                    className="block text-xs font-extrabold uppercase tracking-wider text-[#4c5b4b]"
                  >
                    Registered Email Address
                  </label>
                  <Link
                    href="/dashboard/profile/personal"
                    className="text-[11px] font-bold text-[#55784c] hover:underline"
                  >
                    Edit in Profile
                  </Link>
                </div>

                <div className="flex h-12 items-center gap-3 rounded-2xl border-2 border-[#dce2d4] bg-[#f6f8f3] px-4">
                  <Mail size={17} className="shrink-0 text-[#55784c]" />
                  <input
                    id="verify-email-input"
                    type="email"
                    readOnly
                    value={email}
                    className="h-full min-w-0 flex-1 cursor-not-allowed bg-transparent font-mono text-sm font-bold text-[#1c3324] outline-none"
                  />
                </div>
                <p className="mt-2 text-xs text-[#6e7b6c]">
                  We will send a 6-digit One-Time Password (OTP) to this
                  registered inbox.
                </p>
              </div>

              <button
                type="submit"
                disabled={isPending || !email.trim()}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1c3324] px-6 text-xs font-extrabold uppercase tracking-wider text-white shadow-md transition hover:bg-[#2c4b36] disabled:opacity-55"
              >
                {isPending ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Send size={15} className="text-[#f3ce7b]" />
                )}
                <span>
                  {isPending ? "Sending OTP..." : "Send Verification OTP"}
                </span>
              </button>
            </form>
          ) : (
            /* STEP 2: VERIFY 6-DIGIT OTP */
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#e5e2d5] bg-[#f8f7f1] p-3.5">
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7a8678]">
                    OTP Sent To
                  </p>
                  <p className="truncate font-mono text-xs font-bold text-[#1c3324] sm:text-sm">
                    {email}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setStep("EMAIL")}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#dce2d4] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#1c3324] hover:bg-[#f0f4ed]"
                >
                  <ArrowLeft size={12} />
                  Back
                </button>
              </div>

              <div>
                <label className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#4c5b4b]">
                  <KeyRound size={14} className="text-[#55784c]" />
                  <span>Enter 6-Digit Verification Code</span>
                </label>

                <div className="grid grid-cols-6 gap-2 sm:gap-3">
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        inputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleDigitChange(index, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(index, e)}
                      aria-label={`OTP digit ${index + 1}`}
                      className={cn(
                        "h-12 w-full rounded-xl border-2 bg-[#fafbf8] text-center font-mono text-lg font-extrabold text-[#1c3324] outline-none transition sm:h-14 sm:text-xl",
                        digit
                          ? "border-[#1c3324] bg-white shadow-2xs"
                          : "border-[#dce2d4] focus:border-[#55784c] focus:bg-white",
                      )}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={isPending || otpDigits.join("").length !== 6}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1c3324] to-[#294c35] px-6 text-xs font-extrabold uppercase tracking-wider text-white shadow-md transition hover:brightness-105 disabled:opacity-55"
              >
                {isPending ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <ShieldCheck size={16} className="text-[#f3ce7b]" />
                )}
                <span>
                  {isPending ? "Verifying..." : "Verify & Confirm Email"}
                </span>
              </button>

              <div className="flex items-center justify-between border-t border-[#efede3] pt-4 text-xs">
                <span className="text-[#6e7b6c]">
                  Didn&apos;t receive the email?
                </span>

                <button
                  type="button"
                  disabled={isPending || cooldown > 0}
                  onClick={() => handleSendOtp()}
                  className="inline-flex items-center gap-1.5 font-extrabold text-[#1c3324] hover:text-[#55784c] disabled:cursor-not-allowed disabled:text-[#98a396]"
                >
                  <RefreshCw
                    size={13}
                    className={cn(isPending && "animate-spin")}
                  />
                  <span>
                    {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </motion.section>
    </div>
  );
}
