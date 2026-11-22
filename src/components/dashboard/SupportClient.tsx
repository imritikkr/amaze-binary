// src/components/dashboard/SupportClient.tsx
"use client";

import React, { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock3,
  Headphones,
  HelpCircle,
  LifeBuoy,
  Loader2,
  Lock,
  MessageSquarePlus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
} from "lucide-react";

import {
  closeSupportTicketAction,
  createSupportTicketAction,
  replyToSupportTicketAction,
  type UserTicketItem,
} from "@/actions/support";
import {
  SupportCategory,
  SupportPriority,
  SupportTicketStatus,
} from "@/generated/prisma";
import { cn } from "@/lib/utils";

const CATEGORY_OPTIONS: Array<{
  value: SupportCategory;
  label: string;
  hint: string;
}> = [
  {
    value: SupportCategory.ORDER_DELIVERY,
    label: "Order & Delivery",
    hint: "Tracking, BOGO items, store pickup",
  },
  {
    value: SupportCategory.WALLET_PAYOUT,
    label: "Wallet & Payouts",
    hint: "Withdrawals, balance & transactions",
  },
  {
    value: SupportCategory.BINARY_COINS,
    label: "Binary Tree & AMZ Coins",
    hint: "ID activation, pair matching & BV",
  },
  {
    value: SupportCategory.KYC_BANK,
    label: "KYC & Bank Verification",
    hint: "PAN, Aadhaar, bank account approval",
  },
  {
    value: SupportCategory.ACCOUNT_LOGIN,
    label: "Account & Security",
    hint: "Password reset, profile & mobile/email",
  },
  {
    value: SupportCategory.OTHER,
    label: "General Inquiry",
    hint: "Product guidance or other questions",
  },
];

const QUICK_FAQS = [
  {
    q: "How long does ID activation take after payment?",
    a: "Orders with at least 1.0 AMZ Coin activate your ID immediately once payment is verified as PAID.",
  },
  {
    q: "When are withdrawal requests processed?",
    a: "Verified bank withdrawal requests (minimum ₹100) are processed within 24–48 business hours.",
  },
  {
    q: "Why is my Direct Sponsor Bonus pending?",
    a: "Sponsor Income (₹150 per active direct) unlocks once your own ID is Active and you have at least 1 Active direct on both Left and Right legs.",
  },
];

function getCategoryLabel(cat: SupportCategory) {
  return (
    CATEGORY_OPTIONS.find((item) => item.value === cat)?.label ||
    cat.replace(/_/g, " ")
  );
}

function getStatusBadge(status: SupportTicketStatus) {
  switch (status) {
    case SupportTicketStatus.OPEN:
      return {
        label: "Open",
        className: "border-amber-200 bg-amber-50 text-amber-800",
      };
    case SupportTicketStatus.IN_PROGRESS:
      return {
        label: "In Progress",
        className: "border-blue-200 bg-blue-50 text-blue-700",
      };
    case SupportTicketStatus.AWAITING_USER:
      return {
        label: "Reply Needed",
        className: "border-purple-200 bg-purple-50 text-purple-700",
      };
    case SupportTicketStatus.RESOLVED:
      return {
        label: "Resolved",
        className: "border-emerald-200 bg-emerald-50 text-emerald-700",
      };
    case SupportTicketStatus.CLOSED:
      return {
        label: "Closed",
        className: "border-gray-200 bg-gray-100 text-gray-600",
      };
  }
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function SupportClient({
  initialTickets,
  memberUserId,
  memberName,
}: {
  initialTickets: UserTicketItem[];
  memberUserId: string;
  memberName: string;
}) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const [tickets, setTickets] = useState<UserTicketItem[]>(initialTickets);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    initialTickets[0]?.id ?? null,
  );
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "CLOSED">(
    "ALL",
  );
  const [searchQuery, setSearchQuery] = useState("");

  // New Ticket Modal State
  const [newTicketOpen, setNewTicketOpen] = useState(false);
  const [category, setCategory] = useState<SupportCategory>(
    SupportCategory.ORDER_DELIVERY,
  );
  const [priority, setPriority] = useState<SupportPriority>(
    SupportPriority.MEDIUM,
  );
  const [subject, setSubject] = useState("");
  const [referenceCode, setReferenceCode] = useState("");
  const [message, setMessage] = useState("");

  // Reply State
  const [replyText, setReplyText] = useState("");
  const [isPending, startTransition] = useTransition();

  const stats = useMemo(() => {
    let active = 0;
    let resolved = 0;
    for (const t of tickets) {
      if (
        t.status === SupportTicketStatus.CLOSED ||
        t.status === SupportTicketStatus.RESOLVED
      ) {
        resolved++;
      } else {
        active++;
      }
    }
    return { total: tickets.length, active, resolved };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      if (
        statusFilter === "ACTIVE" &&
        (t.status === SupportTicketStatus.CLOSED ||
          t.status === SupportTicketStatus.RESOLVED)
      ) {
        return false;
      }
      if (
        statusFilter === "CLOSED" &&
        t.status !== SupportTicketStatus.CLOSED &&
        t.status !== SupportTicketStatus.RESOLVED
      ) {
        return false;
      }
      if (!q) return true;
      return (
        t.ticketNumber.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        (t.referenceCode && t.referenceCode.toLowerCase().includes(q))
      );
    });
  }, [tickets, statusFilter, searchQuery]);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) ?? null,
    [tickets, selectedTicketId],
  );

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createSupportTicketAction({
        category,
        priority,
        subject,
        referenceCode: referenceCode || null,
        message,
      });

      if (!res.success) {
        toast.error(res.message);
        return;
      }

      toast.success(res.message);
      setNewTicketOpen(false);
      setSubject("");
      setReferenceCode("");
      setMessage("");
      router.refresh();
    });
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;

    const currentId = selectedTicket.id;
    const textToSend = replyText.trim();

    startTransition(async () => {
      const res = await replyToSupportTicketAction({
        ticketId: currentId,
        message: textToSend,
      });

      if (!res.success) {
        toast.error(res.message);
        return;
      }

      setTickets((prev) =>
        prev.map((t) =>
          t.id === currentId
            ? {
                ...t,
                status: SupportTicketStatus.OPEN,
                lastReplyAt: new Date().toISOString(),
                messages: [
                  ...t.messages,
                  {
                    id: `temp-${Date.now()}`,
                    senderName: memberName || memberUserId,
                    isAdmin: false,
                    message: textToSend,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : t,
        ),
      );
      setReplyText("");
      toast.success(res.message);
      router.refresh();
    });
  };

  const handleCloseTicket = (ticketId: string) => {
    startTransition(async () => {
      const res = await closeSupportTicketAction(ticketId);
      if (!res.success) {
        toast.error(res.message);
        return;
      }

      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId ? { ...t, status: SupportTicketStatus.CLOSED } : t,
        ),
      );
      toast.success(res.message);
      router.refresh();
    });
  };

  // Keep local state synchronized when server props refresh
  React.useEffect(() => {
    setTickets(initialTickets);
    if (!selectedTicketId && initialTickets.length > 0) {
      setSelectedTicketId(initialTickets[0].id);
    }
  }, [initialTickets, selectedTicketId]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-24">
      {/* HERO SUPPORT BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#162a1e] via-[#1c3324] to-[#0f3d26] p-6 text-white shadow-[0_18px_45px_rgba(22,42,30,0.14)] sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full border-[24px] border-[#e8a020]/10" />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#f3ce7b]">
              <Headphones size={12} />
              <span>Associate Care &amp; Helpdesk</span>
            </div>
            <h1
              className="mt-2.5 text-2xl font-bold tracking-tight sm:text-3xl"
              style={{ fontFamily: "Georgia, serif" }}
            >
              How can we help you today?
            </h1>
            <p className="mt-1.5 max-w-xl text-xs leading-6 text-emerald-100/75 sm:text-sm">
              Raise a ticket for order tracking, wallet withdrawals, binary tree
              matching, or KYC verification. Member ID:{" "}
              <span className="font-mono font-bold text-[#f3ce7b]">
                {memberUserId}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => setNewTicketOpen(true)}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#e8a020] to-[#f2b84b] px-6 text-xs font-extrabold uppercase tracking-wider text-[#172b1e] shadow-lg transition hover:brightness-105 active:scale-95"
          >
            <MessageSquarePlus size={16} />
            <span>Raise New Ticket</span>
          </button>
        </div>

        {/* Metrics Strip */}
        <div className="relative mt-6 grid grid-cols-3 gap-3 border-t border-white/15 pt-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-100/65">
              Total Tickets
            </p>
            <p className="mt-0.5 font-mono text-xl font-extrabold sm:text-2xl">
              {stats.total}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#f3ce7b]/80">
              Active / Open
            </p>
            <p className="mt-0.5 font-mono text-xl font-extrabold text-[#f3ce7b] sm:text-2xl">
              {stats.active}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-100/65">
              Resolved
            </p>
            <p className="mt-0.5 font-mono text-xl font-extrabold text-emerald-300 sm:text-2xl">
              {stats.resolved}
            </p>
          </div>
        </div>
      </section>

      {/* MAIN TICKET WORKSPACE (12-COL SPLIT) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Ticket List & Filters (5 cols) */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          <div className="rounded-3xl border border-[#e5e2d5] bg-white p-4 shadow-2xs">
            {/* Search Box */}
            <div className="flex h-10 items-center gap-2 rounded-xl border border-[#dce2d4] bg-[#fafbf8] px-3">
              <Search size={14} className="text-[#7c887a]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ticket ID, subject, order #..."
                className="h-full min-w-0 flex-1 bg-transparent text-xs text-[#1c3324] outline-none"
              />
            </div>

            {/* Filter Pills */}
            <div className="mt-3 flex gap-1.5">
              {(
                [
                  { key: "ALL", label: "All" },
                  { key: "ACTIVE", label: "Active" },
                  { key: "CLOSED", label: "Resolved / Closed" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={cn(
                    "flex-1 rounded-xl py-2 text-[11px] font-bold transition",
                    statusFilter === tab.key
                      ? "bg-[#1c3324] text-white"
                      : "bg-[#f3f5ef] text-[#5e6c5c] hover:bg-[#e7ece1]",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ticket Cards List */}
          <div className="space-y-2.5">
            {filteredTickets.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#cfd6c7] bg-white px-5 py-12 text-center">
                <LifeBuoy className="mx-auto h-9 w-9 text-[#8fa18a]" />
                <p className="mt-3 text-sm font-bold text-[#1c3324]">
                  No support tickets found
                </p>
                <p className="mt-1 text-xs text-[#6e7b6c]">
                  Need assistance? Click &ldquo;Raise New Ticket&rdquo; above.
                </p>
              </div>
            ) : (
              filteredTickets.map((ticket) => {
                const badge = getStatusBadge(ticket.status);
                const selected = ticket.id === selectedTicket?.id;

                return (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => setSelectedTicketId(ticket.id)}
                    className={cn(
                      "w-full rounded-2xl border p-4 text-left transition",
                      selected
                        ? "border-[#1c3324] bg-[#f4f8f1] shadow-sm ring-1 ring-[#1c3324]/10"
                        : "border-[#e5e2d5] bg-white hover:border-[#b7c4b0]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-extrabold text-[#55784c]">
                        {ticket.ticketNumber}
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold",
                          badge.className,
                        )}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <p className="mt-1.5 line-clamp-1 text-sm font-bold text-[#1c3324]">
                      {ticket.subject}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#788476]">
                      <span>{getCategoryLabel(ticket.category)}</span>
                      <span>{formatDateTime(ticket.lastReplyAt)}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Active Conversation Thread (7 cols) */}
        <div className="lg:col-span-7">
          {selectedTicket ? (
            <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-[#e5e2d5] bg-white shadow-2xs">
              {/* Thread Header */}
              <div className="border-b border-[#efede3] bg-[#faf9f4] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-[#55784c]">
                        {selectedTicket.ticketNumber}
                      </span>
                      <span className="rounded-md bg-[#eef2e9] px-2 py-0.5 text-[10px] font-bold text-[#1c3324]">
                        {getCategoryLabel(selectedTicket.category)}
                      </span>
                      {selectedTicket.referenceCode && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#fff8e9] px-2 py-0.5 font-mono text-[10px] font-bold text-[#956414]">
                          <Tag size={10} />
                          Ref: {selectedTicket.referenceCode}
                        </span>
                      )}
                    </div>

                    <h2 className="mt-1.5 text-base font-bold text-[#1c3324] sm:text-lg">
                      {selectedTicket.subject}
                    </h2>
                  </div>

                  {selectedTicket.status !== SupportTicketStatus.CLOSED && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleCloseTicket(selectedTicket.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#dce2d4] bg-white px-3 text-xs font-bold text-[#526051] transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50"
                    >
                      <CheckCircle2 size={14} />
                      Mark Closed
                    </button>
                  )}
                </div>
              </div>

              {/* Messages Feed */}
              <div className="max-h-[420px] flex-1 space-y-4 overflow-y-auto p-5">
                {selectedTicket.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex flex-col rounded-2xl p-4",
                      msg.isAdmin
                        ? "border border-[#dce7d7] bg-[#f2f7ef]"
                        : "border border-[#ebe8dc] bg-[#faf9f5]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {msg.isAdmin ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#1c3324] px-2.5 py-0.5 text-[10px] font-extrabold text-[#f3ce7b]">
                            <ShieldCheck size={11} />
                            Amaze Support Team
                          </span>
                        ) : (
                          <span className="text-xs font-extrabold text-[#1c3324]">
                            {msg.senderName} (You)
                          </span>
                        )}
                      </div>

                      <span className="text-[10px] text-[#7c887a]">
                        {formatDateTime(msg.createdAt)}
                      </span>
                    </div>

                    <p className="mt-2.5 whitespace-pre-line text-xs leading-6 text-[#273a2c] sm:text-sm">
                      {msg.message}
                    </p>
                  </div>
                ))}
              </div>

              {/* Reply Form or Closed Notice */}
              {selectedTicket.status === SupportTicketStatus.CLOSED ? (
                <div className="flex items-center justify-center gap-2 border-t border-[#efede3] bg-[#f6f6f2] p-4 text-xs font-semibold text-[#6e7b6c]">
                  <Lock size={14} />
                  <span>
                    This ticket is closed. Raise a new ticket if you need
                    further help.
                  </span>
                </div>
              ) : (
                <form
                  onSubmit={handleSendReply}
                  className="border-t border-[#efede3] bg-[#faf9f4] p-4"
                >
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <textarea
                      rows={2}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a follow-up message to our support team..."
                      className="min-h-[44px] flex-1 resize-none rounded-xl border border-[#dce2d4] bg-white px-3.5 py-2.5 text-xs text-[#1c3324] outline-none focus:border-[#1c3324]"
                    />
                    <button
                      type="submit"
                      disabled={isPending || !replyText.trim()}
                      className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1c3324] px-5 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#2c4b36] disabled:opacity-50 sm:self-end"
                    >
                      {isPending ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Send size={14} />
                      )}
                      <span>Send Reply</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            /* Empty / Quick FAQ State when no ticket is selected */
            <div className="rounded-3xl border border-[#e5e2d5] bg-white p-6 shadow-2xs sm:p-8">
              <div className="flex items-center gap-2.5 text-[#1c3324]">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#eef3ea] text-[#55784c]">
                  <HelpCircle size={20} />
                </div>
                <div>
                  <h2 className="text-base font-bold">
                    Quick Self-Service Answers
                  </h2>
                  <p className="text-xs text-[#6e7b6c]">
                    Common questions answered instantly
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {QUICK_FAQS.map((faq) => (
                  <div
                    key={faq.q}
                    className="rounded-2xl border border-[#efede3] bg-[#faf9f5] p-4"
                  >
                    <p className="text-xs font-extrabold text-[#1c3324] sm:text-sm">
                      {faq.q}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[#5e6c5c]">
                      {faq.a}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* NEW TICKET MODAL */}
      <AnimatePresence>
        {newTicketOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#162a1e]/55 p-0 backdrop-blur-xs sm:items-center sm:p-4">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.22 }}
              className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#e5e2d5] bg-white p-6 shadow-2xl sm:rounded-3xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#eef3ea] text-[#1c3324]">
                    <Sparkles size={18} className="text-[#b78a37]" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#1c3324]">
                      Raise Support Ticket
                    </h2>
                    <p className="text-xs text-[#6e7b6c]">
                      Our team typically responds within 4–12 hours
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setNewTicketOpen(false)}
                  className="rounded-full bg-[#f3f5ef] p-2 text-[#1c3324] hover:bg-[#e5eadf]"
                  aria-label="Close modal"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleCreateTicket} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-[#556354]">
                      Issue Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as SupportCategory)
                      }
                      className="h-11 w-full rounded-xl border border-[#dce2d4] bg-[#fafbf8] px-3 text-xs font-bold text-[#1c3324] outline-none focus:border-[#1c3324]"
                    >
                      {CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-[#556354]">
                      Priority Level
                    </label>
                    <select
                      value={priority}
                      onChange={(e) =>
                        setPriority(e.target.value as SupportPriority)
                      }
                      className="h-11 w-full rounded-xl border border-[#dce2d4] bg-[#fafbf8] px-3 text-xs font-bold text-[#1c3324] outline-none focus:border-[#1c3324]"
                    >
                      <option value={SupportPriority.LOW}>Low</option>
                      <option value={SupportPriority.MEDIUM}>Medium</option>
                      <option value={SupportPriority.HIGH}>
                        High (Urgent Payout/Order)
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-[#556354]">
                    Subject
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g., Order #AMZ-1042 delivery status update"
                    className="h-11 w-full rounded-xl border border-[#dce2d4] bg-[#fafbf8] px-3.5 text-xs font-medium text-[#1c3324] outline-none focus:border-[#1c3324]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-[#556354]">
                    Order / Transaction ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={referenceCode}
                    onChange={(e) => setReferenceCode(e.target.value)}
                    placeholder="e.g., ORD-20261122-8491 or UTR number"
                    className="h-11 w-full rounded-xl border border-[#dce2d4] bg-[#fafbf8] px-3.5 font-mono text-xs text-[#1c3324] outline-none focus:border-[#1c3324]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-[#556354]">
                    Detailed Description
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Explain your issue clearly so we can resolve it on the first reply..."
                    className="w-full rounded-xl border border-[#dce2d4] bg-[#fafbf8] p-3.5 text-xs leading-5 text-[#1c3324] outline-none focus:border-[#1c3324]"
                  />
                </div>

                <div className="flex items-center gap-2 rounded-xl bg-[#f5f8f1] p-3 text-[11px] text-[#55784c]">
                  <Clock3 size={14} className="shrink-0" />
                  <span>
                    Include your Order Number or UTR reference for faster
                    verification.
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={isPending}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1c3324] text-xs font-extrabold uppercase tracking-wider text-white shadow-md transition hover:bg-[#2c4b36] disabled:opacity-50"
                >
                  {isPending ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={15} />
                  )}
                  <span>
                    {isPending
                      ? "Submitting Ticket..."
                      : "Submit Support Ticket"}
                  </span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
