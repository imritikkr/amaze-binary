// src/actions/support.actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/session";
import {
  SupportCategory,
  SupportPriority,
  SupportTicketStatus,
} from "@/generated/prisma";

const createTicketSchema = z.object({
  category: z.nativeEnum(SupportCategory),
  priority: z.nativeEnum(SupportPriority).default(SupportPriority.MEDIUM),
  subject: z
    .string()
    .trim()
    .min(5, "Subject must be at least 5 characters")
    .max(120, "Subject must be 120 characters or less"),
  referenceCode: z
    .string()
    .trim()
    .max(60, "Reference ID too long")
    .optional()
    .nullable(),
  message: z
    .string()
    .trim()
    .min(10, "Please describe your issue in at least 10 characters")
    .max(2000, "Message must be 2000 characters or less"),
});

const replyTicketSchema = z.object({
  ticketId: z.string().min(1),
  message: z
    .string()
    .trim()
    .min(2, "Reply cannot be empty")
    .max(2000, "Reply must be 2000 characters or less"),
});

export type UserTicketItem = {
  id: string;
  ticketNumber: string;
  category: SupportCategory;
  priority: SupportPriority;
  status: SupportTicketStatus;
  subject: string;
  referenceCode: string | null;
  lastReplyAt: string;
  createdAt: string;
  messages: Array<{
    id: string;
    senderName: string;
    isAdmin: boolean;
    message: string;
    createdAt: string;
  }>;
};

function generateTicketNumber(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `TKT-${yy}${mm}${dd}-${rand}`;
}

export async function getUserSupportTickets(): Promise<{
  success: boolean;
  tickets: UserTicketItem[];
}> {
  const session = await getSession();
  const user = session?.user;
  if (!user) {
    return { success: false, tickets: [] };
  }

  const rows = await prisma.supportTicket.findMany({
    where: { userId: user.id },
    orderBy: { lastReplyAt: "desc" },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const tickets: UserTicketItem[] = rows.map((row) => ({
    id: row.id,
    ticketNumber: row.ticketNumber,
    category: row.category,
    priority: row.priority,
    status: row.status,
    subject: row.subject,
    referenceCode: row.referenceCode ?? null,
    lastReplyAt: row.lastReplyAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    messages: row.messages.map((m) => ({
      id: m.id,
      senderName: m.senderName,
      isAdmin: m.isAdmin,
      message: m.message,
      createdAt: m.createdAt.toISOString(),
    })),
  }));

  return { success: true, tickets };
}

export async function createSupportTicketAction(input: {
  category: SupportCategory;
  priority: SupportPriority;
  subject: string;
  referenceCode?: string | null;
  message: string;
}) {
  const session = await getSession();
  const user = session?.user;
  if (!user) {
    return { success: false, message: "Please log in to raise a ticket." };
  }

  const parsed = createTicketSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid ticket input.",
    };
  }

  try {
    const ticketNumber = generateTicketNumber();
    const { category, priority, subject, referenceCode, message } = parsed.data;

    await prisma.supportTicket.create({
      data: {
        ticketNumber,
        userId: user.id,
        category,
        priority,
        status: SupportTicketStatus.OPEN,
        subject,
        referenceCode: referenceCode || null,
        lastReplyAt: new Date(),
        messages: {
          create: {
            senderId: user.id,
            senderName: user.name || user.userId,
            isAdmin: false,
            message,
          },
        },
      },
    });

    revalidatePath("/dashboard/support");
    revalidatePath("/admin/support");

    return {
      success: true,
      message: `Ticket ${ticketNumber} raised successfully.`,
    };
  } catch (error) {
    console.error("createSupportTicketAction error:", error);
    return {
      success: false,
      message: "Unable to create support ticket. Please try again.",
    };
  }
}

export async function replyToSupportTicketAction(input: {
  ticketId: string;
  message: string;
}) {
  const session = await getSession();
  const user = session?.user;
  if (!user) {
    return { success: false, message: "Unauthorized." };
  }

  const parsed = replyTicketSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid reply.",
    };
  }

  try {
    const ticket = await prisma.supportTicket.findFirst({
      where: {
        id: parsed.data.ticketId,
        userId: user.id,
      },
      select: { id: true, status: true },
    });

    if (!ticket) {
      return { success: false, message: "Support ticket not found." };
    }

    if (ticket.status === SupportTicketStatus.CLOSED) {
      return {
        success: false,
        message: "This ticket is closed. Please raise a new ticket.",
      };
    }

    await prisma.$transaction(
      async (tx) => {
        await tx.supportTicketMessage.create({
          data: {
            ticketId: ticket.id,
            senderId: user.id,
            senderName: user.name || user.userId,
            isAdmin: false,
            message: parsed.data.message,
          },
        });

        await tx.supportTicket.update({
          where: { id: ticket.id },
          data: {
            status: SupportTicketStatus.OPEN,
            lastReplyAt: new Date(),
          },
        });
      },
      { maxWait: 10000, timeout: 20000 },
    );

    revalidatePath("/dashboard/support");
    revalidatePath("/admin/support");

    return { success: true, message: "Reply sent to support team." };
  } catch (error) {
    console.error("replyToSupportTicketAction error:", error);
    return { success: false, message: "Failed to send reply." };
  }
}

export async function closeSupportTicketAction(ticketId: string) {
  const session = await getSession();
  const user = session?.user;
  if (!user) {
    return { success: false, message: "Unauthorized." };
  }

  try {
    const ticket = await prisma.supportTicket.findFirst({
      where: { id: ticketId, userId: user.id },
      select: { id: true },
    });

    if (!ticket) {
      return { success: false, message: "Ticket not found." };
    }

    await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: {
        status: SupportTicketStatus.CLOSED,
        resolvedAt: new Date(),
      },
    });

    revalidatePath("/dashboard/support");
    revalidatePath("/admin/support");

    return { success: true, message: "Ticket marked as closed." };
  } catch (error) {
    console.error("closeSupportTicketAction error:", error);
    return { success: false, message: "Could not close ticket." };
  }
}
