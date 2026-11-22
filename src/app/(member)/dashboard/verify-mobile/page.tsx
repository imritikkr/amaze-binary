// src/app/dashboard/verify-mobile/page.tsx
import React, { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { VerifyMobileClient } from "./VerifyMobileClient";
import { AmazeLoader } from "@/components/ui/AmazeLoader";

export const metadata = {
  title: "Verify Mobile | Amaze Ayurveda",
  description: "Verify your registered mobile number via OTP.",
};

export default async function VerifyMobilePage() {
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
      mobile: true,
      phoneVerified: true,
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
          label="Loading Mobile Verification..."
          sublabel="Checking your mobile verification status"
        />
      }
    >
      <VerifyMobileClient
        initialMobile={user.mobile}
        initialVerified={user.phoneVerified}
        memberName={user.name}
        memberUserId={user.userId}
      />
    </Suspense>
  );
}
