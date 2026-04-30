# Symbiote — Status Update Terakhir
> Terakhir diupdate: 27 April 2026, pukul 22:37 WIB
> Dibuat untuk: context restore saat memulai sesi baru

---

## 🎯 Apa Itu Symbiote?

Platform kolaborasi berbasis skill antar pengguna (awalnya mahasiswa, kini diperluas ke umum). User bisa jadi **Helper** (menawarkan jasa/skill) atau **Requester** (mencari bantuan). Pembayaran via **escrow Xendit**. Tech stack: **React + TypeScript + Supabase + Vite**.

- **Supabase Project:** `yoypporcaweqdfnaneyn.supabase.co`
- **Supabase Account:** `rahmadhita@gmail.com`
- **Project path:** `C:\Users\lenovo\Desktop\symbiote`
- **PRD utama:** `plans/ok-buatkan-plan-lanjutan-iterative-nebula.md`

---

## ✅ Yang Sudah Selesai

### Phase 0 — Security Baseline
- [x] Kolom `role` di tabel `profiles` (`'user'` | `'admin'`)
- [x] Tabel `admin_users` dengan RLS ketat
- [x] Migration: `supabase/migrations/20260426000000_phase0_admin_role.sql`
- [x] **Sudah dijalankan di Supabase** ✅

### Phase 1 — Schema v2
- [x] Tabel `bids`, `group_activity_participants`, `payout_accounts`
- [x] Tabel `group_chats` + `group_chat_messages`
- [x] Tabel `admin_audit_log`
- [x] Kolom tambahan di `profiles`: `active_modes`, `skills`
- [x] Kolom tambahan di `payment_sessions`: `xendit_invoice_id`, `xendit_invoice_url`, `provider`, `disbursement_id`
- [x] Migration: `supabase/migrations/20260426010000_phase1_schema_v2.sql`
- [x] **Sudah dijalankan di Supabase** ✅

### Phase 2 — Database-Centric Architecture
- [x] `src/lib/modeStore.ts` — Zustand store untuk dual-role
- [x] `src/lib/feeCalculator.ts` — fee tier 5%/3.5%/2.5% + `formatRupiah()`
- [x] `src/hooks/useBids.tsx` — CRUD bids dari Supabase + Realtime
- [x] `src/hooks/useGroupActivities.tsx` — group activities dari DB + Realtime
- [x] `src/hooks/useIsAdmin.tsx` — admin check dari DB
- [x] `src/components/GroupActivities.tsx` — rewrite penuh
- [x] `src/pages/Dashboard.tsx` — dual-role toggle
- [x] `src/components/PrivateChat.tsx` — bid localStorage → `useBids` hook

### Phase 3 — Xendit Payment Integration
- [x] `supabase/functions/create-xendit-invoice/index.ts` — Edge Function
- [x] `supabase/functions/xendit-webhook/index.ts` — Webhook handler
- [x] `src/hooks/usePaymentSessions.tsx` — hook DB-backed
- [x] `src/components/PersonalPaymentDashboard.tsx` — rewrite penuh
- [x] Tabel `payment_sessions`, `transaction_history`, `group_activities` — **✅ Sudah di Supabase**
- [x] Edge functions deployed ✅
- [ ] `XENDIT_CALLBACK_TOKEN` & `XENDIT_SECRET_KEY` di Supabase Secrets → perlu verifikasi

### Phase 4 — Onboarding Wizard 5 Langkah
- [x] `src/pages/Onboarding.tsx` — rewrite penuh (5 step)
- [x] Kolom `user_type` + `location` di `profiles` — **✅ Sudah di Supabase**

### Phase 5 — Admin Dashboard ✅ SELESAI
- [x] `src/hooks/useAdminData.tsx` — hook baru, semua data dari DB
- [x] `src/pages/AgentDashboard.tsx` — rewrite penuh (4 tabs):
  - Tab Overview: stats cards dari RPC `get_admin_platform_stats()`
  - Tab Escrow: list payment sessions, bisa Cairkan / Sengketa langsung dari UI
  - Tab Users: list semua profiles dengan filter search
  - Tab Audit Log: history aksi admin dari `admin_audit_log`
- [x] Migration: `supabase/migrations/20260427000000_phase5_admin_rpc.sql`
  - RPC `get_admin_platform_stats()` — **✅ Sudah di Supabase**
  - RPC `admin_log_action()` — **✅ Sudah di Supabase**
  - Function `is_admin_user()` SECURITY DEFINER (fix infinite recursion) — **✅**
  - RLS policies admin untuk `payment_sessions`, `admin_audit_log`, `profiles` — **✅**
- [x] TypeScript: **0 errors** ✅

---

### Phase 6 — Platform Stats Live ✅ SELESAI
- [x] RPC `get_platform_stats()` — bisa dipanggil anon (landing page publik)
  - Fields: `total_users`, `completed_sessions`, `total_activities`, `total_volume`, `total_bids`
  - Migration: `supabase/migrations/20260427010000_phase6_public_stats.sql` — **✅ Sudah di Supabase**
- [x] `src/pages/Index.tsx` — rewrite penuh:
  - Stats live dari RPC (bukan hardcoded "1000+" lagi)
  - Animasi angka saat pertama load (`AnimatedNumber` component)
  - Fallback graceful jika RPC gagal
  - Full rebrand ke Bahasa Indonesia — tidak ada lagi teks generic English
  - Hero, Features (4 value props Symbiote), How it Works (3 steps), CTA
  - Footer: © 2026
- [x] TypeScript: **0 errors** ✅
- [x] Verifikasi: RPC return `{total_users:1, completed_sessions:0, ...}` ✅

---

## 📋 Phase Selanjutnya (Phase 7+)

Berdasarkan PRD `plans/ok-buatkan-plan-lanjutan-iterative-nebula.md`:

### Phase 7 — Split PaymentSettings.tsx ✅ SELESAI
- [x] `PaymentSettings.tsx`: 1332 baris → **~100 baris** (pure orchestrator shell)
- [x] 4 komponen baru di `src/components/payment-settings/`:
  - `PendingDeals.tsx` — tab pending transactions (dari localStorage)
  - `RevenueStats.tsx` — tab pendapatan, query dari `transaction_history` DB
  - `PayoutAccounts.tsx` — tab akun + modal add/edit, save ke `profiles` Supabase
  - `TransactionHistory.tsx` — tab riwayat, **fix bug**: query `transaction_history` (bukan `payment_transactions` yang tidak ada)
- [x] Bug yang diperbaiki:
  - Duplikat tab `pricing` (dead code kedua dihapus)
  - Tab `preferences` tanpa trigger (dead code dihapus)
  - `fetchTransactions` salah query tabel `payment_transactions` → diperbaiki ke `transaction_history`
- [x] TypeScript: **0 errors** ✅

---

## 📋 Phase Selanjutnya (Phase 8+)

Berdasarkan PRD `plans/ok-buatkan-plan-lanjutan-iterative-nebula.md`:

| Phase | Scope |
|-------|-------|
### Phase 8 — Notifikasi Real-time ✅ SELESAI
- [x] `src/hooks/useRealtimeNotifications.tsx` — hook baru:
  - Subscribe ke 3 Supabase Realtime channels:
    - `bids` INSERT (filter `owner_id = user.id`) → notif bid masuk
    - `payment_sessions` UPDATE (status berubah) → notif funded/released/disputed
    - `group_activities` INSERT → notif aktivitas baru
  - Load 7 hari data saat mount (initial state dari DB)
  - `markRead`, `markAllRead`, `clearAll`
  - Deduplicate by notification ID
  - Max 50 notifikasi di memory
- [x] `src/components/MessageNotification.tsx` — rewrite penuh:
  - **Hapus**: localStorage, setInterval polling setiap 2 detik
  - **Hapus**: tombol debug (Add Demo Bid, Test Navigation)
  - Gunakan `useRealtimeNotifications` hook
  - Color dot per tipe notifikasi
  - Tombol "Tandai Semua Dibaca" dan "Hapus Semua"
- [x] `supabase/migrations/20260427020000_phase8_realtime.sql` — **perlu dijalankan di Supabase**:
  - `ALTER PUBLICATION supabase_realtime ADD TABLE public.bids`
  - `ALTER PUBLICATION supabase_realtime ADD TABLE public.payment_sessions`
  - `ALTER PUBLICATION supabase_realtime ADD TABLE public.group_activities`
- [x] TypeScript: **0 errors** ✅

> ⚠️ **PENTING**: Jalankan migration `20260427020000_phase8_realtime.sql` di Supabase SQL Editor agar Realtime aktif!

---

## 📋 Phase Selanjutnya (Phase 9+)

Berdasarkan PRD `plans/ok-buatkan-plan-lanjutan-iterative-nebula.md`:

| Phase | Scope |
|-------|-------|
### Phase 9 — Testing & QA ✅ SELESAI
- [x] **Audit TypeScript**: 0 errors ✅
- [x] **Build produksi** `npm run build`: sukses, exit code 0 ✅
- [x] **Bug fix PaymentLogic.tsx**: `payment_transactions` → `transaction_history` ✅
- [x] **Bug fix PaymentSystem.tsx**: 2 query + kolom salah → `transaction_history` ✅
- [x] **QA Report** dibuat di `qa_report_phase9.md` (artifact)
  - 8 flow E2E checklist manual
  - Tabel localStorage valid vs backlog
  - SQL wajib Supabase
  - Metrics sebelum vs sesudah
- [x] Sisa localStorage yang masih ada dikategorikan: **Valid** vs **Backlog**

---

## 📋 Phase Selanjutnya (Phase 10+)

Berdasarkan QA Report (`qa_report_phase9.md`):

| Priority | Item |
|----------|------|
### Phase 10 — Migrasi useMultiBidderNegotiation ke Supabase ✅ SELESAI
- [x] `supabase/migrations/20260427030000_phase10_negotiations.sql` — **PERLU DIJALANKAN**:
  - Tabel `negotiations` (PostNegotiation state per postingan)
  - Tabel `bid_offers` (MultiBidderBid per bidder)
  - RLS policies + Realtime enabled
- [x] `src/hooks/useMultiBidderNegotiation.tsx` — rewrite total:
  - **Hapus**: localStorage `multiBidderNegotiations`, `bidMessages`, `paymentSessions`
  - Semua operasi mutasi jadi `async` (Promise-based)
  - `submitBid` → INSERT `bid_offers` + UPDATE `negotiations` status
  - `acceptBid` → UPDATE status + INSERT `payment_sessions` DB
  - `counterBid` / `acceptCounterOffer` → UPDATE `bid_offers`
  - `syncBidsFromNotifications` → deprecated no-op (backward compat)
- [x] **Grep check**: 0 sisa referensi ke localStorage keys lama ✅
- [x] **TypeScript**: 0 errors ✅

> ⚠️ **PENTING**: Jalankan `20260427030000_phase10_negotiations.sql` di Supabase SQL Editor!

---

## 📋 Phase Selanjutnya (Phase 11+)

| Priority | Item |
|----------|------|
| 🔴 High | Unit test Vitest untuk hook kritis (useRealtimeNotifications, useAdminData, useMultiBidderNegotiation) |
| 🟡 Medium | `useUnreadMessages` polling 10s → Supabase Realtime |
| 🟡 Medium | Consumer components yang masih baca localStorage `paymentSessions` langsung (HelperRequesterFeed) |
| 🟢 Low | Code split / lazy loading (bundle 1MB+) |
| 🟢 Low | Migrasi `BookmarkList` localStorage → DB |

---

## 🏗️ Struktur File Penting

```
symbiote/
├── src/
│   ├── hooks/
│   │   ├── useBids.tsx              ← Phase 2
│   │   ├── useGroupActivities.tsx   ← Phase 2
│   │   ├── useIsAdmin.tsx           ← Phase 2
│   │   ├── usePaymentSessions.tsx   ← Phase 3
│   │   ├── useAdminData.tsx         ← Phase 5 (NEW)
│   │   └── useAuth.tsx, useProfile.tsx (existing)
│   ├── lib/
│   │   ├── modeStore.ts             ← Phase 2 (Zustand)
│   │   └── feeCalculator.ts         ← Phase 2
│   ├── components/
│   │   ├── GroupActivities.tsx      ← Phase 2 rewrite
│   │   ├── PersonalPaymentDashboard.tsx ← Phase 3 rewrite
│   │   └── PrivateChat.tsx          ← Phase 2 patch
│   └── pages/
│       ├── Dashboard.tsx            ← Phase 2 update
│       ├── Onboarding.tsx           ← Phase 4 rewrite
│       └── AgentDashboard.tsx       ← Phase 5 rewrite (4 tabs, full DB)
├── supabase/
│   ├── functions/
│   │   ├── create-xendit-invoice/   ← Phase 3 (deployed ✅)
│   │   └── xendit-webhook/          ← Phase 3 (deployed ✅)
│   └── migrations/
│       ├── 20260426000000_phase0_admin_role.sql      ← ✅ done
│       ├── 20260426010000_phase1_schema_v2.sql       ← ✅ done
│       ├── 20260426020000_phase3_payment_sessions.sql ← ✅ done
│       ├── 20260426030000_profiles_user_type.sql     ← ✅ done
│       └── 20260427000000_phase5_admin_rpc.sql       ← ✅ done
└── plans/
    └── ok-buatkan-plan-lanjutan-iterative-nebula.md  ← PRD utama
```

---

## 🐛 Catatan Teknis Phase 5

**Masalah infinite recursion RLS yang ditemukan & diperbaiki:**
- Policy `profiles_select_admin` awalnya query `profiles` di dalam policy `profiles` sendiri → HTTP 500
- Fix: buat function `is_admin_user()` SECURITY DEFINER yang bypass RLS saat cek admin role
- Semua policy yang butuh cek admin sekarang pakai `public.is_admin_user()`

---

## 💡 Cara Pakai File Ini

Saat memulai sesi baru, katakan ke agent:
> *"Baca file `updateterakhir.md` di root project symbiote, lalu lanjutkan ke phase berikutnya."*

---

## 📋 Phase 11 — WhatsApp Login (IN PROGRESS 🟡)

### Konteks & Keputusan
Target user Symbiote adalah pelaku sektor informal Indonesia yang jarang punya/pakai email, tapi **semua punya WhatsApp**. Maka login via nomor WA (OTP) lebih cocok dari login email.

### Happy Path yang Diinginkan
1. User buka halaman login
2. Pilih tab **"Masuk dengan WhatsApp"**
3. Ketik nomor HP (`08xx-xxxx-xxxx`)
4. Klik **"Kirim Kode OTP"**
5. Dalam 5-10 detik → pesan WA masuk berisi kode 6 digit
6. User ketik kode di app → klik **"Verifikasi"**
7. Langsung masuk ke dashboard

> Login email yang sudah ada **tidak dihapus** — hanya ditambah opsi baru.

### Keputusan Arsitektur: WhatsApp Official API (Meta)

Setelah mempertimbangkan 3 opsi (Fonnte, Wablas, Official API):

| Opsi | Keputusan | Alasan |
|------|-----------|--------|
| **Fonnte** | ❌ Ditunda | Butuh HP fisik gateway, bisa disconnect |
| **Wablas** | ❌ Ditunda | Juga unofficial, server mereka bisa disconnect |
| **WhatsApp Official API (Meta)** | ✅ **DIPILIH** | Pure cloud, tidak butuh HP, 1.000 msg/bln gratis, tidak bisa di-ban |

### Perbandingan Singkat
```
Fonnte:    Rp 25rb/bln, butuh HP fisik, unofficial, bisa disconnect
Wablas:    Rp 100-200rb/bln, server cloud tapi unofficial, bisa disconnect
Meta API:  GRATIS 1.000 msg/bln, pure cloud, official, tidak pernah disconnect
           Setelah 1.000 msg: ~Rp 220/OTP (kategori Authentication)
```

### Yang Harus Disiapkan (SELESAI ✅)
- [x] Daftar [Meta Business Manager](https://business.facebook.com) (bumblebee portfolio)
- [x] Buat WhatsApp Business Account (Symbiote-Login app)
- [x] Dapatkan `WHATSAPP_TOKEN` (Permanent via System User)
- [x] Dapatkan `PHONE_NUMBER_ID` & `WABA_ID`
- [ ] Simpan sebagai Supabase secret: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`

### API Credentials (Meta Official)
- **Phone Number ID**: `1151105421412544`
- **WABA ID**: `1480802043259502`
- **Permanent Access Token**: `EABFOF9kH3GEBRdkBUt3P324DBZAn90fuPzVRdI6IZCYznFcRumds6ohzsb8cVX1WtLUOGkJCFwtr0gXzIpbCDZA0lKU9TiETodrmY4NeAqZBVcQNXphmVbfQ0Y1USNxXisIOkPFip2xRhQ4dLSYM7dZCmPCihXs9xOW0g8VXV3YLkZAkqlSF9m9LywhcRbcwZDZD`

### Scope Koding (Belum Dikerjakan)
```
Yang AKAN DITAMBAH:
├── supabase/functions/send-otp/      ← Edge Function: kirim OTP via Meta WA API
├── supabase/functions/verify-otp/    ← Edge Function: verifikasi kode + issue session
├── supabase/migrations/xxx_otp.sql   ← Tabel otp_codes (phone, code, expires_at, used)
└── src/components/auth/
    └── PhoneLoginTab.tsx              ← Tab "Masuk dengan WhatsApp" di Auth.tsx

Yang DIMODIFIKASI:
└── src/pages/Auth.tsx                ← Tambah tab WhatsApp (tab Email tetap ada)
```

### Cara Lanjut Phase 11
> Katakan ke agent: *"Lanjut Phase 11 — implementasi WhatsApp login via Meta Official API. Credentials sudah siap di file updateterakhir.md."*




