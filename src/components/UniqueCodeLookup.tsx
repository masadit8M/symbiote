import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Copy, Check } from "lucide-react";
import { decodeUniqueCode, getPostDetailsFromCode, isValidUniqueCode } from "@/lib/uniqueCodeUtils";
import { formatRupiah } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function UniqueCodeLookup() {
  const [code, setCode] = useState("");
  const [decodedData, setDecodedData] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleLookup = () => {
    if (!code.trim()) {
      toast({
        title: "Error",
        description: "Silakan masukkan kode unik",
        variant: "destructive",
      });
      return;
    }

    if (!isValidUniqueCode(code.trim())) {
      toast({
        title: "Error",
        description: "Format kode unik tidak valid",
        variant: "destructive",
      });
      return;
    }

    const decoded = decodeUniqueCode(code.trim());
    if (decoded) {
      setDecodedData(decoded);
      toast({
        title: "Berhasil",
        description: "Data berhasil ditemukan",
      });
    } else {
      setDecodedData(null);
      toast({
        title: "Error",
        description: "Gagal mendekode kode unik",
        variant: "destructive",
      });
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast({
        title: "Kode Disalin",
        description: "Kode unik telah disalin ke clipboard",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "Error",
        description: "Gagal menyalin kode",
        variant: "destructive",
      });
    }
  };

  const formatPricing = (type: string, amount: number | null) => {
    if (!amount) return "Hubungi untuk informasi harga";
    const pricingTypes = [
      { value: "free", label: "Gratis", suffix: "" },
      { value: "hourly", label: "Per Jam", suffix: "/jam" },
      { value: "daily", label: "Per Hari", suffix: "/hari" },
      { value: "weekly", label: "Per Minggu", suffix: "/minggu" },
      { value: "monthly", label: "Per Bulan", suffix: "/bulan" },
      { value: "per_event", label: "Per Acara", suffix: "/acara" },
      { value: "per_session", label: "Per Sesi", suffix: "/sesi" },
      { value: "per_activity", label: "Per Aktivitas", suffix: "/aktivitas" },
      { value: "voluntary", label: "Kontribusi Sukarela", suffix: "" },
      { value: "fixed", label: "Harga Tetap", suffix: "" },
    ];
    const typeObj = pricingTypes.find(t => t.value === type);
    return `${formatRupiah(amount)}${typeObj ? typeObj.suffix : ''}`;
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2">Unique Code Lookup</h2>
        <p className="text-muted-foreground">
          Masukkan kode unik untuk melihat semua detail postingan asli
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Search className="h-5 w-5 mr-2" />
            Cari Data dari Kode Unik
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex space-x-2">
            <Input
              placeholder="Masukkan kode unik (contoh: HENGFF66MDKXRUL3)"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="flex-1"
            />
            <Button onClick={handleLookup}>
              <Search className="h-4 w-4 mr-2" />
              Cari
            </Button>
            {code && (
              <Button variant="outline" onClick={handleCopyCode}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {decodedData && (
        <Card className="border-green-200">
          <CardHeader>
            <CardTitle className="text-green-800">
              Data Lengkap dari Kode: {code}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-gray-700 mb-2">Informasi Dasar</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tipe:</span>
                    <Badge variant={decodedData.type === 'helper' ? 'default' : 'secondary'}>
                      {decodedData.type === 'helper' ? 'Helper' : 'Requester'}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Kategori:</span>
                    <span className="font-medium">{decodedData.subject}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Lokasi:</span>
                    <span className="font-medium">{decodedData.location}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Harga:</span>
                    <span className="font-medium text-green-600">
                      {formatPricing(decodedData.priceType, decodedData.price)}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-700 mb-2">Informasi Pengguna</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Nama:</span>
                    <span className="font-medium">{decodedData.userName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">User ID:</span>
                    <span className="font-mono text-xs">{decodedData.userId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Dibuat:</span>
                    <span className="font-medium">
                      {new Date(decodedData.timestamp).toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-medium text-gray-700 mb-2">Deskripsi Lengkap</h4>
              <p className="text-sm bg-gray-50 p-3 rounded-md">
                {decodedData.description}
              </p>
            </div>

            <div>
              <h4 className="font-medium text-gray-700 mb-2">Komponen Kode</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                <div className="bg-blue-50 p-2 rounded">
                  <div className="text-blue-600 font-medium">Type Code</div>
                  <div className="font-mono">{decodedData.typeCode}</div>
                </div>
                <div className="bg-green-50 p-2 rounded">
                  <div className="text-green-600 font-medium">Subject Code</div>
                  <div className="font-mono">{decodedData.subjectCode}</div>
                </div>
                <div className="bg-purple-50 p-2 rounded">
                  <div className="text-purple-600 font-medium">User ID Short</div>
                  <div className="font-mono">{decodedData.userIdShort}</div>
                </div>
                <div className="bg-orange-50 p-2 rounded">
                  <div className="text-orange-600 font-medium">Timestamp</div>
                  <div className="font-mono">{decodedData.timestampPart}</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
} 