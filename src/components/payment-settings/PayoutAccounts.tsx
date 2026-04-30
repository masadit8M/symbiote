import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  CreditCard, Wallet, Plus, Edit, Trash2, CheckCircle,
  Eye, EyeOff,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface PaymentAccount {
  id: string;
  type: string;
  account_number: string;
  account_name: string;
  bank_name?: string;
  is_primary: boolean;
  is_verified: boolean;
}

const ACCOUNT_LABELS: Record<string, string> = {
  bank_transfer: 'Bank Transfer',
  gopay: 'GoPay',
  ovo: 'OVO',
  dana: 'DANA',
  shopeepay: 'ShopeePay',
};

const SUPPORTED_BANKS = [
  'BCA', 'BNI', 'Mandiri', 'Permata', 'BRI',
  'CIMB Niaga', 'Maybank', 'Danamon', 'BTN',
  'OCBC NISP', 'Sinarmas', 'BTPN', 'Panin',
  'HSBC', 'UOB', 'Bank Jago',
];

const INITIAL_FORM = {
  type: '', account_number: '', account_name: '', bank_name: '', password: '',
};

export function PayoutAccounts() {
  const { user } = useAuth();
  const { profile, refreshProfile } = useProfile();
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<PaymentAccount[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<PaymentAccount | null>(null);
  const [form, setForm] = useState({ ...INITIAL_FORM });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Load from profile (primary account stored there)
    if (profile?.payment_account_type) {
      setAccounts([{
        id: '1',
        type: profile.payment_account_type,
        account_number: profile.payment_account_number || '',
        account_name: profile.payment_account_name || '',
        is_primary: true,
        is_verified: true,
      }]);
    }
  }, [profile]);

  const openAdd = () => {
    setEditingAccount(null);
    setForm({ ...INITIAL_FORM });
    setShowModal(true);
  };

  const openEdit = (account: PaymentAccount) => {
    setEditingAccount(account);
    setForm({
      type: account.type,
      account_number: account.account_number,
      account_name: account.account_name,
      bank_name: account.bank_name ?? '',
      password: '',
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingAccount(null);
    setForm({ ...INITIAL_FORM });
  };

  const handleSave = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          payment_account_type: form.type,
          payment_account_number: form.account_number,
          payment_account_name: form.account_name,
        })
        .eq('user_id', user.id);
      if (error) throw error;
      toast({ title: '✅ Tersimpan', description: 'Akun pembayaran diperbarui.' });
      closeModal();
      await refreshProfile();
    } catch (err) {
      console.error('[PayoutAccounts] save error:', err);
      toast({ title: 'Error', description: 'Gagal menyimpan akun.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const canSave = form.type && form.account_number && form.account_name;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Akun Pembayaran
          </CardTitle>
          <CardDescription>
            Kelola akun pembayaran untuk menerima dana dari pengguna lain
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {accounts.length > 0 ? (
            <div className="space-y-3">
              {accounts.map(acc => (
                <div key={acc.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <CreditCard className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{ACCOUNT_LABELS[acc.type] ?? acc.type}</span>
                        {acc.is_primary && (
                          <Badge variant="secondary" className="text-xs">Utama</Badge>
                        )}
                        {acc.is_verified && (
                          <Badge className="bg-green-100 text-green-800 text-xs">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Terverifikasi
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {acc.account_name} • {acc.account_number}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEdit(acc)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Wallet className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
              <p className="text-muted-foreground text-sm">Belum ada akun pembayaran</p>
            </div>
          )}

          <Button
            id="add-payment-account-btn"
            className="w-full"
            onClick={openAdd}
            disabled={accounts.length >= 3}
          >
            <Plus className="h-4 w-4 mr-2" />
            Tambah Akun Pembayaran
          </Button>
        </CardContent>
      </Card>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg max-w-md w-full shadow-xl">
            <div className="p-6 space-y-5">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">
                  {editingAccount ? 'Edit Akun Pembayaran' : 'Tambah Akun Pembayaran'}
                </h2>
                <Button variant="ghost" size="sm" onClick={closeModal}>✕</Button>
              </div>

              <div className="space-y-4">
                {/* Account type */}
                <div>
                  <Label htmlFor="modal-account-type">Tipe Akun</Label>
                  <Select
                    value={form.type}
                    onValueChange={v => setForm(prev => ({ ...prev, type: v }))}
                  >
                    <SelectTrigger id="modal-account-type">
                      <SelectValue placeholder="Pilih tipe akun" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                      <SelectItem value="gopay">GoPay</SelectItem>
                      <SelectItem value="ovo">OVO</SelectItem>
                      <SelectItem value="dana">DANA</SelectItem>
                      <SelectItem value="shopeepay">ShopeePay</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Bank name (only for bank transfer) */}
                {form.type === 'bank_transfer' && (
                  <div>
                    <Label htmlFor="modal-bank-name">Nama Bank</Label>
                    <Select
                      value={form.bank_name}
                      onValueChange={v => setForm(prev => ({ ...prev, bank_name: v }))}
                    >
                      <SelectTrigger id="modal-bank-name">
                        <SelectValue placeholder="Pilih bank" />
                      </SelectTrigger>
                      <SelectContent>
                        {SUPPORTED_BANKS.map(b => (
                          <SelectItem key={b} value={b}>{b}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground mt-1">
                      Hanya bank berikut yang didukung untuk pembayaran dan pencairan.
                    </p>
                  </div>
                )}

                {/* Account number */}
                <div>
                  <Label htmlFor="modal-account-number">Nomor Akun</Label>
                  <Input
                    id="modal-account-number"
                    value={form.account_number}
                    onChange={e => setForm(prev => ({ ...prev, account_number: e.target.value }))}
                    placeholder="Nomor rekening atau nomor HP"
                  />
                </div>

                {/* Account name */}
                <div>
                  <Label htmlFor="modal-account-name">Nama Pemilik Akun</Label>
                  <Input
                    id="modal-account-name"
                    value={form.account_name}
                    onChange={e => setForm(prev => ({ ...prev, account_name: e.target.value }))}
                    placeholder="Nama sesuai rekening/akun"
                  />
                </div>

                {/* Password */}
                <div>
                  <Label htmlFor="modal-password">Password (verifikasi)</Label>
                  <div className="relative">
                    <Input
                      id="modal-password"
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={e => setForm(prev => ({ ...prev, password: e.target.value }))}
                      placeholder="Masukkan password kamu"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowPassword(p => !p)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <Button variant="outline" className="flex-1" onClick={closeModal}>
                    Batal
                  </Button>
                  <Button
                    id="save-payment-account-btn"
                    className="flex-1"
                    disabled={loading || !canSave}
                    onClick={handleSave}
                  >
                    {loading ? 'Menyimpan...' : 'Simpan Akun'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
