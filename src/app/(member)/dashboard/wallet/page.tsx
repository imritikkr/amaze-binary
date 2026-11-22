"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  CheckCircle2,
  Clock3,
  Coins,
  CreditCard,
  Eye,
  EyeOff,
  History,
  Landmark,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { getWalletOverview, requestWalletWithdrawal } from "@/actions/wallet";
import { AmazeLoader } from "@/components/ui/AmazeLoader";
import { cn } from "@/lib/utils";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type Transaction = {
  id: string;
  type: string;
  status: string;
  amountPaise: number;
  balanceType: string;
  description: string;
  reference: string | null;
  createdAt: string;
};

type Withdrawal = {
  id: string;
  amountPaise: number;
  status: string;
  createdAt: string;
};

type WalletData = {
  shoppingBalancePaise: number;
  earningsBalancePaise: number;
  totalBalancePaise: number;

  bankDetails: {
    exists: boolean;
    isVerified: boolean;
    accountHolderName: string;
    bankName: string;
    maskedAccountNumber: string;
    ifscCode: string;
  };

  transactions: Transaction[];
  withdrawals: Withdrawal[];
};

type FilterType = "ALL" | "CREDIT" | "DEBIT" | "COMMISSIONS";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const CREDIT_TYPES = new Set([
  "TOP_UP",
  "REFUND",
  "SPONSOR_INCOME",
  "REFERRAL_COMMISSION",
  "BINARY_COMMISSION",
  "REWARD",
  "BONUS",
]);

const COMMISSION_TYPES = new Set([
  "SPONSOR_INCOME",
  "REFERRAL_COMMISSION",
  "BINARY_COMMISSION",
  "REWARD",
  "BONUS",
]);

function formatMoney(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(paise / 100);
}

function formatDateTime(date: string) {
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function isCredit(type: string) {
  return CREDIT_TYPES.has(type);
}

function getTransactionMeta(type: string) {
  switch (type) {
    case "TOP_UP":
      return { icon: Plus, label: "Wallet Top-up" };
    case "PURCHASE":
      return { icon: ShoppingBag, label: "Store Purchase" };
    case "REFUND":
      return { icon: ArrowDownLeft, label: "Order Refund" };
    case "SPONSOR_INCOME":
    case "REFERRAL_COMMISSION":
      return { icon: Users, label: "Sponsor Income" };
    case "BINARY_COMMISSION":
      return { icon: Coins, label: "Binary Matching" };
    case "REWARD":
    case "BONUS":
      return { icon: Sparkles, label: "Reward Bonus" };
    case "WITHDRAWAL":
      return { icon: ArrowUpRight, label: "Bank Withdrawal" };
    default:
      return { icon: Wallet, label: type.replace(/_/g, " ") };
  }
}

function getStatusStyle(status: string) {
  switch (status) {
    case "SUCCESS":
    case "PAID":
    case "APPROVED":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "PENDING":
    case "PROCESSING":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "FAILED":
    case "REJECTED":
    case "REVERSED":
      return "border-rose-200 bg-rose-50 text-rose-700";
    default:
      return "border-gray-200 bg-gray-100 text-gray-600";
  }
}

// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function WalletPage() {
  const prefersReducedMotion = useReducedMotion();

  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [showBalance, setShowBalance] = useState(true);
  const [filter, setFilter] = useState<FilterType>("ALL");

  const [addMoneyOpen, setAddMoneyOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const [amount, setAmount] = useState("1000");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);

  // ------------------------------------------------
  // LOAD WALLET
  // ------------------------------------------------

  const loadWallet = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      else setRefreshing(true);

      const result = await getWalletOverview();

      if (!result.success || !result.data) {
        toast.error(result.message || "Unable to load wallet.");
        return;
      }

      setWallet(result.data as WalletData);
    } catch (error) {
      console.error("Wallet loading error:", error);
      toast.error("Unable to load wallet.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadWallet();
  }, [loadWallet]);

  // ------------------------------------------------
  // DERIVED METRICS & FILTERED TRANSACTIONS
  // ------------------------------------------------

  const summaryStats = useMemo(() => {
    const txs = wallet?.transactions ?? [];
    let totalEarnedPaise = 0;
    let pendingWithdrawalsPaise = 0;

    for (const tx of txs) {
      if (
        COMMISSION_TYPES.has(tx.type) &&
        (tx.status === "SUCCESS" || tx.status === "PAID")
      ) {
        totalEarnedPaise += tx.amountPaise;
      }
    }

    for (const w of wallet?.withdrawals ?? []) {
      if (w.status === "PENDING" || w.status === "PROCESSING") {
        pendingWithdrawalsPaise += w.amountPaise;
      }
    }

    return { totalEarnedPaise, pendingWithdrawalsPaise };
  }, [wallet]);

  const filteredTransactions = useMemo(() => {
    const transactions = wallet?.transactions ?? [];

    if (filter === "CREDIT") {
      return transactions.filter((item) => isCredit(item.type));
    }
    if (filter === "DEBIT") {
      return transactions.filter((item) => !isCredit(item.type));
    }
    if (filter === "COMMISSIONS") {
      return transactions.filter((item) => COMMISSION_TYPES.has(item.type));
    }

    return transactions;
  }, [wallet, filter]);

  // ------------------------------------------------
  // ADD MONEY
  // ------------------------------------------------

  const handleAddMoney = () => {
    const parsedAmount = Number(amount);

    if (!Number.isFinite(parsedAmount) || parsedAmount < 100) {
      toast.error("Minimum top-up amount is ₹100.");
      return;
    }

    if (parsedAmount > 50000) {
      toast.error("Maximum top-up amount is ₹50,000.");
      return;
    }

    toast.info("Online payments are being configured. Please try again later.");
  };

  // ------------------------------------------------
  // WITHDRAW
  // ------------------------------------------------

  const handleWithdraw = async () => {
    const parsedAmount = Number(withdrawAmount);
    if (!wallet?.bankDetails.exists) {
      toast.error("Please add your bank account details first.");
      return;
    }

    if (!wallet?.bankDetails.isVerified) {
      toast.error("Please verify your bank account before withdrawal.");
      return;
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount < 100) {
      toast.error("Minimum withdrawal amount is ₹100.");
      return;
    }

    if (parsedAmount * 100 > (wallet?.earningsBalancePaise ?? 0)) {
      toast.error("Insufficient withdrawable earnings balance.");
      return;
    }

    try {
      setWithdrawing(true);

      const result = await requestWalletWithdrawal({
        amount: parsedAmount,
      });

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      setWithdrawOpen(false);
      setWithdrawAmount("");
      await loadWallet(false);
    } catch (error) {
      console.error("Withdrawal error:", error);
      toast.error("Unable to submit withdrawal request.");
    } finally {
      setWithdrawing(false);
    }
  };

  // ------------------------------------------------
  // LOADING & ERROR STATES
  // ------------------------------------------------

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl py-8">
        <AmazeLoader
          variant="section"
          label="Loading your wallet..."
          sublabel="Syncing Shopping Balance, Earnings & Payout Ledger"
        />
      </div>
    );
  }

  if (!wallet) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-[#e5e2d5] bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f1f5ee] text-[#55784c]">
          <Wallet className="h-6 w-6" />
        </div>
        <p className="text-base font-bold text-[#1c3324]">Wallet unavailable</p>
        <p className="mt-1 text-xs text-[#6e7b6c]">
          We could not fetch your wallet balance right now.
        </p>
        <button
          type="button"
          onClick={() => void loadWallet()}
          className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-[#1c3324] px-5 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#2c4b36]"
        >
          Try Again
        </button>
      </div>
    );
  }

  const maxWithdrawableRupees = Math.floor(wallet.earningsBalancePaise / 100);

  // ------------------------------------------------
  // UI
  // ------------------------------------------------

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-24">
      {/* TOP PAGE HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8d6b2b]">
            Financial Ledger
          </span>
          <h1
            className="mt-0.5 text-2xl font-bold tracking-tight text-[#1c3324] sm:text-3xl"
            style={{ fontFamily: "Georgia, serif" }}
          >
            My Wallet &amp; Earnings
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void loadWallet(false)}
          disabled={refreshing}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#dce2d4] bg-white px-3.5 text-xs font-bold text-[#1c3324] shadow-2xs transition hover:border-[#55784c] hover:bg-[#f7f9f4] disabled:opacity-60"
        >
          <RefreshCw
            className={cn(
              "h-3.5 w-3.5 text-[#55784c]",
              refreshing && "animate-spin",
            )}
          />
          <span>{refreshing ? "Syncing..." : "Refresh"}</span>
        </button>
      </div>

      {/* HERO BALANCE CARD + QUICK ACTIONS GRID */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Balance Card (8 cols) */}
        <motion.section
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#162a1e] via-[#1c3324] to-[#0f3d26] p-6 text-white shadow-[0_18px_45px_rgba(22,42,30,0.16)] sm:p-7 lg:col-span-8"
        >
          <div className="pointer-events-none absolute -right-14 -top-16 h-52 w-52 rounded-full border-[28px] border-[#e8a020]/10" />
          <div className="pointer-events-none absolute -bottom-24 right-16 h-52 w-52 rounded-full border-[28px] border-white/5" />

          <div className="relative">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-[#f3ce7b]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Amaze Verified Wallet</span>
              </div>

              <button
                type="button"
                onClick={() => setShowBalance((value) => !value)}
                aria-label={showBalance ? "Hide balance" : "Show balance"}
                className="rounded-xl border border-white/10 bg-white/5 p-2 text-emerald-100 transition hover:bg-white/15"
              >
                {showBalance ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
              </button>
            </div>

            <p className="mt-5 text-xs font-medium uppercase tracking-wider text-emerald-100/75">
              Combined Available Balance
            </p>
            <h2 className="mt-1 font-mono text-3xl font-extrabold tracking-tight sm:text-4xl">
              {showBalance
                ? formatMoney(wallet.totalBalancePaise)
                : "₹ •••••••"}
            </h2>

            <div className="my-5 h-px bg-white/15" />

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white/5 p-3.5 backdrop-blur-xs">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-100/80">
                  <ShoppingBag className="h-3.5 w-3.5 text-[#f3ce7b]" />
                  <span>Shopping Balance</span>
                </div>
                <p className="mt-1.5 font-mono text-lg font-extrabold sm:text-xl">
                  {showBalance
                    ? formatMoney(wallet.shoppingBalancePaise)
                    : "₹ •••••"}
                </p>
                <p className="mt-0.5 text-[10px] text-emerald-100/60">
                  Usable on store checkout
                </p>
              </div>

              <div className="rounded-2xl border border-[#e8a020]/25 bg-[#e8a020]/10 p-3.5 backdrop-blur-xs">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#f3ce7b]">
                  <Banknote className="h-3.5 w-3.5" />
                  <span>Withdrawable Earnings</span>
                </div>
                <p className="mt-1.5 font-mono text-lg font-extrabold text-white sm:text-xl">
                  {showBalance
                    ? formatMoney(wallet.earningsBalancePaise)
                    : "₹ •••••"}
                </p>
                <p className="mt-0.5 text-[10px] text-[#f3ce7b]/80">
                  Sponsor &amp; Binary payouts
                </p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Action & Bank Status Column (4 cols) */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-4">
          {/* Quick Action Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAddMoneyOpen(true)}
              className="group flex flex-col items-center justify-center gap-2.5 rounded-3xl border border-[#e5e2d5] bg-white p-4 text-center shadow-2xs transition hover:-translate-y-0.5 hover:border-[#55784c] hover:shadow-md active:scale-95"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf3e7] text-[#1c6a39] transition group-hover:scale-105">
                <Plus className="h-6 w-6" />
              </span>
              <div>
                <span className="block text-xs font-extrabold text-[#1c3324]">
                  Add Money
                </span>
                <span className="text-[10px] text-[#6e7b6c]">
                  Shopping top-up
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setWithdrawOpen(true)}
              className="group flex flex-col items-center justify-center gap-2.5 rounded-3xl border border-[#e5e2d5] bg-white p-4 text-center shadow-2xs transition hover:-translate-y-0.5 hover:border-[#e8a020] hover:shadow-md active:scale-95"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fdf1da] text-[#9b6715] transition group-hover:scale-105">
                <ArrowUpRight className="h-6 w-6" />
              </span>
              <div>
                <span className="block text-xs font-extrabold text-[#1c3324]">
                  Withdraw
                </span>
                <span className="text-[10px] text-[#6e7b6c]">
                  Bank transfer
                </span>
              </div>
            </button>
          </div>

          {/* Payout Bank Account Status Card */}
          <div className="flex flex-1 flex-col justify-between rounded-3xl border border-[#e5e2d5] bg-white p-4 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f3f6ef] text-[#1c3324]">
                  <Landmark className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-[#1c3324]">
                    Payout Bank Account
                  </p>
                  <p className="text-[11px] text-[#6e7b6c]">
                    {wallet.bankDetails.exists
                      ? `${wallet.bankDetails.bankName} • ${wallet.bankDetails.maskedAccountNumber}`
                      : "No bank account linked"}
                  </p>
                </div>
              </div>

              {wallet.bankDetails.exists && (
                <span
                  className={cn(
                    "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-extrabold",
                    wallet.bankDetails.isVerified
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-amber-200 bg-amber-50 text-amber-700",
                  )}
                >
                  {wallet.bankDetails.isVerified ? "Verified" : "Pending"}
                </span>
              )}
            </div>

            <Link
              href="/dashboard/profile/bank"
              className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-xl border border-[#dce2d4] bg-[#f8f9f5] text-xs font-bold text-[#1c3324] transition hover:border-[#55784c] hover:bg-[#eef3ea]"
            >
              {wallet.bankDetails.exists
                ? "Manage Bank Details"
                : "Link Bank Account"}
            </Link>
          </div>
        </div>
      </div>

      {/* QUICK STATS STRIP */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#e5e2d5] bg-white p-4">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7e8a7c]">
            Recent Commission Credits
          </p>
          <p className="mt-1 font-mono text-lg font-extrabold text-emerald-700">
            {showBalance
              ? formatMoney(summaryStats.totalEarnedPaise)
              : "₹ •••••"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e5e2d5] bg-white p-4">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7e8a7c]">
            Pending Withdrawals
          </p>
          <p className="mt-1 font-mono text-lg font-extrabold text-amber-700">
            {showBalance
              ? formatMoney(summaryStats.pendingWithdrawalsPaise)
              : "₹ •••••"}
          </p>
        </div>

        <div className="col-span-2 rounded-2xl border border-[#e5e2d5] bg-white p-4 sm:col-span-1">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7e8a7c]">
            Total Ledger Entries
          </p>
          <p className="mt-1 font-mono text-lg font-extrabold text-[#1c3324]">
            {wallet.transactions.length}
          </p>
        </div>
      </div>

      {/* TRANSACTIONS LEDGER */}
      <section
        id="transactions"
        className="overflow-hidden rounded-3xl border border-[#e5e2d5] bg-white shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efede3] p-5">
          <div>
            <h2 className="text-base font-bold text-[#1c3324]">
              Transaction History
            </h2>
            <p className="mt-0.5 text-xs text-[#6e7b6c]">
              Verified credits, commission payouts, and order debits
            </p>
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f1f5ee] text-[#55784c]">
            <History className="h-4 w-4" />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex gap-2 overflow-x-auto border-b border-[#efede3] bg-[#faf9f4] px-5 py-3 no-scrollbar">
          {(
            [
              { key: "ALL", label: "All Activity" },
              { key: "COMMISSIONS", label: "Sponsor & Binary" },
              { key: "CREDIT", label: "Credits (+)" },
              { key: "DEBIT", label: "Debits (−)" },
            ] as { key: FilterType; label: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={cn(
                "shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition",
                filter === tab.key
                  ? "bg-[#1c3324] text-white shadow-2xs"
                  : "border border-[#e2dfd2] bg-white text-[#5e6c5c] hover:border-[#55784c] hover:text-[#1c3324]",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Transaction Rows */}
        <div className="divide-y divide-[#f2f0e6]">
          {filteredTransactions.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f3f6ef] text-[#8b9888]">
                <Wallet className="h-6 w-6" />
              </div>
              <p className="text-sm font-bold text-[#1c3324]">
                No transactions found
              </p>
              <p className="mt-1 text-xs text-[#6e7b6c]">
                No wallet entries match the selected filter yet.
              </p>
            </div>
          ) : (
            filteredTransactions.map((transaction) => {
              const credit = isCredit(transaction.type);
              const meta = getTransactionMeta(transaction.type);
              const Icon = meta.icon;

              return (
                <div
                  key={transaction.id}
                  className="flex items-center gap-3.5 px-5 py-4 transition hover:bg-[#faf9f5]"
                >
                  <div
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border",
                      credit
                        ? "border-emerald-100 bg-emerald-50 text-emerald-700"
                        : "border-orange-100 bg-orange-50 text-orange-700",
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-[#1c3324]">
                        {transaction.description || meta.label}
                      </p>
                      <span className="rounded-md bg-[#f1f4ec] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#55784c]">
                        {meta.label}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-medium text-[#7c887a]">
                        {formatDateTime(transaction.createdAt)}
                      </span>

                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase",
                          getStatusStyle(transaction.status),
                        )}
                      >
                        {transaction.status}
                      </span>

                      {transaction.balanceType && (
                        <span className="text-[10px] font-semibold uppercase text-[#94a092]">
                          • {transaction.balanceType}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p
                      className={cn(
                        "font-mono text-sm font-extrabold sm:text-base",
                        credit ? "text-emerald-700" : "text-rose-600",
                      )}
                    >
                      {credit ? "+" : "−"}
                      {formatMoney(transaction.amountPaise)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* WITHDRAWAL REQUESTS */}
      {wallet.withdrawals.length > 0 && (
        <section className="rounded-3xl border border-[#e5e2d5] bg-white p-5 shadow-2xs">
          <h2 className="text-base font-bold text-[#1c3324]">
            Withdrawal Requests
          </h2>
          <p className="mt-0.5 text-xs text-[#6e7b6c]">
            Track payout requests transferred to your linked bank account
          </p>

          <div className="mt-4 divide-y divide-[#f2f0e6]">
            {wallet.withdrawals.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="font-mono text-sm font-extrabold text-[#1c3324]">
                    {formatMoney(item.amountPaise)}
                  </p>
                  <p className="mt-0.5 text-xs text-[#7c887a]">
                    {formatDateTime(item.createdAt)}
                  </p>
                </div>

                <span
                  className={cn(
                    "rounded-full border px-3 py-1 text-[10px] font-extrabold uppercase",
                    getStatusStyle(item.status),
                  )}
                >
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ADD MONEY MODAL */}
      <AnimatePresence>
        {addMoneyOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#162a1e]/50 p-0 backdrop-blur-xs sm:items-center sm:p-4">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.22 }}
              className="w-full max-w-md rounded-t-3xl border border-[#e5e2d5] bg-white p-6 shadow-2xl sm:rounded-3xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#1c3324]">
                    Add Money
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6e7b6c]">
                    Top up your Shopping Balance
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setAddMoneyOpen(false)}
                  className="rounded-full bg-[#f3f5ef] p-2 text-[#1c3324] transition hover:bg-[#e5eadf]"
                  aria-label="Close add money modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#556354]">
                Enter Amount (INR)
              </label>

              <div className="flex items-center rounded-2xl border-2 border-[#dce2d4] bg-[#fafbf8] px-4 py-3 focus-within:border-[#1c3324]">
                <span className="font-mono text-xl font-bold text-[#7c887a]">
                  ₹
                </span>

                <input
                  type="number"
                  min="100"
                  max="50000"
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-transparent pl-2 font-mono text-2xl font-extrabold text-[#1c3324] outline-none"
                />
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2">
                {["500", "1000", "2000", "5000"].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setAmount(value)}
                    className={cn(
                      "rounded-xl border py-2 font-mono text-xs font-bold transition",
                      amount === value
                        ? "border-[#1c3324] bg-[#1c3324] text-white"
                        : "border-[#e2dfd2] bg-white text-[#5c6a5b] hover:border-[#55784c]",
                    )}
                  >
                    ₹{Number(value).toLocaleString("en-IN")}
                  </button>
                ))}
              </div>

              <div className="mt-5 rounded-2xl border border-[#e6eadf] bg-[#f5f8f1] p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1c3324]">
                  <CreditCard className="h-4 w-4 text-[#55784c]" />
                  <span>Supported Payment Methods</span>
                </div>

                <p className="mt-1 text-[11px] text-[#6e7b6c]">
                  UPI, Debit/Credit Card, and Net Banking
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddMoney}
                className="mt-5 flex h-12 w-full items-center justify-center rounded-xl bg-[#1c3324] px-5 text-xs font-extrabold uppercase tracking-wider text-white shadow-md transition hover:bg-[#2c4b36]"
              >
                Continue to Payment
              </button>

              <p className="mt-3 text-center text-[11px] text-[#8a9688]">
                Payment gateway integration is required before live top-ups.
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* WITHDRAW MODAL */}
      <AnimatePresence>
        {withdrawOpen && wallet && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#162a1e]/50 p-0 backdrop-blur-xs sm:items-center sm:p-4">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.22 }}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#e5e2d5] bg-white p-6 shadow-2xl sm:rounded-3xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#1c3324]">
                    Withdraw Earnings
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6e7b6c]">
                    Transfer earnings to your verified bank account
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setWithdrawOpen(false)}
                  className="rounded-full bg-[#f3f5ef] p-2 text-[#1c3324] transition hover:bg-[#e5eadf]"
                  aria-label="Close withdrawal modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* AVAILABLE BALANCE */}
              <div className="mb-4 rounded-2xl border border-[#e6eadf] bg-[#f5f8f1] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6e7b6c]">
                  Available Withdrawable Balance
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-[#1c3324]">
                  {formatMoney(wallet.earningsBalancePaise)}
                </p>
              </div>

              {/* BANK DETAILS NOT ADDED */}
              {!wallet.bankDetails.exists ? (
                <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4">
                  <div className="flex items-center gap-2 text-orange-800">
                    <Landmark className="h-5 w-5" />
                    <p className="text-sm font-bold">Bank Account Required</p>
                  </div>

                  <p className="mt-2 text-xs leading-5 text-orange-700">
                    Please add your bank account details to your profile before
                    requesting a withdrawal.
                  </p>

                  <Link
                    href="/dashboard/profile/bank"
                    className="mt-4 flex h-11 items-center justify-center rounded-xl bg-[#1c3324] px-4 text-xs font-extrabold uppercase tracking-wider text-white"
                  >
                    Add Bank Details
                  </Link>
                </div>
              ) : !wallet.bankDetails.isVerified ? (
                /* BANK DETAILS NOT VERIFIED */
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <div className="flex items-center gap-2 text-amber-800">
                    <Clock3 className="h-5 w-5" />
                    <p className="text-sm font-bold">
                      Bank Verification Pending
                    </p>
                  </div>

                  <p className="mt-2 text-xs leading-5 text-amber-700">
                    Your bank account details are saved and awaiting admin
                    verification. Withdrawals unlock once verified.
                  </p>

                  <div className="mt-3 rounded-xl bg-white p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Registered Account
                    </p>
                    <p className="mt-1 text-sm font-bold text-gray-800">
                      {wallet.bankDetails.accountHolderName}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-600">
                      {wallet.bankDetails.bankName} •{" "}
                      {wallet.bankDetails.maskedAccountNumber}
                    </p>
                  </div>

                  <Link
                    href="/dashboard/profile/bank"
                    className="mt-4 flex h-11 items-center justify-center rounded-xl border border-amber-300 bg-white px-4 text-xs font-extrabold uppercase tracking-wider text-amber-800"
                  >
                    View Bank Details
                  </Link>
                </div>
              ) : (
                /* VERIFIED BANK ACCOUNT */
                <>
                  <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <div className="flex items-center gap-2 text-emerald-800">
                      <CheckCircle2 className="h-4 w-4" />
                      <p className="text-xs font-extrabold uppercase tracking-wider">
                        Verified Payout Account
                      </p>
                    </div>

                    <p className="mt-2 text-sm font-bold text-[#1c3324]">
                      {wallet.bankDetails.accountHolderName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#4e5e4d]">
                      {wallet.bankDetails.bankName} • A/C:{" "}
                      {wallet.bankDetails.maskedAccountNumber}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-[#4e5e4d]">
                      IFSC: {wallet.bankDetails.ifscCode}
                    </p>
                  </div>

                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-[#556354]">
                      Withdrawal Amount (₹)
                    </label>
                    {maxWithdrawableRupees >= 100 && (
                      <button
                        type="button"
                        onClick={() =>
                          setWithdrawAmount(String(maxWithdrawableRupees))
                        }
                        className="text-[11px] font-extrabold text-[#55784c] hover:underline"
                      >
                        Withdraw Max (₹{maxWithdrawableRupees})
                      </button>
                    )}
                  </div>

                  <div className="flex items-center rounded-2xl border-2 border-[#dce2d4] bg-[#fafbf8] px-4 py-3 focus-within:border-[#1c3324]">
                    <span className="font-mono text-lg font-bold text-[#7c887a]">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="100"
                      max={wallet.earningsBalancePaise / 100}
                      step="1"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      placeholder="Min ₹100"
                      className="w-full bg-transparent pl-2 font-mono text-xl font-extrabold text-[#1c3324] outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleWithdraw}
                    disabled={withdrawing || maxWithdrawableRupees < 100}
                    className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1c3324] px-5 text-xs font-extrabold uppercase tracking-wider text-white shadow-md transition hover:bg-[#2c4b36] disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {withdrawing && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    {withdrawing
                      ? "Submitting Request..."
                      : "Submit Withdrawal Request"}
                  </button>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
