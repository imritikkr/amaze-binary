// src/actions/user/verify-mobile.ts
"use server";

import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/session";
import { VerificationPurpose } from "@/generated/prisma";
import { sendEmailOtpMail } from "@/lib/mail/sendEmailOtp";
import { revalidatePath } from "next/cache";

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const MAX_OTP_ATTEMPTS = 5;

function hashOtp(userId: string, email: string, otp: string): string {
  return crypto
    .createHash("sha256")
    .update(`${userId}:${email.trim().toLowerCase()}:${otp.trim()}`)
    .digest("hex");
}

export async function getVerificationStatus() {
  const session = await getSession();
  if (!session) {
    return { success: false, message: "Unauthorized" };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      emailVerified: true,
      phoneVerified: true,
    },
  });

  if (!user) {
    return { success: false, message: "Member not found" };
  }

  return {
    success: true,
    data: {
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
    },
  };
}

// Add to src/actions/verification.ts

export async function verifyPhoneWithPhoneEmail(userJsonUrl: string) {
  try {
    const session = await getSession();
    if (!session) {
      return { success: false, message: "Unauthorized. Please log in again." };
    }

    if (!userJsonUrl || typeof userJsonUrl !== "string") {
      return { success: false, message: "Invalid verification payload." };
    }

    // 1. Validate that the URL strictly originates from Phone.Email's official host
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(userJsonUrl);
    } catch {
      return { success: false, message: "Malformed verification URL." };
    }

    if (
      parsedUrl.protocol !== "https:" ||
      parsedUrl.hostname !== "user.phone.email"
    ) {
      return {
        success: false,
        message: "Untrusted verification source.",
      };
    }

    // 2. Fetch verified phone details server-side
    const response = await fetch(parsedUrl.toString(), {
      method: "GET",
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        success: false,
        message: "Failed to validate OTP session with Phone.Email.",
      };
    }

    const payload = (await response.json()) as {
      user_country_code?: string;
      user_phone_number?: string;
    };

    const verifiedCountryCode = (payload.user_country_code || "").replace(
      /\D/g,
      "",
    );
    const verifiedPhone = (payload.user_phone_number || "").replace(/\D/g, "");

    if (!verifiedPhone) {
      return {
        success: false,
        message: "Phone number not returned by verification service.",
      };
    }

    // 3. Compare verified mobile against the member's saved 10-digit number
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        mobile: true,
        phoneVerified: true,
      },
    });

    if (!user) {
      return { success: false, message: "Member record not found." };
    }

    if (user.phoneVerified) {
      return { success: true, message: "Mobile number is already verified." };
    }

    const savedMobile = user.mobile.replace(/\D/g, "").slice(-10);
    const receivedMobile = verifiedPhone.slice(-10);

    if (
      (verifiedCountryCode && verifiedCountryCode !== "91") ||
      savedMobile !== receivedMobile
    ) {
      return {
        success: false,
        message: `Verified number (+${verifiedCountryCode || "91"} ${receivedMobile}) does not match your saved mobile (+91 ${savedMobile}).`,
      };
    }

    // 4. Mark mobile as verified in MongoDB
    await prisma.user.update({
      where: { id: user.id },
      data: { phoneVerified: true },
    });

    revalidatePath("/dashboard/profile");
    revalidatePath("/dashboard/profile/personal");

    return {
      success: true,
      message: "Mobile number verified successfully!",
    };
  } catch (error) {
    console.error("verifyPhoneWithPhoneEmail error:", error);
    return {
      success: false,
      message: "Unable to verify mobile number. Please try again.",
    };
  }
}
