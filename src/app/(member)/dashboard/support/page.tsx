// src/app/dashboard/support/page.tsx
import React, { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getUserSupportTickets } from "@/actions/support";
import { SupportClient } from "@/components/dashboard/SupportClient";
import { AmazeLoader } from "@/components/ui/AmazeLoader";

export const metadata = {
  title: "Support & Helpdesk | Amaze Ayurveda",
  description: "Raise support tickets and track helpdesk responses.",
};

export default async function SupportPage() {
  await connection();

  const session = await getSession();
  const user = session?.user;

  if (!user || user.accountStatus !== "ACTIVE") {
    redirect("/login");
  }

  const { tickets } = await getUserSupportTickets();

  return (
    <Suspense
      fallback={
        <AmazeLoader
          variant="section"
          label="Loading Helpdesk..."
          sublabel="Fetching your support tickets and conversations"
        />
      }
    >
      <SupportClient
        initialTickets={tickets}
        memberUserId={user.userId}
        memberName={user.name}
      />
    </Suspense>
  );
}
