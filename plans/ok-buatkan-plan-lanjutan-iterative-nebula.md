# Symbiote Platform — PRD & Revision Plan

**Version:** 1.0  
**Date:** 2026-04-26  
**Owner:** masaditfb@gmail.com  
**Model used for planning:** Claude Opus (latest)

---

## Context

Symbiote adalah platform marketplace peer-to-peer Indonesia. Setelah eksplorasi mendalam seluruh codebase, PRD ini mendefinisikan:
- Apa yang harus direvisi (dan mengapa)
- Fitur baru yang harus dibangun
- Urutan eksekusi yang benar
- Hasil final yang dituju

**Core concept yang dikonfirmasi owner:**
1. **Skill Marketplace** — hubungkan orang dengan skill (tukang, konsultasi skripsi, tutor, dll.) dengan yang butuh
2. **Group Activity Coordinator** — hubungkan orang untuk aktivitas bersama dengan cost-sharing
3. **Dual-role users** — setiap user bisa Helper DAN Requester dalam satu akun
4. **Target:** semua usia, Indonesia, IDR
5. **Payment:** migrasi dari Midtrans ke **Xendit** (lebih simpel, better disbursement)

---

## Section 1 — Product Vision & Goals

### Mission
*"Symbiote: Platform tempat setiap orang bisa membantu dan dibantu — skill marketplace lokal + group activity dengan cost-sharing."*

### Core Value Propositions
| # | Proposisi | Alasan |
|---|---|---|
| 1 | **Dual-role accounts** | Satu identitas, dua konteks (Helper / Requester). Tukang hari ini, cari konsultan skripsi besok. |
| 2 | **Local skill marketplace** | Tukang, tutor, cleaner, freelancer, konsultan — listed dalam IDR, kota Indonesia. |
| 3 | **Group activity cost-sharing** | Hiking, sepeda, travel — cari teman dan bagi biaya secara transparan. |
| 4 | **Trust & escrow** | Xendit-backed escrow menahan pembayaran sampai pekerjaan selesai. |
| 5 | **Negotiation built-in** | Multi-bidder negotiation dengan platform fee (2.5–5%) otomatis. |

### Success Metrics ("done" = semua ini terpenuhi)
- 100% payment flows melalui Xendit (zero hardcoded payment links)
- 0 data kritis hanya di `localStorage` (bids, group activities, inbox semua di DB)
- User bisa menyelesaikan 6 happy paths tanpa intervensi dev
- Admin access via real auth (tidak ada hardcoded code)
- Dual-role toggle berfungsi: user sama bisa post sebagai Helper dan Requester
- Brand consistency: nol string "EduMatch" di UI

---

## Section 2 — User Flows (Happy Paths)

### Flow 1: Registrasi & Onboarding (user baru)
```
Index.tsx → klik Daftar
Auth.tsx → email+password ATAU Google OAuth
Onboarding.tsx (5-step wizard, REWRITE):
  Step 1: Info dasar (nama, HP, kota — indonesianCities.ts)
  Step 2: Role intent (toggle: Helper / Requester / Both — default Both)
  Step 3: Skill tagging (5 kategori × 30+ skill, set harga + price_type)
  Step 4: Need tagging (kategori yang mungkin diminta, opsional)
  Step 5: Selesai → profiles row updated → redirect /dashboard
```

### Flow 2: Helper Flow (tawarkan → ditemukan → deal → dibayar)
```
Helper post availability via TimelineFeed → type helper_available
Requester temukan via BrowseStudents atau feed → klik NEGO
PrivateChat buka → bids disimpan di DB (bids table baru)
Kesepakatan → study_sessions row created (status accepted)
Requester bayar via Xendit Invoice → dana di escrow (held)
Helper selesai → tandai done di SessionActions.tsx
Requester konfirmasi → Xendit Disbursement ke helper → platform ambil fee
Kedua pihak review (reviews table)
```

### Flow 3: Requester Flow — Model A (post → bids → pilih → bayar)
```
Requester post di AssignmentAuctions.tsx → assignment_posts table
Helper lihat post di feed → submit bid → bids table (max 5)
Requester buka NegotiationPage → accept winning bid → study_sessions created
→ lanjut ke Flow 2 dari step pembayaran
```

### Flow 4: Requester Flow — Model B (browse → kontak → deal → bayar)
```
Requester browse HelperMarketplace.tsx (filter skill, kota, harga)
Buka profil helper → klik Hubungi
PrivateChat buka (tanpa public post) → negotiation card inline
→ lanjut ke Flow 2 dari step deal
```

### Flow 5: Group Activity Flow
```
Organizer buat activity di GroupActivities.tsx → DB (bukan localStorage)
Activity muncul di TimelineFeed (type group_activity)
Member klik Join → group_activity_participants row created
Tiap member bayar via Xendit Invoice → dana held
Setelah event, organizer mark complete → dana disburse ke organizer
Group chat thread auto-created (group_chats table)
```

### Flow 6: Dual-Role Switch
```
Dashboard header: toggle [Helper Mode | Requester Mode] — Zustand + URL param
Helper Mode: incoming requests, my offers, earnings
Requester Mode: my requests, helpers contacted, payments owed
Toggle = view filter saja, bukan akun terpisah
profiles.active_modes = array {helper, requester}
```

---

## Section 3 — Files to Revise (Prioritized)

### P0 — Critical / Security (kerjakan PERTAMA)

| File | Masalah | Perubahan |
|---|---|---|
| `src/components/PaymentButton.tsx` | Hardcoded Midtrans URL (line 41) | Ganti dengan call ke edge fn `create-xendit-invoice`; terima `invoice_url` dinamis; hapus semua hardcoded URL |
| `src/pages/AgentDashboard.tsx` | Hardcoded `AGENT_ACCESS_CODE = 'SYMBIOTE2024'` (line 46) | Ganti dengan `profiles.role = 'admin'` check via Supabase; redirect non-admin; tambah `admin_users` table |
| `src/components/PrivateChat.tsx` | Bids di localStorage | Baca/tulis bids via `bids` table baru; subscribe via Supabase Realtime |
| `src/components/GroupActivities.tsx` | Semua data di localStorage | Migrasi ke `group_activities` + `group_activity_participants` DB tables |

### P1 — Core Functionality

| File | Masalah | Perubahan |
|---|---|---|
| `src/pages/Onboarding.tsx` (137 baris) | Hanya collect universitas | Rewrite jadi 5-step wizard dengan skill tagging |
| `src/pages/Profile.tsx` (573 baris) | One-sided, tidak dual-role | Tambah `<HelperProfileSection>` dan `<RequesterProfileSection>`; tampilkan berdasarkan `active_modes` |
| `src/pages/Dashboard.tsx` (229 baris) | Tidak ada mode toggle | Tambah Helper/Requester toggle di header; conditional tabs |
| `src/components/HelperRequesterFeed.tsx` (1,019 baris) | Filter UI tidak terhubung | Wire filters ke React Query where clauses (skill, kota, harga) |
| `src/lib/negotiationStore.ts` | `getInboxItemsForUser()` return semua item | Filter by `userId`; migrasi inbox ke DB |
| `src/lib/uniqueCodeUtils.ts` | Codes rusak jika Zustand cleared | Lookup by DB `unique_id` di `timeline_posts`, bukan Zustand store |
| `src/components/Header.tsx` | Brand tulis "EduMatch" | Replace dengan "Symbiote"; update logo |
| DB: `messages` + `private_messages` | Dua tabel redundan | Konsolidasi ke satu `messages` table dengan nullable `session_id` |

### P2 — UX Improvement

| File | Masalah | Perubahan |
|---|---|---|
| `src/pages/PaymentSettings.tsx` (1,331 baris) | Monolith, 6+ tanggung jawab | Split: `PaymentMethods`, `PayoutAccounts`, `EscrowList`, `TransactionHistory`, `FeeSettings`, `AdminPaymentTools` |
| `src/pages/Index.tsx` (186 baris) | Stats hardcoded | Fetch dari RPC `get_platform_stats()` |
| `src/pages/HelperMarketplace.tsx` (331 baris) | Filter tidak terhubung | Add controlled `useSearchParams` filters |
| `src/components/HelperRequesterSetup.tsx` (858 baris) | Skill catalog embedded | Extract ke `src/data/skillCatalog.ts`; reuse di Onboarding + Profile |

### P3 — Cleanup

| File | Aksi |
|---|---|
| `src/components/Chat.tsx` (447 baris, unused) | Delete setelah confirm tidak ada import |
| `src/pages/SimpleNegotiation.tsx`, `MultiBidderTest.tsx` | Pindah ke route `/dev/`, gate di balik dev flag, atau delete |
| `src/components/UniqueCodeDebugger.tsx` | Gate di balik `import.meta.env.DEV` |
| Root SQL files | Pindah ke `supabase/migrations/`; date-stamp; hapus dari root |

---

## Section 4 — New Features to Build

| Feature | File baru/diextend | DB Changes | Dependencies |
|---|---|---|---|
| **Skill Catalog** | `src/data/skillCatalog.ts` | none | none |
| **Bids Persistence** | `src/hooks/useBids.tsx`; revise `PrivateChat.tsx` | `bids` table | RLS, Realtime |
| **Group Activity DB** | revise `GroupActivities.tsx`; `useGroupActivities.tsx` | `group_activity_participants`, trigger `current_participants` | RLS |
| **Dual-Role Toggle** | `src/lib/modeStore.ts`; revise `Header.tsx`, `Dashboard.tsx` | `profiles.active_modes text[]` | none |
| **Xendit Invoice** | `supabase/functions/create-xendit-invoice/` | `payment_sessions.xendit_invoice_id/url` | Xendit API secret env |
| **Xendit Disbursement** | `supabase/functions/release-escrow/` | `payout_accounts` table | Xendit Disbursement API |
| **Xendit Webhook** | `supabase/functions/xendit-webhook/` | none | webhook signature verification |
| **Admin Role System** | revise `AgentDashboard.tsx`; `useIsAdmin.tsx` | `profiles.role enum('user','admin','moderator')` | RLS update |
| **Group Chat** | `src/components/GroupChat.tsx` | `group_chats`, `group_chat_messages` | Realtime |
| **Platform Stats RPC** | SQL function `get_platform_stats()` | none | none |
| **Shared Fee Calculator** | `src/lib/feeCalculator.ts` | SQL fn `calc_platform_fee(amount)` | none |

---

## Section 5 — Database Schema Changes

### New Tables

```sql
-- Bids (replaces localStorage)
CREATE TABLE bids (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL,
  post_type text NOT NULL CHECK (post_type IN ('assignment','timeline')),
  bidder_id uuid REFERENCES profiles(user_id),
  amount numeric NOT NULL,
  price_type text,
  message text,
  status text DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected','withdrawn')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
CREATE INDEX bids_post_id_status ON bids(post_id, status);
CREATE INDEX bids_bidder_id ON bids(bidder_id);

-- Group Activity Participants
CREATE TABLE group_activity_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid REFERENCES group_activities(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(user_id),
  payment_session_id uuid REFERENCES payment_sessions(id),
  status text DEFAULT 'joined' CHECK (status IN ('joined','paid','cancelled')),
  joined_at timestamptz DEFAULT now(),
  UNIQUE(activity_id, user_id)
);

-- Payout Accounts
CREATE TABLE payout_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(user_id),
  channel_code text NOT NULL,  -- BCA, MANDIRI, OVO, GOPAY, DANA
  account_number text NOT NULL,
  account_holder_name text NOT NULL,
  is_default boolean DEFAULT false,
  verified_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Group Chats
CREATE TABLE group_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid REFERENCES group_activities(id) UNIQUE,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE group_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid REFERENCES group_chats(id),
  sender_id uuid REFERENCES profiles(user_id),
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX group_chat_messages_chat_id ON group_chat_messages(chat_id, created_at DESC);

-- Admin Audit Log
CREATE TABLE admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES profiles(user_id),
  action text NOT NULL,
  target_type text,
  target_id uuid,
  payload jsonb,
  created_at timestamptz DEFAULT now()
);
```

### Columns to Add to Existing Tables

| Tabel | Kolom | Tipe | Tujuan |
|---|---|---|---|
| `profiles` | `active_modes` | `text[]` default `'{requester}'` | konteks Helper/Requester |
| `profiles` | `role` | `text` default `'user'` | admin gating |
| `profiles` | `skills` | `jsonb` | `[{category,skill,price,price_type}]` structured |
| `payment_sessions` | `xendit_invoice_id` | `text` | rekonsiliasi |
| `payment_sessions` | `xendit_invoice_url` | `text` | dikirim ke client |
| `payment_sessions` | `provider` | `text` default `'xendit'` | future-proof |
| `payment_sessions` | `disbursement_id` | `text` | tracking payout |

### RLS Notes
- `bids`: SELECT oleh bidder + post owner saja
- `group_activity_participants`: INSERT hanya oleh self
- `payout_accounts`: SELECT/UPDATE hanya owner; admin read-only
- `admin_audit_log`: insert via SECURITY DEFINER function saja
- `profiles.role`: hanya admin bisa UPDATE (enforce via trigger)

### Migration Strategy
1. Buat semua tabel baru di `supabase/migrations/2026XXXX_schema_v2.sql`
2. Backfill `profiles.skills` dari `expertise_areas` array
3. Copy `private_messages` ke `messages` (session_id = null); deprecate setelah 2 minggu
4. Hapus root SQL files setelah migrasi confirmed

---

## Section 6 — Payment Migration: Midtrans → Xendit

### Yang Dihapus
- Semua hardcoded `https://app.midtrans.com/...` URLs
- Midtrans secret env vars di edge functions
- Midtrans webhook handler (jika ada)

### Xendit APIs yang Digunakan
| API | Use Case |
|---|---|
| **Invoice API** | Buat payment links untuk sessions dan group activity shares |
| **Disbursement API** (`/v2/disbursements`) | Bayar helper/organizer dari escrow |
| **Disbursement Channels** | List BCA/Mandiri/OVO/DANA/GoPay yang didukung |
| **Webhook** | Terima `invoice.paid`, `disbursement.completed` events |

### Edge Functions (baru/direvisi)
| Function | Trigger | Aksi |
|---|---|---|
| `create-xendit-invoice` | client request saat session accepted | Call Xendit Invoice API; update `payment_sessions` dengan invoice data; return URL |
| `xendit-webhook` | Xendit POST (callback) | Verify signature via `x-callback-token`; on `invoice.paid` → status='held'; on `disbursement.completed` → status='released' |
| `release-escrow` | client (requester konfirmasi selesai) | Validate session; call Xendit Disbursement; record `disbursement_id` |
| `refund-escrow` | admin atau auto-cancel | Xendit void/refund; status='refunded' |

### Fee Calculation Logic
Centralize di `src/lib/feeCalculator.ts` + SQL function:
- 0 – 500K IDR: **5%**
- 500K – 2M IDR: **3.5%**
- 2M+ IDR: **2.5%**

Helper menerima `amount - fee`. Platform retains `fee`.

### Escrow Flow
```
Requester bayar Invoice
  → invoice.paid webhook → payment_sessions.status = 'held'
Helper selesai → mark completed_by_helper
Requester konfirmasi → POST /release-escrow
  → Xendit Disbursement(amount - fee) ke helper payout_account
  → status = 'released' → prompt review kedua pihak
```

---

## Section 7 — Component Architecture Cleanup

### Split Large Files
| File | Baris | Split Jadi |
|---|---|---|
| `PaymentSettings.tsx` | 1,331 | `PaymentMethods`, `PayoutAccounts`, `EscrowList`, `TransactionHistory`, `FeeSettings`, `AdminPaymentTools` |
| `PrivateChat.tsx` | 1,382 | `PrivateChat` (shell), `ChatMessageList`, `ChatComposer`, `BidPanel`, `NegotiationCardInline` |
| `TimelineFeed.tsx` | 1,127 | `TimelineFeed`, `PostCard`, `PostComposer`, `ShareMenu` |
| `HelperRequesterFeed.tsx` | 1,019 | `Feed`, `FeedFilters`, `FeedCard`, `NegoTriggerButton` |
| `HelperRequesterSetup.tsx` | 858 | extract `skillCatalog.ts`; komponen jadi 200–300 baris |
| `GroupActivities.tsx` | 802 | `GroupActivityList`, `GroupActivityCard`, `GroupActivityForm`, `JoinDialog` |

### Yang Dihapus
- `src/components/Chat.tsx` — unused, replaced by `PrivateChat.tsx`
- Merge 3 negotiation hooks jadi satu `useNegotiation` dengan mode parameter
- Delete `SimpleNegotiation.tsx` dan `MultiBidderTest.tsx` setelah konsolidasi

### Shared Utilities Baru
- `src/lib/feeCalculator.ts`
- `src/lib/xenditClient.ts`
- `src/lib/modeStore.ts` (dual-role Zustand)
- `src/lib/queryKeys.ts`
- `src/data/skillCatalog.ts`
- `src/hooks/useBids.tsx`
- `src/hooks/useGroupActivities.tsx`
- `src/hooks/useIsAdmin.tsx`

---

## Section 8 — Implementation Sequence

### Phase 0 — Stop the Bleeding (prioritas keamanan, kerjakan dulu)
1. Hapus hardcoded Midtrans URL dari `PaymentButton.tsx` (disable payments sementara)
2. Ganti hardcoded admin code di `AgentDashboard.tsx` dengan role-based check
3. Rebrand "EduMatch" → "Symbiote" di `Header.tsx`
4. Pindahkan root SQL files ke `supabase/migrations/`

### Phase 1 — Data Foundation
5. Buat tabel baru: `bids`, `group_activity_participants`, `payout_accounts`, `group_chats`, `admin_audit_log`
6. Tambah kolom: `profiles.active_modes`, `role`, `skills`; `payment_sessions.xendit_*`
7. Konsolidasi `messages` + `private_messages`
8. Backfill scripts

### Phase 2 — MVP (dual-role marketplace works end-to-end)
9. Rewrite `Onboarding.tsx` (5-step wizard + skill tagging)
10. Tambah dual-role toggle (`Header`, `Dashboard`, `modeStore`)
11. Migrasi bids dari localStorage ke `bids` table (`PrivateChat`)
12. Migrasi group activities dari localStorage ke DB (`GroupActivities`)
13. Wire filters di `HelperMarketplace` dan `HelperRequesterFeed`
14. Xendit Invoice integration (edge fn + `PaymentButton` rewire)
15. Xendit webhook + escrow held status

### Phase 3 — v1.0 (helpers actually get paid)
16. `payout_accounts` UI di `PaymentSettings` yang sudah di-split
17. Disbursement edge fn + completion confirmation flow
18. Review prompt setelah release
19. Split `PaymentSettings.tsx` jadi 6 file
20. Real platform stats RPC untuk `Index.tsx`

### Phase 4 — v2.0 (polish & cleanup)
21. Split file besar lainnya (`PrivateChat`, `TimelineFeed`, `HelperRequesterFeed`)
22. Group chat untuk activities
23. Admin audit log UI
24. KTP verification
25. Delete dead code (`Chat.tsx`, dev-test pages)

---

## Section 9 — Verification Plan

| # | Skenario | Steps | Pass Criteria |
|---|---|---|---|
| V1 | Onboarding dengan skills | Register → 5-step wizard → simpan | `profiles.skills` jsonb terisi; redirect ke `/dashboard` |
| V2 | Dual-role display | Toggle Helper/Requester di header | Dashboard tabs berubah; URL param update; persists across reload |
| V3 | Helper post → Requester kontak → deal | Flow 2 | `study_sessions` row created dengan ids dan harga yang benar |
| V4 | Requester post → 3 bids → pilih winner | Flow 3 | 3 bids di DB `bids` table (bukan localStorage). Status winner = `accepted` |
| V5 | Browse → kontak → Xendit payment | Flow 4 | Xendit invoice URL terbuka; sandbox payment → `status='held'` |
| V6 | Group activity create + 2 joiners | Flow 5 | `group_activity_participants` punya 2 rows; `current_participants = 2`; visible di dua browser session |
| V7 | Escrow release | Helper done → Requester konfirmasi | Xendit disbursement dipanggil; `status='released'` |
| V8 | Admin gate | Non-admin buka `/agent` | Redirect ke `/`. Admin (role='admin') bisa masuk |
| V9 | Refresh persistence | Place bid → refresh tab | Bid masih ada (membuktikan DB, bukan localStorage) |
| V10 | Filter wiring | Filter Helpers kota=Bandung, skill=tukang | Query return hanya matching rows |
| V11 | Brand consistency | Grep "EduMatch" di `src/` | Zero results |
| V12 | Xendit webhook signature | Kirim invalid `x-callback-token` | 401 rejected; valid passes |

---

## Critical Files for Execution

### P0 (kerjakan sekarang):
- `src/components/PaymentButton.tsx` — line 41 hardcoded URL
- `src/pages/AgentDashboard.tsx` — line 46 hardcoded access code
- `src/components/Header.tsx` — brand "EduMatch"
- `src/components/GroupActivities.tsx` — localStorage only
- `src/components/PrivateChat.tsx` — bids di localStorage

### P1 (setelah DB schema):
- `src/pages/Onboarding.tsx` — 5-step wizard
- `src/pages/Dashboard.tsx` — dual-role toggle
- `src/pages/Profile.tsx` — dual-role sections
- `src/components/HelperRequesterFeed.tsx` — filter wiring
- `src/lib/negotiationStore.ts` — user filtering

### New Files:
- `supabase/migrations/2026XXXX_schema_v2.sql`
- `supabase/functions/create-xendit-invoice/index.ts`
- `supabase/functions/xendit-webhook/index.ts`
- `supabase/functions/release-escrow/index.ts`
- `src/data/skillCatalog.ts`
- `src/lib/feeCalculator.ts`
- `src/lib/modeStore.ts`
- `src/hooks/useBids.tsx`
- `src/hooks/useGroupActivities.tsx`
- `src/hooks/useIsAdmin.tsx`
