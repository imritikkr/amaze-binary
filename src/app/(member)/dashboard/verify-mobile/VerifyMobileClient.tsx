// src/components/dashboard/VerifyMobileClient.tsx
"use client";

import React, { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowRight,
  CheckCircle2,
  Edit3,
  Loader2,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";

// Adjust import path if verifyPhoneWithPhoneEmail lives in another file (e.g. "@/actions/user/verify-email")
import { verifyPhoneWithPhoneEmail } from "@/actions/user/verify-mobile";

declare global {
  interface Window {
    phoneEmailListener?: (userObj: { user_json_url: string }) => void;
  }
}

type VerifyMobileClientProps = {
  initialMobile: string;
  initialVerified: boolean;
  memberName: string;
  memberUserId: string;
};

function formatIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(-10);
  if (digits.length !== 10) return raw;
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

export function VerifyMobileClient({
  initialMobile,
  initialVerified,
  memberName,
  memberUserId,
}: VerifyMobileClientProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const [verified, setVerified] = useState(initialVerified);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [isPending, startTransition] = useTransition();
  const processingRef = useRef(false);

  const clientId = process.env.NEXT_PUBLIC_PHONE_EMAIL_CLIENT_ID || "";
  const formattedMobile = formatIndianMobile(initialMobile);

  useEffect(() => {
    window.phoneEmailListener = (userObj) => {
      const jsonUrl = userObj?.user_json_url;
      if (!jsonUrl || processingRef.current) return;

      processingRef.current = true;
      startTransition(async () => {
        try {
          const res = await verifyPhoneWithPhoneEmail(jsonUrl);

          if (!res.success) {
            toast.error(res.message);
            return;
          }

          toast.success(res.message);
          setVerified(true);
          router.refresh();
        } catch (error) {
          console.error("Phone verification callback error:", error);
          toast.error("Unable to complete mobile verification.");
        } finally {
          processingRef.current = false;
        }
      });
    };

    return () => {
      delete window.phoneEmailListener;
    };
  }, [router]);

  return (
    <div className="mx-auto w-full max-w-xl space-y-6 pb-24">
      {!verified && clientId && (
        <Script
          src="https://www.phone.email/sign_in_button_v1.js"
          strategy="afterInteractive"
          onLoad={() => setScriptLoaded(true)}
        />
      )}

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
                Mobile Verification
              </h1>
              <p className="mt-1.5 text-xs leading-6 text-emerald-100/75 sm:text-sm">
                Verify your registered mobile number for {memberName} (
                <span className="font-mono font-bold text-[#f3ce7b]">
                  {memberUserId}
                </span>
                ) to secure withdrawals, order updates &amp; account access.
              </p>
            </div>

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#e8a020]/30 bg-white/10 text-[#f3ce7b]">
              <Smartphone size={22} />
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8">
          {verified ? (
            /* VERIFIED STATE */
            <div className="space-y-6">
              <div className="flex items-start gap-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <CheckCircle2 size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-extrabold text-emerald-950">
                      Mobile Number Verified
                    </p>
                    <span className="rounded-full bg-emerald-600/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                      Active
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-sm font-bold text-emerald-900">
                    {formattedMobile}
                  </p>
                  <p className="mt-1 text-xs text-emerald-700">
                    Your mobile number is verified and linked to your Amaze
                    Ayurveda member ID.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/dashboard/profile"
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#dce2d4] bg-[#fafbf8] px-4 text-xs font-extrabold uppercase tracking-wider text-[#1c3324] transition hover:border-[#1c3324] hover:bg-[#f0f4ed]"
                >
                  <Edit3 size={14} />
                  <span>Back to Profile</span>
                </Link>

                <Link
                  href="/dashboard"
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1c3324] px-4 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#2c4b36]"
                >
                  <span>Go to Dashboard</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ) : (
            /* UNVERIFIED STATE */
            <div className="space-y-6">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#4c5b4b]">
                    Registered Mobile Number
                  </span>
                  <Link
                    href="/dashboard/profile/personal"
                    className="text-[11px] font-bold text-[#55784c] hover:underline"
                  >
                    Need help?
                  </Link>
                </div>

                <div className="flex h-12 items-center gap-3 rounded-2xl border-2 border-[#dce2d4] bg-[#f6f8f3] px-4">
                  <Phone size={17} className="shrink-0 text-[#55784c]" />
                  <span className="font-mono text-sm font-bold text-[#1c3324]">
                    {formattedMobile}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-5 text-[#6e7b6c]">
                  Please verify with the{" "}
                  <strong>exact same mobile number</strong> shown above. Numbers
                  that do not match your account record will be rejected.
                </p>
              </div>

              {/* Phone.Email Verification Widget Container */}
              <div className="rounded-2xl border border-[#e5e2d5] bg-[#faf9f4] p-5 text-center">
                {isPending ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-3">
                    <Loader2 className="h-6 w-6 animate-spin text-[#1c3324]" />
                    <p className="text-xs font-bold text-[#1c3324]">
                      Confirming OTP with verification server...
                    </p>
                  </div>
                ) : !clientId ? (
                  <p className="text-xs font-semibold text-rose-600">
                    Mobile OTP service is not configured
                    (NEXT_PUBLIC_PHONE_EMAIL_CLIENT_ID missing).
                  </p>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div
                      className="pe_signin_button"
                      data-client-id={clientId}
                    />
                    {!scriptLoaded && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[#7c887a]">
                        <Loader2 size={12} className="animate-spin" />
                        Loading OTP verification button...
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl border border-[#e6eadf] bg-[#f5f8f1] p-3.5 text-xs text-[#4e5e4d]">
                <ShieldCheck
                  size={16}
                  className="mt-0.5 shrink-0 text-[#55784c]"
                />
                <span>
                  Instant SMS/WhatsApp OTP verification powered by Phone.Email.
                  Your number is never shared publicly.
                </span>
              </div>
            </div>
          )}
        </div>
      </motion.section>
    </div>
  );
}
