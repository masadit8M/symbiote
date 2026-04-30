/**
 * Shared fee calculator — satu-satunya sumber kebenaran untuk fee logic.
 * Digunakan di PaymentButton, AgentDashboard, dan edge functions.
 *
 * Tier:
 *   0 – 500.000 IDR   → 5%
 *   500.001 – 2.000.000 IDR → 3.5%
 *   2.000.001+ IDR    → 2.5%
 */

export type FeeResult = {
    sessionFee: number;   // biaya asli yang disepakati
    platformFee: number;  // yang diambil platform (dibulatkan ke bawah)
    helperReceives: number; // yang diterima helper/penyedia jasa
    feePercent: number;   // persentase yang dipakai
};

/**
 * Hitung platform fee berdasarkan jumlah transaksi.
 * @param amount - Jumlah yang disepakati (IDR)
 */
export function calculateFee(amount: number): FeeResult {
    let feePercent: number;

    if (amount <= 500_000) {
        feePercent = 5;
    } else if (amount <= 2_000_000) {
        feePercent = 3.5;
    } else {
        feePercent = 2.5;
    }

    const platformFee = Math.floor(amount * (feePercent / 100));
    const helperReceives = amount - platformFee;

    return {
        sessionFee: amount,
        platformFee,
        helperReceives,
        feePercent,
    };
}

/**
 * Format angka ke format Rupiah Indonesia.
 * Contoh: 150000 → "Rp 150.000"
 */
export function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}
