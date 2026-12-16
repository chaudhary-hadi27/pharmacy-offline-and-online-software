"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertTriangle, Check, Pencil, Plus, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  AccountSalesStats,
  PaymentAccount,
} from "@/hooks/usePaymentAccounts";

interface ManagePaymentAccountsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: PaymentAccount[];
  onAdd: (name: string) => void;
  onRename: (id: string, newName: string) => Promise<void>;
  onGetStats: (accountName: string) => Promise<AccountSalesStats>;
  onDelete: (id: string, transferToName?: string) => Promise<void>;
}

export function ManagePaymentAccountsDialog({
  open,
  onOpenChange,
  accounts,
  onAdd,
  onRename,
  onGetStats,
  onDelete,
}: ManagePaymentAccountsDialogProps) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const [pendingDelete, setPendingDelete] = useState<{
    account: PaymentAccount;
    stats: AccountSalesStats;
  } | null>(null);
  const [transferTarget, setTransferTarget] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setPendingDelete(null);
      setEditingId(null);
    }
    onOpenChange(nextOpen);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      onAdd(newName);
      setNewName("");
      toast.success("Payment account added");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to add account");
    }
  };

  const handleRenameSave = async (id: string) => {
    try {
      setBusy(true);
      await onRename(id, editingName);
      setEditingId(null);
      toast.success("Account renamed");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to rename account"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteClick = async (account: PaymentAccount) => {
    if (accounts.length <= 1) {
      toast.error("At least one payment account is required");
      return;
    }
    const stats = await onGetStats(account.name);
    const fallback = accounts.find((a) => a.id !== account.id)?.name || "";
    setTransferTarget(fallback);
    setPendingDelete({ account, stats });
  };

  const confirmDelete = async (shouldTransfer: boolean) => {
    if (!pendingDelete) return;
    try {
      setBusy(true);
      await onDelete(
        pendingDelete.account.id,
        shouldTransfer ? transferTarget : undefined
      );
      toast.success(
        shouldTransfer
          ? `Transferred PKR ${pendingDelete.stats.totalAmount.toFixed(2)} to ${transferTarget} and deleted ${pendingDelete.account.name}`
          : `Deleted ${pendingDelete.account.name}`
      );
      setPendingDelete(null);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete account"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        {pendingDelete ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-5 w-5" />
                Delete &ldquo;{pendingDelete.account.name}&rdquo;?
              </DialogTitle>
              <DialogDescription>
                {pendingDelete.stats.count > 0 ? (
                  <>
                    This account has{" "}
                    <span className="font-semibold text-foreground">
                      {pendingDelete.stats.count} sales
                    </span>{" "}
                    totaling{" "}
                    <span className="font-semibold text-foreground">
                      PKR {pendingDelete.stats.totalAmount.toFixed(2)}
                    </span>
                    . Choose which account should receive this balance, or
                    discard &amp; delete without transferring.
                  </>
                ) : (
                  <>
                    Are you sure you want to delete{" "}
                    <span className="font-semibold text-foreground">
                      {pendingDelete.account.name}
                    </span>
                    ? It currently has PKR 0.00 in sales.
                  </>
                )}
              </DialogDescription>
            </DialogHeader>

            {pendingDelete.stats.count > 0 && (
              <div className="space-y-2 py-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Transfer money to account:
                </p>
                <Select value={transferTarget} onValueChange={setTransferTarget}>
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Select target account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts
                      .filter((a) => a.id !== pendingDelete.account.id)
                      .map((a) => (
                        <SelectItem key={a.id} value={a.name}>
                          {a.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPendingDelete(null)}
                disabled={busy}
              >
                Cancel
              </Button>
              {pendingDelete.stats.count > 0 ? (
                <>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => confirmDelete(false)}
                    disabled={busy}
                  >
                    Discard &amp; Delete
                  </Button>
                  <Button
                    type="button"
                    onClick={() => confirmDelete(true)}
                    disabled={busy || !transferTarget}
                  >
                    Transfer &amp; Delete
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => confirmDelete(false)}
                  disabled={busy}
                >
                  Delete Account
                </Button>
              )}
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Manage Payment Accounts</DialogTitle>
              <DialogDescription>
                Add, rename, or remove payment accounts used at checkout.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleAdd} className="flex gap-2">
              <Input
                placeholder="e.g. JazzCash, Easypaisa, Meezan Bank"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="h-9"
              />
              <Button type="submit" size="sm" className="h-9 shrink-0">
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </form>

            <div className="space-y-2 max-h-64 overflow-y-auto pt-1">
              {accounts.map((account) => {
                const isEditing = editingId === account.id;
                return (
                  <div
                    key={account.id}
                    className="flex items-center justify-between gap-2 rounded-md border px-3 py-2"
                  >
                    {isEditing ? (
                      <Input
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="h-8 text-sm"
                        autoFocus
                      />
                    ) : (
                      <span className="text-sm font-medium truncate">
                        {account.name}
                      </span>
                    )}

                    <div className="flex items-center gap-1 shrink-0">
                      {isEditing ? (
                        <>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-green-600"
                            disabled={busy}
                            onClick={() => handleRenameSave(account.id)}
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => setEditingId(null)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => {
                              setEditingId(account.id);
                              setEditingName(account.name);
                            }}
                            title="Rename"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-red-600 hover:text-red-700"
                            disabled={busy || accounts.length <= 1}
                            onClick={() => handleDeleteClick(account)}
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
