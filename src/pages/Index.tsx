import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Users, MessageSquare, Shield, ArrowRight,
  Handshake, TrendingUp, Activity, Loader2,
  Star, CheckCircle, Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatRupiah } from "@/lib/feeCalculator";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface PlatformStats {
  total_users: number;
  completed_sessions: number;
  total_activities: number;
  total_volume: number;
  total_bids: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Hook: usePlatformStats
// ─────────────────────────────────────────────────────────────────────────────

function usePlatformStats() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const fetch = async () => {
      try {
        const { data, error } = await supabase.rpc("get_platform_stats");
        if (error) throw error;
        if (!cancelled) setStats(data as PlatformStats);
      } catch (err) {
        console.warn("[usePlatformStats] gagal fetch, pakai fallback:", err);
        // Fallback minimal — tetap render halaman walau RPC gagal
        if (!cancelled) setStats(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetch();
    return () => { cancelled = true; };
  }, []);

  return { stats, loading };
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-component: AnimatedNumber
// ─────────────────────────────────────────────────────────────────────────────

function AnimatedNumber({ value, prefix = "", suffix = "" }: {
  value: number; prefix?: string; suffix?: string;
}) {
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    if (value === 0) return;
    const duration = 1200;
    const steps = 40;
    const increment = value / steps;
    let current = 0;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      current = Math.min(Math.round(increment * step), value);
      setDisplayed(current);
      if (step >= steps) clearInterval(timer);
    }, duration / steps);

    return () => clearInterval(timer);
  }, [value]);

  return (
    <span>
      {prefix}{displayed.toLocaleString("id-ID")}{suffix}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Feature cards data
// ─────────────────────────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: Handshake,
    title: "Skill Marketplace Lokal",
    description:
      "Temukan tukang, tutor, konsultan, dan freelancer di kotamu. Pasang tarif sendiri dalam Rupiah.",
    color: "text-violet-600",
    bg: "bg-violet-50",
  },
  {
    icon: Users,
    title: "Aktivitas Bersama",
    description:
      "Organisir hiking, sepeda, studi bareng, atau perjalanan. Bagi biaya secara transparan.",
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
  {
    icon: Shield,
    title: "Escrow Terlindungi",
    description:
      "Dana ditahan sampai pekerjaan selesai. Didukung Xendit — tidak ada risiko penipuan.",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  {
    icon: MessageSquare,
    title: "Negosiasi Built-in",
    description:
      "Chat, ajukan bid, dan sepakati harga langsung di platform. Multi-bidder, transparan.",
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Daftar & Atur Profil",
    desc: "Pilih jadi Helper, Requester, atau keduanya. Tambahkan skill dan tarif dalam hitungan menit.",
  },
  {
    step: "02",
    title: "Temukan atau Tawarkan",
    desc: "Browse marketplace, post aktivitas grup, atau terima bid dari orang yang butuh bantuanmu.",
  },
  {
    step: "03",
    title: "Deal & Bayar Aman",
    desc: "Sepakati harga via negosiasi, lalu bayar lewat Xendit escrow. Dana aman sampai selesai.",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────

const Index = () => {
  const { user, loading: authLoading } = useAuth();
  const { stats, loading: statsLoading } = usePlatformStats();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  // Stat cards config — fallback ke "–" jika data belum tersedia
  const statCards = [
    {
      id: "stat-users",
      icon: Users,
      color: "text-violet-600",
      bg: "bg-violet-50",
      value: stats?.total_users ?? 0,
      label: "Pengguna Terdaftar",
      suffix: "+",
    },
    {
      id: "stat-sessions",
      icon: CheckCircle,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
      value: stats?.completed_sessions ?? 0,
      label: "Transaksi Selesai",
      suffix: "+",
    },
    {
      id: "stat-activities",
      icon: Activity,
      color: "text-blue-600",
      bg: "bg-blue-50",
      value: stats?.total_activities ?? 0,
      label: "Aktivitas Grup",
      suffix: "+",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/30">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header className="container mx-auto px-4 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Zap className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold text-primary">Symbiote</span>
          <Badge variant="secondary" className="text-xs">Beta</Badge>
        </div>
        <Button asChild id="header-cta-btn">
          <a href="/auth">Mulai Sekarang</a>
        </Button>
      </header>

      {/* ── Hero ───────────────────────────────────────────────────────── */}
      <section className="container mx-auto px-4 pt-16 pb-20 text-center">
        <div className="max-w-4xl mx-auto">
          <Badge className="mb-6 bg-primary/10 text-primary border-primary/20 hover:bg-primary/10">
            🇮🇩 Platform kolaborasi skill lokal Indonesia
          </Badge>
          <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary via-primary to-primary/60 bg-clip-text text-transparent leading-tight">
            Bantu & Dibantu,<br />Tumbuh Bersama
          </h1>
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
            Symbiote menghubungkan orang yang punya skill dengan yang butuh bantuan —
            dari tukang, tutor, hingga teman jalan-jalan. Pembayaran escrow, negosiasi transparan.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="text-base px-8" asChild id="hero-primary-btn">
              <a href="/auth">
                Gabung Symbiote
                <ArrowRight className="ml-2 h-5 w-5" />
              </a>
            </Button>
            <Button size="lg" variant="outline" className="text-base px-8" asChild id="hero-secondary-btn">
              <a href="/auth">Saya mau jadi Helper</a>
            </Button>
          </div>
        </div>
      </section>

      {/* ── Live Stats ─────────────────────────────────────────────────── */}
      <section className="bg-card border-y" id="stats-section">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {statCards.map((s) => (
              <div key={s.id} id={s.id} className="text-center">
                <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl ${s.bg} mb-4`}>
                  <s.icon className={`h-6 w-6 ${s.color}`} />
                </div>
                <div className={`text-4xl font-bold mb-1 ${s.color}`}>
                  {statsLoading ? (
                    <Loader2 className="h-8 w-8 animate-spin mx-auto" />
                  ) : stats ? (
                    <AnimatedNumber value={s.value} suffix={s.suffix} />
                  ) : (
                    "—"
                  )}
                </div>
                <p className="text-muted-foreground font-medium">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Volume transaksi — hanya tampil jika ada data */}
          {stats && stats.total_volume > 0 && (
            <div className="mt-8 text-center border-t pt-8">
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <TrendingUp className="h-5 w-5 text-emerald-600" />
                <span className="text-sm">
                  Total volume transaksi selesai:{" "}
                  <span className="font-bold text-emerald-600 text-base">
                    {formatRupiah(stats.total_volume)}
                  </span>
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── Features ───────────────────────────────────────────────────── */}
      <section className="container mx-auto px-4 py-20" id="features-section">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold mb-4">Kenapa Symbiote?</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Satu platform untuk semua kebutuhan kolaborasi — dari bayar tukang sampai cari teman hiking.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((f) => (
            <Card key={f.title} className="hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
              <CardHeader className="pb-3">
                <div className={`inline-flex items-center justify-center w-11 h-11 rounded-xl ${f.bg} mb-3`}>
                  <f.icon className={`h-5 w-5 ${f.color}`} />
                </div>
                <CardTitle className="text-base">{f.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* ── How it works ───────────────────────────────────────────────── */}
      <section className="bg-muted/40 border-y" id="how-it-works-section">
        <div className="container mx-auto px-4 py-20">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold mb-4">Cara Kerja</h2>
            <p className="text-muted-foreground">Mulai dalam 3 langkah mudah</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {HOW_IT_WORKS.map((step) => (
              <div key={step.step} className="text-center">
                <div className="text-5xl font-black text-primary/15 mb-3">{step.step}</div>
                <h3 className="font-semibold text-lg mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ────────────────────────────────────────────────────────── */}
      <section className="container mx-auto px-4 py-20 text-center" id="cta-section">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold mb-4">Siap Memulai?</h2>
          <p className="text-muted-foreground mb-8">
            Bergabung dengan komunitas Symbiote — bantu orang lain, atau dapatkan bantuan yang kamu butuhkan.
          </p>
          <div className="flex items-center justify-center gap-1 mb-8">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="h-5 w-5 fill-yellow-400 text-yellow-400" />
            ))}
            <span className="ml-2 text-sm text-muted-foreground">Gratis untuk bergabung</span>
          </div>
          <Button size="lg" className="text-base px-10" asChild id="cta-final-btn">
            <a href="/auth">
              Daftar Gratis
              <ArrowRight className="ml-2 h-5 w-5" />
            </a>
          </Button>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <footer className="border-t bg-card">
        <div className="container mx-auto px-4 py-8 text-center text-muted-foreground text-sm">
          <p>© 2026 Symbiote. All rights reserved.</p>
          <p className="mt-1">Platform kolaborasi skill & aktivitas lokal Indonesia 🇮🇩</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
