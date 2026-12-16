'use client'
import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { DollarSign, ShoppingCart, TrendingUp, Tag, Receipt, BarChart3 } from 'lucide-react'

export interface PaymentBreakdownItem {
  payment_method: string | null
  revenue: number
  transactions: number
}

interface SalesSummaryCardsProps {
  summary: {
    total_revenue: number
    total_sales: number
    total_discount: number
    total_tax: number
    total_transactions: number
    avg_sale_value: number
  } | null
  paymentBreakdown?: PaymentBreakdownItem[]
  isLoading: boolean
}

export default function SalesSummaryCards({
  summary,
  paymentBreakdown = [],
  isLoading,
}: SalesSummaryCardsProps) {
  const [selectedTitle, setSelectedTitle] = useState<string | null>(null)

  const formatCurrency = (value: number | null | undefined) => {
    if (value === null || value === undefined) return 'PKR 0.00'
    return `PKR ${value.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const cards = [
    {
      title: 'Total Revenue',
      value: summary?.total_revenue,
      icon: DollarSign,
      color: 'text-green-600',
    },
    {
      title: 'Total Sales',
      value: summary?.total_sales,
      icon: ShoppingCart,
      color: 'text-blue-600',
    },
    {
      title: 'Total Transactions',
      value: summary?.total_transactions,
      icon: Receipt,
      color: 'text-purple-600',
      isCount: true,
    },
    {
      title: 'Average Sale Value',
      value: summary?.avg_sale_value,
      icon: TrendingUp,
      color: 'text-orange-600',
    },
    {
      title: 'Total Discount',
      value: summary?.total_discount,
      icon: Tag,
      color: 'text-red-600',
    },
    {
      title: 'Total Tax',
      value: summary?.total_tax,
      icon: BarChart3,
      color: 'text-indigo-600',
    },
  ]

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <Skeleton className="h-4 w-[120px]" />
              <Skeleton className="h-4 w-4 rounded" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-[100px]" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  const totalAccountRevenue = paymentBreakdown.reduce(
    (sum, item) => sum + Number(item.revenue || 0),
    0
  )
  const totalAccountTx = paymentBreakdown.reduce(
    (sum, item) => sum + Number(item.transactions || 0),
    0
  )

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card, index) => {
          const Icon = card.icon
          return (
            <Card
              key={index}
              onClick={() => setSelectedTitle(card.title)}
              className="cursor-pointer transition-shadow hover:shadow-md"
              title="Click to view account-wise breakdown"
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {card.isCount
                    ? (card.value || 0).toLocaleString('en-PK')
                    : formatCurrency(card.value)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Click for account-wise totals
                </p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Dialog
        open={!!selectedTitle}
        onOpenChange={(open) => !open && setSelectedTitle(null)}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedTitle} — By Payment Account</DialogTitle>
            <DialogDescription>
              Total money received per account in the selected date range.
            </DialogDescription>
          </DialogHeader>

          {paymentBreakdown.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No sales found for the selected date range.
            </p>
          ) : (
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Payment Account</TableHead>
                    <TableHead className="text-right">Sales</TableHead>
                    <TableHead className="text-right">Total Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paymentBreakdown.map((item, idx) => (
                    <TableRow key={item.payment_method || idx}>
                      <TableCell>
                        <Badge variant="outline" className="font-medium">
                          {item.payment_method || 'Cash'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {Number(item.transactions || 0).toLocaleString('en-PK')}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(Number(item.revenue || 0))}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/60 font-bold">
                    <TableCell>Total</TableCell>
                    <TableCell className="text-right">
                      {totalAccountTx.toLocaleString('en-PK')}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(totalAccountRevenue)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
