"use client";

import { useCallback, useEffect, useState } from "react";
import { useKyselyDB, usePowerSync } from "@/lib/powersync/PowersyncProvider";
import { sql } from "kysely";

export interface PaymentAccount {
  id: string;
  name: string;
}

export interface AccountSalesStats {
  count: number;
  totalAmount: number;
}

const DEFAULT_ACCOUNTS: PaymentAccount[] = [
  { id: "cash", name: "Cash" },
  { id: "card", name: "Bank Card" },
  { id: "jazzcash", name: "JazzCash" },
  { id: "easypaisa", name: "Easypaisa" },
];

function getStorageKey(pharmacyId: string) {
  return `nexpharm_payment_accounts_${pharmacyId || "default"}`;
}

export function usePaymentAccounts(pharmacyId?: string) {
  const db = useKyselyDB();
  const { isReady } = usePowerSync();
  const [accounts, setAccounts] = useState<PaymentAccount[]>(DEFAULT_ACCOUNTS);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(getStorageKey(pharmacyId || "default"));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setAccounts(parsed);
          return;
        }
      }
      setAccounts(DEFAULT_ACCOUNTS);
    } catch {
      setAccounts(DEFAULT_ACCOUNTS);
    }
  }, [pharmacyId]);

  const persist = useCallback(
    (next: PaymentAccount[]) => {
      setAccounts(next);
      if (typeof window !== "undefined") {
        localStorage.setItem(getStorageKey(pharmacyId || "default"), JSON.stringify(next));
      }
    },
    [pharmacyId]
  );

  const addAccount = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) throw new Error("Account name is required");
      if (accounts.some((a) => a.name.toLowerCase() === trimmed.toLowerCase())) {
        throw new Error("Account already exists");
      }
      const next = [
        ...accounts,
        { id: `acct_${Date.now()}`, name: trimmed },
      ];
      persist(next);
    },
    [accounts, persist]
  );

  const renameAccount = useCallback(
    async (id: string, newName: string) => {
      const trimmed = newName.trim();
      if (!trimmed) throw new Error("Account name is required");
      const target = accounts.find((a) => a.id === id);
      if (!target) return;

      if (
        accounts.some(
          (a) => a.id !== id && a.name.toLowerCase() === trimmed.toLowerCase()
        )
      ) {
        throw new Error("Another account already uses this name");
      }

      const oldName = target.name;
      const next = accounts.map((a) =>
        a.id === id ? { ...a, name: trimmed } : a
      );
      persist(next);

      // Update historical sales in local PowerSync DB so reports stay consistent
      if (isReady && pharmacyId && oldName !== trimmed) {
        await db
          .updateTable("sales")
          .set({ payment_method: trimmed, updated_at: new Date().toISOString() })
          .where("pharmacy_id", "=", pharmacyId)
          .where("payment_method", "=", oldName)
          .execute();
      }
    },
    [accounts, db, isReady, persist, pharmacyId]
  );

  const getAccountStats = useCallback(
    async (accountName: string): Promise<AccountSalesStats> => {
      if (!isReady || !pharmacyId) return { count: 0, totalAmount: 0 };
      try {
        const row = await db
          .selectFrom("sales")
          .select([
            sql<number>`COUNT(id)`.as("count"),
            sql<number>`COALESCE(SUM(net_amount), 0)`.as("total_amount"),
          ])
          .where("pharmacy_id", "=", pharmacyId)
          .where("payment_method", "=", accountName)
          .executeTakeFirst();

        return {
          count: Number(row?.count || 0),
          totalAmount: Number(row?.total_amount || 0),
        };
      } catch {
        return { count: 0, totalAmount: 0 };
      }
    },
    [db, isReady, pharmacyId]
  );

  const deleteAccount = useCallback(
    async (id: string, transferToName?: string) => {
      if (accounts.length <= 1) {
        throw new Error("At least one payment account must remain");
      }
      const target = accounts.find((a) => a.id === id);
      if (!target) return;

      if (isReady && pharmacyId && transferToName) {
        await db
          .updateTable("sales")
          .set({
            payment_method: transferToName,
            updated_at: new Date().toISOString(),
          })
          .where("pharmacy_id", "=", pharmacyId)
          .where("payment_method", "=", target.name)
          .execute();
      }

      persist(accounts.filter((a) => a.id !== id));
    },
    [accounts, db, isReady, persist, pharmacyId]
  );

  return {
    accounts,
    addAccount,
    renameAccount,
    getAccountStats,
    deleteAccount,
  };
}
