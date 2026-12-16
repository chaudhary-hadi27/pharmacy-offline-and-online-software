"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Settings2 } from "lucide-react";
import { usePaymentAccounts } from "@/hooks/usePaymentAccounts";
import { ManagePaymentAccountsDialog } from "./ManagePaymentAccountsDialog";

interface CheckoutSummaryProps {
  pharmacyId?: string;
  subtotal: number;
  taxAmount: number;
  netAmount: number;
  onDiscountChange: (discount: number) => void;
  onCheckout: (paymentMethod: string) => void;
  disabled: boolean;
}

export function CheckoutSummary({
  pharmacyId,
  subtotal,
  taxAmount,
  netAmount,
  onDiscountChange,
  onCheckout,
  disabled,
}: CheckoutSummaryProps) {
  const [discount, setDiscount] = useState(0);
  const [manageOpen, setManageOpen] = useState(false);
  const {
    accounts,
    addAccount,
    renameAccount,
    getAccountStats,
    deleteAccount,
  } = usePaymentAccounts(pharmacyId);
  const [paymentMethod, setPaymentMethod] = useState<string>(
    accounts[0]?.name || "Cash"
  );

  useEffect(() => {
    if (accounts.length > 0 && !accounts.some((a) => a.name === paymentMethod)) {
      setPaymentMethod(accounts[0].name);
    }
  }, [accounts, paymentMethod]);

  const handleDiscountChange = (value: string) => {
    const discountValue = parseFloat(value) || 0;
    setDiscount(discountValue);
    onDiscountChange(discountValue);
  };

  const handleCheckout = () => {
    onCheckout(paymentMethod);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex justify-between text-xs sm:text-sm">
        <span className="text-muted-foreground">Subtotal:</span>
        <span className="font-medium">PKR {subtotal.toFixed(2)}</span>
      </div>

      <div className="flex justify-between text-xs sm:text-sm">
        <span className="text-muted-foreground">Tax (GST):</span>
        <span className="font-medium">PKR {taxAmount.toFixed(2)}</span>
      </div>

      <div className="border-t pt-2">
        <Label htmlFor="discount" className="text-xs sm:text-sm mb-1">
          Discount
        </Label>
        <Input
          id="discount"
          type="number"
          min="0"
          step="0.01"
          value={discount}
          onChange={(e) => handleDiscountChange(e.target.value)}
          placeholder="0.00"
          className="h-8 text-sm"
        />
      </div>

      <div className="border-t pt-2">
        <div className="flex justify-between items-center">
          <span className="text-sm sm:text-base font-semibold">Net Amount:</span>
          <span className="text-lg sm:text-xl font-bold text-purple-600">
            PKR {netAmount.toFixed(2)}
          </span>
        </div>
      </div>

      <div className="border-t pt-2">
        <div className="flex items-center justify-between mb-1">
          <Label htmlFor="payment-method" className="text-xs sm:text-sm">
            Payment Account
          </Label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setManageOpen(true)}
            className="h-6 px-1.5 text-xs text-muted-foreground hover:text-foreground"
            title="Manage payment accounts"
          >
            <Settings2 className="h-3.5 w-3.5 mr-1" />
            Manage
          </Button>
        </div>
        <Select
          value={paymentMethod}
          onValueChange={(value: string) => setPaymentMethod(value)}
        >
          <SelectTrigger className="h-8 text-sm">
            <SelectValue placeholder="Select payment account" />
          </SelectTrigger>
          <SelectContent>
            {accounts.map((account) => (
              <SelectItem key={account.id} value={account.name}>
                {account.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button
        onClick={handleCheckout}
        disabled={disabled}
        className="w-full mt-2 bg-purple-600 hover:bg-purple-700 h-9 text-sm font-semibold"
      >
        Complete Sale
      </Button>

      <ManagePaymentAccountsDialog
        open={manageOpen}
        onOpenChange={setManageOpen}
        accounts={accounts}
        onAdd={addAccount}
        onRename={renameAccount}
        onGetStats={getAccountStats}
        onDelete={deleteAccount}
      />
    </div>
  );
}
