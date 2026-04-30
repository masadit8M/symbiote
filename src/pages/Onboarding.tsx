import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowRight, ArrowLeft, CheckCircle, MapPin,
  Handshake, HelpCircle, User, Zap, Star,
  GraduationCap, Briefcase,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import UniversityMapPicker from "@/components/UniversityMapPicker";
import { useModeStore } from "@/lib/modeStore";

// ── Konstanta ────────────────────────────────────────────────────────────────

const TOTAL_STEPS = 5;

const SKILL_OPTIONS = [
  "Matematika", "Fisika", "Kimia", "Biologi", "Pemrograman",
  "Desain Grafis", "Penulisan", "Bahasa Inggris", "Akuntansi",
  "Statistik", "Ekonomi", "Hukum", "Kedokteran", "Psikologi",
  "Fotografi", "Videografi", "Marketing", "Manajemen",
];

// ── Progress Bar ──────────────────────────────────────────────────────────────

function ProgressBar({ current, total }: { current: number; total: number }) {
  return (
    <div className="w-full space-y-2">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Langkah {current} dari {total}</span>
        <span>{Math.round((current / total) * 100)}%</span>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-primary rounded-full transition-all duration-500"
          style={{ width: `${(current / total) * 100}%` }}
        />
      </div>
    </div>
  );
}

// ── Step 1: Selamat Datang + Pilih Peran ─────────────────────────────────────

function StepWelcome({
  role, setRole, onNext,
}: {
  role: "helper" | "requester" | null;
  setRole: (r: "helper" | "requester") => void;
  onNext: () => void;
}) {
  return (
    <div className="space-y-8">
      <div className="text-center space-y-2">
        <div className="text-5xl mb-4">👋</div>
        <h2 className="text-2xl font-bold">Selamat Datang di Symbiote!</h2>
        <p className="text-muted-foreground">
          Platform kolaborasi antar mahasiswa. Mulai dengan memilih peran utamamu.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Helper */}
        <button
          onClick={() => setRole("helper")}
          className={`p-6 rounded-2xl border-2 text-left transition-all duration-200 hover:scale-[1.02] ${
            role === "helper"
              ? "border-primary bg-primary/5 shadow-lg"
              : "border-border hover:border-primary/50"
          }`}
        >
          <Handshake className={`h-10 w-10 mb-3 ${role === "helper" ? "text-primary" : "text-muted-foreground"}`} />
          <h3 className="font-bold text-lg mb-1">Helper</h3>
          <p className="text-sm text-muted-foreground">
            Aku ingin menawarkan keahlianku — ngajar, ngerjain tugas, atau bantu kegiatan teman.
          </p>
          {role === "helper" && (
            <div className="mt-3 flex items-center gap-1 text-primary text-sm font-medium">
              <CheckCircle className="h-4 w-4" /> Dipilih
            </div>
          )}
        </button>

        {/* Requester */}
        <button
          onClick={() => setRole("requester")}
          className={`p-6 rounded-2xl border-2 text-left transition-all duration-200 hover:scale-[1.02] ${
            role === "requester"
              ? "border-blue-500 bg-blue-500/5 shadow-lg"
              : "border-border hover:border-blue-500/50"
          }`}
        >
          <HelpCircle className={`h-10 w-10 mb-3 ${role === "requester" ? "text-blue-500" : "text-muted-foreground"}`} />
          <h3 className="font-bold text-lg mb-1">Requester</h3>
          <p className="text-sm text-muted-foreground">
            Aku butuh bantuan — mau cari tutor, teman belajar, atau jasa dari teman kampus.
          </p>
          {role === "requester" && (
            <div className="mt-3 flex items-center gap-1 text-blue-500 text-sm font-medium">
              <CheckCircle className="h-4 w-4" /> Dipilih
            </div>
          )}
        </button>
      </div>

      <p className="text-xs text-center text-muted-foreground">
        Tenang, kamu bisa ganti peran kapanpun dari dashboard.
      </p>

      <Button onClick={onNext} disabled={!role} className="w-full" size="lg">
        Lanjut <ArrowRight className="ml-2 h-4 w-4" />
      </Button>
    </div>
  );
}

// ── Step 2: Data Diri ─────────────────────────────────────────────────────────

function StepProfile({
  data, setData, onNext, onBack,
}: {
  data: { fullName: string; bio: string; phone: string };
  setData: (d: any) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const valid = data.fullName.trim().length >= 2;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-primary/10 rounded-lg">
          <User className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h2 className="text-xl font-bold">Data Diri</h2>
          <p className="text-sm text-muted-foreground">Bagikan sedikit tentang dirimu</p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <Label htmlFor="fullName">Nama Lengkap *</Label>
          <Input
            id="fullName"
            placeholder="Nama lengkap kamu"
            value={data.fullName}
            onChange={e => setData({ ...data, fullName: e.target.value })}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="bio">Bio Singkat</Label>
          <Textarea
            id="bio"
            placeholder="Ceritakan sedikit tentang dirimu, jurusan, atau minat kamu..."
            value={data.bio}
            onChange={e => setData({ ...data, bio: e.target.value })}
            className="mt-1 resize-none"
            rows={3}
            maxLength={200}
          />
          <p className="text-xs text-muted-foreground text-right mt-1">
            {data.bio.length}/200
          </p>
        </div>

        <div>
          <Label htmlFor="phone">Nomor WhatsApp <span className="text-muted-foreground">(opsional)</span></Label>
          <Input
            id="phone"
            placeholder="08xxxxxxxxxx"
            value={data.phone}
            onChange={e => setData({ ...data, phone: e.target.value })}
            className="mt-1"
            type="tel"
          />
        </div>
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1">
          <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
        </Button>
        <Button onClick={onNext} disabled={!valid} className="flex-1">
          Lanjut <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ── Step 3: Lokasi & Komunitas (dual-path) ───────────────────────────────────

type UserType = 'student' | 'general';

function StepLocation({
  userType, setUserType,
  university, setUniversity,
  location, setLocation,
  onNext, onBack,
}: {
  userType: UserType | null;
  setUserType: (t: UserType) => void;
  university: string;
  setUniversity: (u: string) => void;
  location: string;
  setLocation: (l: string) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const CITIES = [
    'Jakarta', 'Surabaya', 'Bandung', 'Medan', 'Semarang',
    'Makassar', 'Palembang', 'Tangerang', 'Depok', 'Bekasi',
    'Yogyakarta', 'Malang', 'Bogor', 'Batam', 'Pekanbaru',
    'Balikpapan', 'Denpasar', 'Samarinda', 'Banjarmasin', 'Padang',
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-green-500/10 rounded-lg">
          <MapPin className="h-5 w-5 text-green-500" />
        </div>
        <div>
          <h2 className="text-xl font-bold">Lokasi & Komunitas</h2>
          <p className="text-sm text-muted-foreground">Kamu berasal dari kalangan mana?</p>
        </div>
      </div>

      {/* Pilihan tipe user */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => setUserType('student')}
          className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${
            userType === 'student'
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary/40'
          }`}
        >
          <GraduationCap className={`h-7 w-7 mb-2 ${
            userType === 'student' ? 'text-primary' : 'text-muted-foreground'
          }`} />
          <p className="font-semibold text-sm">Mahasiswa / Pelajar</p>
          <p className="text-xs text-muted-foreground mt-0.5">Punya kampus tertentu</p>
        </button>

        <button
          onClick={() => setUserType('general')}
          className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${
            userType === 'general'
              ? 'border-blue-500 bg-blue-500/5'
              : 'border-border hover:border-blue-400/40'
          }`}
        >
          <Briefcase className={`h-7 w-7 mb-2 ${
            userType === 'general' ? 'text-blue-500' : 'text-muted-foreground'
          }`} />
          <p className="font-semibold text-sm">Profesional / Umum</p>
          <p className="text-xs text-muted-foreground mt-0.5">Freelancer, masyarakat umum</p>
        </button>
      </div>

      {/* Form sesuai pilihan */}
      {userType === 'student' && (
        <div className="space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <Label>Universitas</Label>
          <UniversityMapPicker
            selectedUniversity={university}
            onUniversitySelect={setUniversity}
          />
          {university && (
            <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
              <CheckCircle className="h-4 w-4 flex-shrink-0" />
              <span className="font-medium">{university}</span>
            </div>
          )}
          <div className="mt-2">
            <Label>Kota <span className="text-muted-foreground">(opsional)</span></Label>
            <Input
              placeholder="Kota tempat tinggal / kuliah"
              value={location}
              onChange={e => setLocation(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>
      )}

      {userType === 'general' && (
        <div className="space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <Label>Kota / Area</Label>
          <Input
            placeholder="Ketik nama kotamu..."
            value={location}
            onChange={e => setLocation(e.target.value)}
            list="city-list"
            className="mt-1"
          />
          <datalist id="city-list">
            {CITIES.map(c => <option key={c} value={c} />)}
          </datalist>
          {location && (
            <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
              <CheckCircle className="h-4 w-4 flex-shrink-0" />
              <span className="font-medium">{location}</span>
            </div>
          )}
        </div>
      )}

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1">
          <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
        </Button>
        <Button onClick={onNext} disabled={!userType} className="flex-1">
          {(userType === 'student' ? university : location)
            ? 'Lanjut' : 'Lewati'}{' '}
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ── Step 4: Skills ────────────────────────────────────────────────────────────

function StepSkills({
  role, skills, setSkills, onNext, onBack,
}: {
  role: "helper" | "requester" | null;
  skills: string[];
  setSkills: (s: string[]) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const toggle = (skill: string) => {
    setSkills(
      skills.includes(skill)
        ? skills.filter(s => s !== skill)
        : [...skills, skill]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-yellow-500/10 rounded-lg">
          <Zap className="h-5 w-5 text-yellow-500" />
        </div>
        <div>
          <h2 className="text-xl font-bold">
            {role === "helper" ? "Keahlianmu" : "Apa yang kamu butuhkan?"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {role === "helper"
              ? "Pilih bidang yang bisa kamu bantu"
              : "Pilih bidang yang kamu cari bantuannya"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {SKILL_OPTIONS.map(skill => (
          <button
            key={skill}
            onClick={() => toggle(skill)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all duration-150 ${
              skills.includes(skill)
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background border-border hover:border-primary/50 text-muted-foreground hover:text-foreground"
            }`}
          >
            {skill}
          </button>
        ))}
      </div>

      {skills.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {skills.length} dipilih: {skills.join(", ")}
        </p>
      )}

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1">
          <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
        </Button>
        <Button onClick={onNext} className="flex-1">
          {skills.length > 0 ? "Lanjut" : "Lewati"} <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ── Step 5: Selesai ───────────────────────────────────────────────────────────

function StepDone({
  role, fullName, onFinish, loading,
}: {
  role: "helper" | "requester" | null;
  fullName: string;
  onFinish: () => void;
  loading: boolean;
}) {
  return (
    <div className="space-y-8 text-center">
      <div className="space-y-4">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-100 mx-auto">
          <Star className="h-10 w-10 text-green-600 fill-green-600" />
        </div>
        <h2 className="text-2xl font-bold">
          Semua siap, {fullName.split(" ")[0]}! 🎉
        </h2>
        <p className="text-muted-foreground">
          Profilmu sudah dibuat. Kamu terdaftar sebagai{" "}
          <strong>{role === "helper" ? "Helper" : "Requester"}</strong>.
          Mulai jelajahi Symbiote!
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
        {[
          { emoji: "🔍", text: "Cari postingan bantuan di Feed" },
          { emoji: "💬", text: "Chat & negosiasi langsung" },
          { emoji: "🤝", text: "Bergabung ke aktivitas grup" },
          { emoji: "💰", text: "Bayar aman via escrow Xendit" },
        ].map(item => (
          <div key={item.text} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg text-sm">
            <span className="text-xl">{item.emoji}</span>
            <span>{item.text}</span>
          </div>
        ))}
      </div>

      <Button onClick={onFinish} disabled={loading} size="lg" className="w-full">
        {loading ? "Menyimpan..." : "Mulai Jelajahi Symbiote →"}
      </Button>
    </div>
  );
}

// ── Main Onboarding ───────────────────────────────────────────────────────────

const Onboarding = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const setActiveMode = useModeStore(s => s.setActiveMode);

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Form state
  const [role, setRole] = useState<"helper" | "requester" | null>(null);
  const [profile, setProfile] = useState({ fullName: "", bio: "", phone: "" });
  const [userType, setUserType] = useState<'student' | 'general' | null>(null);
  const [university, setUniversity] = useState("");
  const [location, setLocation] = useState("");
  const [skills, setSkills] = useState<string[]>([]);

  if (!user) {
    navigate("/auth");
    return null;
  }

  const next = () => setStep(s => Math.min(s + 1, TOTAL_STEPS));
  const back = () => setStep(s => Math.max(s - 1, 1));

  const handleFinish = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: profile.fullName.trim(),
          bio: profile.bio.trim() || null,
          phone: profile.phone.trim() || null,
          user_type: userType ?? 'student',
          university: userType === 'student' ? (university || null) : null,
          location: location.trim() || null,
          skills: skills.length > 0 ? skills : [],
          active_modes: [role ?? "requester"],
          role: "user",
        })
        .eq("user_id", user.id);

      if (error) throw error;

      // Set Zustand mode store
      if (role) setActiveMode(role);

      toast({
        title: "Profil tersimpan! 🎉",
        description: "Selamat datang di Symbiote.",
      });

      navigate("/dashboard");
    } catch (err) {
      console.error("[Onboarding] save error:", err);
      toast({
        title: "Gagal menyimpan",
        description: "Coba lagi ya.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        {/* Logo + Progress */}
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-black tracking-tight text-primary">symbiote</h1>
          <ProgressBar current={step} total={TOTAL_STEPS} />
        </div>

        <Card className="shadow-xl border-0 bg-card/80 backdrop-blur-sm">
          <CardContent className="pt-6 pb-8 px-6 sm:px-8">
            {step === 1 && (
              <StepWelcome role={role} setRole={setRole} onNext={next} />
            )}
            {step === 2 && (
              <StepProfile data={profile} setData={setProfile} onNext={next} onBack={back} />
            )}
            {step === 3 && (
              <StepLocation
                userType={userType}
                setUserType={setUserType}
                university={university}
                setUniversity={setUniversity}
                location={location}
                setLocation={setLocation}
                onNext={next}
                onBack={back}
              />
            )}
            {step === 4 && (
              <StepSkills
                role={role}
                skills={skills}
                setSkills={setSkills}
                onNext={next}
                onBack={back}
              />
            )}
            {step === 5 && (
              <StepDone
                role={role}
                fullName={profile.fullName || user.email?.split("@")[0] || "Teman"}
                onFinish={handleFinish}
                loading={loading}
              />
            )}
          </CardContent>
        </Card>

        {/* Skip link */}
        {step < 5 && (
          <p className="text-center text-xs text-muted-foreground">
            <button
              onClick={() => navigate("/dashboard")}
              className="underline hover:text-foreground transition-colors"
            >
              Lewati semua & langsung ke dashboard
            </button>
          </p>
        )}
      </div>
    </div>
  );
};

export default Onboarding;