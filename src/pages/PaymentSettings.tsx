/**
 * PaymentSettings.tsx
 *
 * Shell/orchestrator halaman Payment Settings.
 * Setiap tab konten sudah dipindah ke komponen terpisah di:
 *   src/components/payment-settings/
 *
 * Mapping tab → komponen:
 *   dashboard  → PersonalPaymentDashboard  (Phase 3)
 *   logic      → PaymentLogic
 *   create     → CreatePaymentSession
 *   pending    → PendingDeals              (Phase 7)
 *   system     → PaymentSystem
 *   pricing    → PricingOptions
 *   revenue    → RevenueStats              (Phase 7 — fix: transaction_history)
 *   accounts   → PayoutAccounts            (Phase 7)
 *   history    → TransactionHistory        (Phase 7 — fix: transaction_history)
 */
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Settings, Wallet, Shield, Plus, Clock, DollarSign, Target, TrendingUp, History } from 'lucide-react';

// Existing extracted components
import PricingOptions from '@/components/PricingOptions';
import PaymentSystem from '@/components/PaymentSystem';
import PaymentLogic from '@/components/PaymentLogic';
import CreatePaymentSession from '@/components/CreatePaymentSession';
import PersonalPaymentDashboard from '@/components/PersonalPaymentDashboard';

// Phase 7 extracted components
import { PendingDeals }       from '@/components/payment-settings/PendingDeals';
import { RevenueStats }       from '@/components/payment-settings/RevenueStats';
import { PayoutAccounts }     from '@/components/payment-settings/PayoutAccounts';
import { TransactionHistory } from '@/components/payment-settings/TransactionHistory';

export default function PaymentSettings() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => window.history.back()}>
            ← Kembali
          </Button>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Settings className="h-5 w-5 text-purple-600" />
              Pengaturan Pembayaran
            </h1>
            <p className="text-sm text-muted-foreground">
              Kelola akun, harga, dan riwayat transaksi kamu
            </p>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <Tabs defaultValue="dashboard" id="payment-settings-tabs">
          <TabsList className="flex flex-wrap h-auto gap-1 mb-6">
            <TabsTrigger value="dashboard" id="tab-ps-dashboard">
              <Wallet className="h-4 w-4 mr-1.5" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="logic" id="tab-ps-logic">
              <Shield className="h-4 w-4 mr-1.5" />
              Payment Logic
            </TabsTrigger>
            <TabsTrigger value="create" id="tab-ps-create">
              <Plus className="h-4 w-4 mr-1.5" />
              Buat Sesi
            </TabsTrigger>
            <TabsTrigger value="pending" id="tab-ps-pending">
              <Clock className="h-4 w-4 mr-1.5" />
              Pending
            </TabsTrigger>
            <TabsTrigger value="system" id="tab-ps-system">
              <DollarSign className="h-4 w-4 mr-1.5" />
              Sistem
            </TabsTrigger>
            <TabsTrigger value="pricing" id="tab-ps-pricing">
              <Target className="h-4 w-4 mr-1.5" />
              Harga
            </TabsTrigger>
            <TabsTrigger value="revenue" id="tab-ps-revenue">
              <TrendingUp className="h-4 w-4 mr-1.5" />
              Pendapatan
            </TabsTrigger>
            <TabsTrigger value="accounts" id="tab-ps-accounts">
              <Wallet className="h-4 w-4 mr-1.5" />
              Akun
            </TabsTrigger>
            <TabsTrigger value="history" id="tab-ps-history">
              <History className="h-4 w-4 mr-1.5" />
              Riwayat
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <PersonalPaymentDashboard />
          </TabsContent>

          <TabsContent value="logic">
            <PaymentLogic />
          </TabsContent>

          <TabsContent value="create">
            <CreatePaymentSession />
          </TabsContent>

          <TabsContent value="pending">
            <PendingDeals />
          </TabsContent>

          <TabsContent value="system">
            <PaymentSystem />
          </TabsContent>

          <TabsContent value="pricing">
            <PricingOptions />
          </TabsContent>

          <TabsContent value="revenue">
            <RevenueStats />
          </TabsContent>

          <TabsContent value="accounts">
            <PayoutAccounts />
          </TabsContent>

          <TabsContent value="history">
            <TransactionHistory />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}