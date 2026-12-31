"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useLifeOs } from "@/context/LifeOsContext";
import { useModuleCollection } from "@/hooks/useModuleCollection";
import type { FinanceEntry, GoalScope } from "@/types/lifeos";

const EXPENSE_CATEGORIES = [
  "Makan & Date",
  "Belanja & Kebutuhan",
  "Transportasi",
  "Tagihan & Langganan",
  "Tabungan Bersama",
  "Kesehatan & Skincare",
  "Hiburan & Liburan",
  "Lainnya",
];

const INCOME_CATEGORIES = [
  "Gaji / Penghasilan",
  "Bonus / Freelance",
  "Setoran Tabungan",
  "Investasi / Dividen",
  "Lainnya",
];

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function currentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function FinanceContent() {
  const { currentUser, scopeFilter } = useLifeOs();
  const { items: entries, addItem, deleteItem } =
    useModuleCollection<FinanceEntry>({
      table: "finance_entries",
      cacheKey: "lifeos_finance_entries_v1",
      orderBy: "entry_date",
      ascending: false,
    });

  const [monthFilter, setMonthFilter] = useState(currentMonthKey);
  const [type, setType] = useState<"income" | "expense">("expense");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [entryDate, setEntryDate] = useState(todayKey);
  const [scope, setScope] = useState<GoalScope>("couple");
  const [notes, setNotes] = useState("");

  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      if (monthFilter && !e.entry_date.startsWith(monthFilter)) return false;
      if (scopeFilter !== "all" && e.scope !== scopeFilter) return false;
      return true;
    });
  }, [entries, monthFilter, scopeFilter]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    const expenseByCat = new Map<string, number>();

    for (const e of filteredEntries) {
      const val = Number(e.amount) || 0;
      if (e.type === "income") {
        income += val;
      } else {
        expense += val;
        expenseByCat.set(e.category, (expenseByCat.get(e.category) ?? 0) + val);
      }
    }

    const topCategories = Array.from(expenseByCat.entries()).sort(
      (a, b) => b[1] - a[1]
    );

    return {
      income,
      expense,
      balance: income - expense,
      topCategories,
    };
  }, [filteredEntries]);

  const handleTypeSwitch = (nextType: "income" | "expense") => {
    setType(nextType);
    setCategory(
      nextType === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]
    );
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount.replace(/[^0-9]/g, ""));
    if (!title.trim() || numericAmount <= 0) return;

    const record: FinanceEntry = {
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `fin-${Date.now()}`,
      user_id: currentUser?.id ?? null,
      scope: scopeFilter === "all" ? scope : scopeFilter,
      entry_date: entryDate,
      type,
      category,
      title: title.trim(),
      amount: numericAmount,
      notes: notes.trim(),
      created_at: new Date().toISOString(),
    };

    await addItem(record);
    setTitle("");
    setAmount("");
    setNotes("");
  };

  const categoryList =
    type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="space-y-6">
      {/* Header & Month Filter */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1
            className="text-2xl font-bold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            Finance &amp; Tabungan
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>
            Catat pemasukan, pengeluaran, dan arus kas pribadi maupun tabungan
            bersama.
          </p>
        </div>

        <input
          type="month"
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="input-field px-3 py-2 text-xs font-bold"
        />
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="surface-card rounded-3xl p-4 sm:p-5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-500">
            <ArrowDownLeft className="h-4 w-4" />
            <span>Total Pemasukan</span>
          </div>
          <p className="mt-2 text-xl font-bold text-emerald-500 sm:text-2xl">
            {formatRupiah(summary.income)}
          </p>
        </div>

        <div className="surface-card rounded-3xl p-4 sm:p-5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-rose-500">
            <ArrowUpRight className="h-4 w-4" />
            <span>Total Pengeluaran</span>
          </div>
          <p className="mt-2 text-xl font-bold text-rose-500 sm:text-2xl">
            {formatRupiah(summary.expense)}
          </p>
        </div>

        <div className="surface-card rounded-3xl p-4 sm:p-5">
          <div
            className="flex items-center gap-1.5 text-xs font-bold"
            style={{ color: "var(--accent-color)" }}
          >
            <Wallet className="h-4 w-4" />
            <span>Saldo Bersih Bulan Ini</span>
          </div>
          <p
            className="mt-2 text-xl font-bold sm:text-2xl"
            style={{ color: "var(--text-primary)" }}
          >
            {formatRupiah(summary.balance)}
          </p>
        </div>
      </div>

      {/* Form + Breakdown & List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Add Transaction Form */}
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="surface-card space-y-4 rounded-3xl p-5 sm:p-6 lg:col-span-5"
        >
          <h2
            className="text-base font-bold"
            style={{ color: "var(--text-primary)" }}
          >
            Catat Transaksi
          </h2>

          {/* Income vs Expense Toggle */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleTypeSwitch("expense")}
              className="cursor-pointer rounded-xl py-2 text-xs font-bold transition"
              style={{
                backgroundColor:
                  type === "expense"
                    ? "rgba(225, 29, 72, 0.16)"
                    : "var(--bg-primary)",
                color:
                  type === "expense" ? "#e11d48" : "var(--text-secondary)",
                border: `1.5px solid ${type === "expense" ? "#e11d48" : "var(--border-subtle)"}`,
              }}
            >
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch("income")}
              className="cursor-pointer rounded-xl py-2 text-xs font-bold transition"
              style={{
                backgroundColor:
                  type === "income"
                    ? "rgba(22, 163, 74, 0.16)"
                    : "var(--bg-primary)",
                color:
                  type === "income" ? "#16a34a" : "var(--text-secondary)",
                border: `1.5px solid ${type === "income" ? "#16a34a" : "var(--border-subtle)"}`,
              }}
            >
              Pemasukan
            </button>
          </div>

          <div>
            <label
              className="mb-1 block text-xs font-bold"
              style={{ color: "var(--text-secondary)" }}
            >
              Keterangan *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Coffee date akhir pekan / Tabungan bulanan"
              className="input-field w-full px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Nominal (Rp) *
              </label>
              <input
                type="number"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="150000"
                className="input-field w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Tanggal
              </label>
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="input-field w-full px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field w-full px-3 py-2 text-xs font-semibold"
              >
                {categoryList.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Dompet
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: "me", label: "Aslam" },
                    { id: "partner", label: "Bela" },
                    { id: "couple", label: "Kita" },
                  ] as const
                ).map((s) => {
                  const active =
                    (scopeFilter === "all" ? scope : scopeFilter) === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setScope(s.id)}
                      className="cursor-pointer rounded-xl py-2 text-[11px] font-bold"
                      style={{
                        backgroundColor: active
                          ? "var(--accent-soft)"
                          : "var(--bg-primary)",
                        color: active
                          ? "var(--accent-color)"
                          : "var(--text-secondary)",
                        border: `1px solid ${active ? "var(--accent-border)" : "var(--border-subtle)"}`,
                      }}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label
              className="mb-1 block text-xs font-bold"
              style={{ color: "var(--text-secondary)" }}
            >
              Catatan (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detail tambahan..."
              className="input-field w-full px-3.5 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            className="accent-btn inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold"
          >
            <Plus className="h-4 w-4" />
            <span>Simpan Transaksi</span>
          </button>
        </form>

        {/* Right: Category Breakdown & Transaction List */}
        <div className="space-y-5 lg:col-span-7">
          {summary.topCategories.length > 0 && (
            <section className="surface-card rounded-3xl p-5">
              <h2
                className="mb-3 text-sm font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                Ringkasan Pengeluaran per Kategori
              </h2>
              <div className="space-y-2.5">
                {summary.topCategories.map(([cat, total]) => {
                  const pct =
                    summary.expense > 0
                      ? Math.round((total / summary.expense) * 100)
                      : 0;
                  return (
                    <div key={cat}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span
                          className="font-semibold"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {cat}
                        </span>
                        <span
                          className="font-bold"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {formatRupiah(total)} ({pct}%)
                        </span>
                      </div>
                      <div
                        className="h-1.5 w-full overflow-hidden rounded-full"
                        style={{ backgroundColor: "var(--bg-elevated)" }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: "var(--accent-color)",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="surface-card rounded-3xl p-5">
            <h2
              className="mb-3 text-sm font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Riwayat Transaksi ({filteredEntries.length})
            </h2>

            {filteredEntries.length === 0 ? (
              <div
                className="rounded-2xl border border-dashed p-8 text-center"
                style={{ borderColor: "var(--border-strong)" }}
              >
                <p
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-muted)" }}
                >
                  Belum ada transaksi di bulan ini.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredEntries.map((item) => {
                  const isIncome = item.type === "income";
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-2xl p-3"
                      style={{
                        backgroundColor: "var(--bg-primary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      <div className="min-w-0">
                        <p
                          className="truncate text-xs font-bold sm:text-sm"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {item.title}
                        </p>
                        <p
                          className="mt-0.5 text-[10.5px]"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {item.category} ·{" "}
                          {new Date(
                            `${item.entry_date}T00:00:00`
                          ).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                          })}{" "}
                          ·{" "}
                          {item.scope === "couple"
                            ? "Kita"
                            : item.scope === "me"
                              ? "Aslam"
                              : "Bela"}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`text-xs font-bold sm:text-sm ${
                            isIncome ? "text-emerald-500" : "text-rose-500"
                          }`}
                        >
                          {isIncome ? "+" : "-"}
                          {formatRupiah(Number(item.amount))}
                        </span>
                        <button
                          type="button"
                          onClick={() => void deleteItem(item.id)}
                          className="cursor-pointer rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default function FinancePage() {
  return (
    <AppShell>
      <FinanceContent />
    </AppShell>
  );
}
