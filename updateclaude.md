# Symbiote — Handoff Document for Claude Code

> Baca file ini sebelum melanjutkan pengerjaan. Berisi status terkini implementasi
> beserta langkah berikutnya yang harus dikerjakan.

---

## Referensi Dokumen Utama

| Dokumen | Path | Isi |
|---|---|---|
| **PRD lengkap** | `C:\Users\lenovo\.claude\plans\ok-buatkan-plan-lanjutan-iterative-nebula.md` | 9 sections: vision, user flows, files to revise, DB schema, payment Xendit, cleanup, urutan eksekusi |
| **Memory project** | `C:\Users\lenovo\.claude\projects\c--Users-lenovo-Desktop-symbiote\memory\` | Context, critical bugs |

---

## Status Implementasi per 2026-04-26

### ✅ Phase 0 — Security Fixes (SELESAI)

| File | Perubahan |
|---|---|
| `supabase/migrations/20260426000000_phase0_admin_role.sql` | Tambah `profiles.role`, tabel `admin_users`, trigger prevent role escalation, set `masaditfb@gmail.com` sebagai admin |
| `src/hooks/useIsAdmin.tsx` | Hook baru — baca role dari DB (bukan hardcoded) |
| `src/pages/AgentDashboard.tsx` | Diperbaiki — hardcoded `AGENT_ACCESS_CODE = 'SYMBIOTE2024'` sudah direvisi |
| `src/components/Header.tsx` | Brand "EduMatch" → "Symbiote" sudah diperbaiki |
| `src/components/PaymentButton.tsx` | Hardcoded Midtrans URL sudah dihapus/direvisi |
| `src/lib/feeCalculator.ts` | **File baru** — shared fee calculator (5% / 3.5% / 2.5% tiered) |

### ✅ Phase 1 — Data Foundation (SELESAI)

Migration: `supabase/migrations/20260426010000_phase1_schema_v2.sql`

Yang sudah dibuat:
- `profiles.active_modes TEXT[]` — dual-role context
- `profiles.skills JSONB` — structured skill list
- Tabel `bids` — bids persistent di DB (bukan localStorage), RLS lengkap, trigger `updated_at`
- Tabel `group_activity_participants` — join activity, trigger auto-update `current_participants`
- Tabel `payout_accounts` — akun bank/ewallet helper
- Tabel `group_chats` + `group_chat_messages` — chat per activity
- Tabel `admin_audit_log` + function `log_admin_action()` (SECURITY DEFINER)
- Backfill `active_modes` untuk user yang sudah punya `expertise_areas`

Migration: `supabase/migrations/20260426030000_profiles_user_type.sql`
- `profiles.user_type` — `'student'` | `'general'`
- `profiles.location` — kota/area user (semua user type)

Migration: `supabase/migrations/20260426020000_phase3_payment_sessions.sql`
- Tabel `payment_sessions` (lengkap dengan Xendit fields + status escrow)
- Tabel `transaction_history`
- Tabel `group_activities` (via `CREATE TABLE IF NOT EXISTS` — aman jika sudah ada)
- Constraint `UNIQUE(activity_id, user_id)` pada `group_activity_participants`

### 🔄 Phase 2 — MVP (BELUM DIKERJAKAN — LANJUTKAN DI SINI)

Ini yang harus dikerjakan berikutnya, berdasarkan PRD:

---

## Langkah Berikutnya (Phase 2 — MVP)

Urutan pengerjaan:

### 2.1 — Update `src/integrations/supabase/types.ts`
Tambahkan TypeScript types untuk semua tabel baru:
- `bids`
- `group_activity_participants`
- `payout_accounts`
- `group_chats` + `group_chat_messages`
- `admin_audit_log`
- `payment_sessions` (update dengan kolom Xendit baru)
- `transaction_history`
- Tambah kolom baru ke `profiles` type: `active_modes`, `skills`, `role`, `user_type`, `location`

### 2.2 — Rewrite `src/pages/Onboarding.tsx`
Dari: hanya pilih universitas (137 baris)
Jadi: 5-step wizard

```
Step 1: Info dasar — nama, HP, kota (pakai src/data/indonesianCities.ts), user_type (student/general)
Step 2: Role intent — toggle Helper / Requester / Keduanya → isi profiles.active_modes
Step 3: Skill tagging — pilih dari skill catalog (extract dari HelperRequesterSetup.tsx), set harga + price_type per skill → isi profiles.skills
Step 4: Need tagging — kategori yang mungkin diminta (opsional)
Step 5: Selesai → update profiles → redirect ke /dashboard
```

Reuse: skill categories dari `src/components/HelperRequesterSetup.tsx` (858 baris) — extract ke `src/data/skillCatalog.ts`

### 2.3 — Buat `src/data/skillCatalog.ts`
Extract dari `HelperRequesterSetup.tsx` (line ~100-300), berisi:
- 5 kategori: Craftsman, Cleaning, Education, Freelance, Formal
- 30+ skill per kategori dengan label Indonesia
- Export sebagai array yang bisa digunakan di Onboarding + Profile + HelperMarketplace

### 2.4 — Buat `src/lib/modeStore.ts`
Zustand store untuk dual-role toggle:
```typescript
interface ModeStore {
  activeMode: 'helper' | 'requester'
  setMode: (mode: 'helper' | 'requester') => void
}
// persist ke localStorage + URL param ?mode=helper
```

### 2.5 — Update `src/pages/Dashboard.tsx`
Tambahkan Helper/Requester toggle menggunakan `modeStore`:
- Helper Mode tabs: feed post masuk, my offers, earnings
- Requester Mode tabs: my requests, browse helpers, payments
- Toggle di bagian atas dashboard (setelah header)

### 2.6 — Wire filters di `src/components/HelperRequesterFeed.tsx`
Filter UI sudah ada tapi tidak terhubung. Sambungkan ke React Query:
- Filter skill → query `timeline_posts` where subject matches
- Filter kota → filter by `location` field
- Filter harga → `price >= min AND price <= max`
- Filter tipe post (helper_available / requester_needs_help)

### 2.7 — Migrasi bids dari localStorage ke DB di `src/components/PrivateChat.tsx`
- Ganti semua `localStorage.setItem('bidMessages', ...)` dengan insert ke tabel `bids`
- Ganti semua `localStorage.getItem('bidMessages')` dengan query dari `bids`
- Subscribe via Supabase Realtime channel `bids:post_id=eq.{id}`
- Buat hook `src/hooks/useBids.tsx` untuk encapsulate logic ini

### 2.8 — Migrasi group activities dari localStorage ke DB di `src/components/GroupActivities.tsx`
- Ganti semua `localStorage.getItem/setItem('group_activities_data')` dengan Supabase queries
- Buat hook `src/hooks/useGroupActivities.tsx`
- Join `group_activity_participants` untuk tampilkan peserta
- Real-time updates via Supabase Realtime

### 2.9 — Xendit Invoice Integration
Buat edge function `supabase/functions/create-xendit-invoice/index.ts`:
```
Input: session_id, payer_name, payer_email, amount, description
Action: Call Xendit Invoice API → simpan xendit_invoice_id + xendit_invoice_url ke payment_sessions
Output: { invoice_url }
```

Update `src/components/PaymentButton.tsx`:
- Ganti hardcoded URL dengan call ke `create-xendit-invoice`
- Tampilkan loading state saat menunggu invoice URL
- Redirect ke `invoice_url` yang diterima

### 2.10 — Xendit Webhook
Buat edge function `supabase/functions/xendit-webhook/index.ts`:
```
Verify x-callback-token header
on invoice.paid → UPDATE payment_sessions SET status='funded', funded_at=NOW()
on disbursement.completed → UPDATE payment_sessions SET status='released', released_at=NOW()
```
Note: Tambahkan ke `supabase/config.toml` dengan `verify_jwt = false`

---

## Catatan Penting / Gotchas

### Duplikasi migration yang perlu diperhatikan
`group_activities` tabel sudah ada di migration lama `20250726000000_create_group_activities_table.sql`.
Migration baru `20260426020000_phase3_payment_sessions.sql` menggunakan `CREATE TABLE IF NOT EXISTS` jadi aman, tapi pastikan kolom yang dibutuhkan (`fee`, `is_paid`, `join_deadline`) sudah ada di tabel existing atau tambahkan via `ALTER TABLE`.

### Kolom yang mungkin belum ada di `group_activities` lama
Cek apakah kolom ini ada: `fee`, `is_paid`, `join_deadline`. Jika belum, tambahkan migration:
```sql
ALTER TABLE public.group_activities
  ADD COLUMN IF NOT EXISTS fee NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_paid BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS join_deadline TIMESTAMPTZ;
```

### `payment_sessions` sudah ada dari migration lama
`20250727000003_create_payment_sessions_simple.sql` sudah buat tabel `payment_sessions`.
Migration baru `20260426010000` menambahkan kolom Xendit, dan `20260426020000` membuat ulang dengan `CREATE TABLE IF NOT EXISTS` (aman, tidak akan duplikat tabel).

### Urutan commit yang disarankan
Jangan push semua sekaligus. Commit per phase setelah tested:
1. Phase 0 files (security fixes)
2. Phase 1 migrations
3. Phase 2 changes (per sub-task)

---

## File yang Belum Dikerjakan (Phase 2+)

### Harus dibuat (baru):
- `src/data/skillCatalog.ts`
- `src/lib/modeStore.ts`
- `src/hooks/useBids.tsx`
- `src/hooks/useGroupActivities.tsx`
- `supabase/functions/create-xendit-invoice/index.ts`
- `supabase/functions/xendit-webhook/index.ts`
- `supabase/functions/release-escrow/index.ts`

### Harus direvisi (sudah ada, perlu update):
- `src/integrations/supabase/types.ts` — tambah types tabel baru
- `src/pages/Onboarding.tsx` — rewrite jadi 5-step wizard
- `src/pages/Dashboard.tsx` — tambah mode toggle
- `src/components/PrivateChat.tsx` — bids ke DB
- `src/components/GroupActivities.tsx` — activities ke DB
- `src/components/HelperRequesterFeed.tsx` — wire filters

### Phase 3+ (belum saatnya):
- Split `PaymentSettings.tsx` jadi 6 file
- Split `PrivateChat.tsx`, `TimelineFeed.tsx`, `HelperRequesterFeed.tsx`
- Payout accounts UI
- Group chat UI
- Reviews after completion
- Platform stats RPC
- Delete dead code (`Chat.tsx`, `SimpleNegotiation.tsx`, `MultiBidderTest.tsx`)

---

## Xendit API Quick Reference

```
Base URL: https://api.xendit.co
Auth: Basic (secret_key sebagai username, password kosong)

Create Invoice:
POST /v2/invoices
Body: {
  "external_id": "session_{uuid}",
  "amount": 150000,
  "description": "Konsultasi Skripsi - Budi",
  "currency": "IDR",
  "customer": { "given_names": "...", "email": "..." },
  "success_redirect_url": "https://yourapp.com/payment/success",
  "failure_redirect_url": "https://yourapp.com/payment/failed"
}
Response: { "id", "invoice_url", "status", ... }

Disbursement:
POST /v2/disbursements
Body: {
  "reference_id": "disburse_{uuid}",
  "currency": "IDR",
  "channel_code": "BCA",
  "channel_properties": { "account_number": "...", "account_holder_name": "..." },
  "amount": 142500,
  "description": "Pembayaran jasa - Sesi #123"
}

Webhook verification:
Header x-callback-token harus match XENDIT_WEBHOOK_TOKEN env var
```

---

## Environment Variables yang Dibutuhkan (Supabase Edge Functions)

```
XENDIT_SECRET_KEY=xnd_production_...   # atau xnd_development_... untuk sandbox
XENDIT_WEBHOOK_TOKEN=...               # dari Xendit dashboard > Webhook settings
```

Set via: Supabase Dashboard → Project Settings → Edge Functions → Secrets

---

*File ini dibuat 2026-04-26 sebagai handoff document antar sesi Claude Code.*
*Update file ini setiap kali menyelesaikan sub-task agar sesi berikutnya selalu akurat.*
