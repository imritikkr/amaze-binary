// src/app/dashboard/verify-email/page.tsx
import React, { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { VerifyEmailClient } from "./VerifyEmailClient";
import { AmazeLoader } from "@/components/ui/AmazeLoader";

export const metadata = {
  title: "Verify Email | Amaze Ayurveda",
  description: "Verify your email address via 6-digit OTP.",
};

export default async function VerifyEmailPage() {
  await connection();

  const session = await getSession();
  if (!session?.userId) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      userId: true,
      name: true,
      email: true,
      emailVerified: true,
      accountStatus: true,
    },
  });

  if (!user || user.accountStatus !== "ACTIVE") {
    redirect("/login");
  }

  return (
    <Suspense
      fallback={
        <AmazeLoader
          variant="section"
          label="Loading Email Verification..."
          sublabel="Checking your account verification status"
        />
      }
    >
      <VerifyEmailClient
        initialEmail={user.email ?? ""}
        initialVerified={user.emailVerified}
        memberName={user.name}
        memberUserId={user.userId}
      />
    </Suspense>
  );
}
