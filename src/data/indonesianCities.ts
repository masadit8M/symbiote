export interface IndonesianLocation {
  id: string;
  name: string;
  type: 'city' | 'district' | 'regency';
  province: string;
  searchTerms: string[];
}

export const indonesianCities: IndonesianLocation[] = [
  // Aceh
  { id: 'aceh-banda-aceh', name: 'Banda Aceh', type: 'city', province: 'Aceh', searchTerms: ['banda aceh', 'banda', 'aceh'] },
  { id: 'aceh-langsa', name: 'Langsa', type: 'city', province: 'Aceh', searchTerms: ['langsa', 'aceh'] },
  { id: 'aceh-lhokseumawe', name: 'Lhokseumawe', type: 'city', province: 'Aceh', searchTerms: ['lhokseumawe', 'aceh'] },
  { id: 'aceh-sabang', name: 'Sabang', type: 'city', province: 'Aceh', searchTerms: ['sabang', 'aceh'] },
  { id: 'aceh-subulussalam', name: 'Subulussalam', type: 'city', province: 'Aceh', searchTerms: ['subulussalam', 'aceh'] },

  // North Sumatra
  { id: 'sumut-medan', name: 'Medan', type: 'city', province: 'North Sumatra', searchTerms: ['medan', 'sumatera utara', 'sumut'] },
  { id: 'sumut-binjai', name: 'Binjai', type: 'city', province: 'North Sumatra', searchTerms: ['binjai', 'sumatera utara', 'sumut'] },
  { id: 'sumut-padangsidimpuan', name: 'Padang Sidempuan', type: 'city', province: 'North Sumatra', searchTerms: ['padang sidempuan', 'sumatera utara', 'sumut'] },
  { id: 'sumut-pematangsiantar', name: 'Pematangsiantar', type: 'city', province: 'North Sumatra', searchTerms: ['pematangsiantar', 'siantar', 'sumatera utara', 'sumut'] },
  { id: 'sumut-sibolga', name: 'Sibolga', type: 'city', province: 'North Sumatra', searchTerms: ['sibolga', 'sumatera utara', 'sumut'] },
  { id: 'sumut-tanjungbalai', name: 'Tanjungbalai', type: 'city', province: 'North Sumatra', searchTerms: ['tanjungbalai', 'sumatera utara', 'sumut'] },
  { id: 'sumut-tebingtinggi', name: 'Tebing Tinggi', type: 'city', province: 'North Sumatra', searchTerms: ['tebing tinggi', 'sumatera utara', 'sumut'] },

  // West Sumatra
  { id: 'sumbar-bukittinggi', name: 'Bukittinggi', type: 'city', province: 'West Sumatra', searchTerms: ['bukittinggi', 'sumatera barat', 'sumbar'] },
  { id: 'sumbar-padang', name: 'Padang', type: 'city', province: 'West Sumatra', searchTerms: ['padang', 'sumatera barat', 'sumbar'] },
  { id: 'sumbar-padangpanjang', name: 'Padang Panjang', type: 'city', province: 'West Sumatra', searchTerms: ['padang panjang', 'sumatera barat', 'sumbar'] },
  { id: 'sumbar-pariaman', name: 'Pariaman', type: 'city', province: 'West Sumatra', searchTerms: ['pariaman', 'sumatera barat', 'sumbar'] },
  { id: 'sumbar-payakumbuh', name: 'Payakumbuh', type: 'city', province: 'West Sumatra', searchTerms: ['payakumbuh', 'sumatera barat', 'sumbar'] },
  { id: 'sumbar-sawahlunto', name: 'Sawahlunto', type: 'city', province: 'West Sumatra', searchTerms: ['sawahlunto', 'sumatera barat', 'sumbar'] },
  { id: 'sumbar-solok', name: 'Solok', type: 'city', province: 'West Sumatra', searchTerms: ['solok', 'sumatera barat', 'sumbar'] },

  // Riau
  { id: 'riau-dumai', name: 'Dumai', type: 'city', province: 'Riau', searchTerms: ['dumai', 'riau'] },
  { id: 'riau-pekanbaru', name: 'Pekanbaru', type: 'city', province: 'Riau', searchTerms: ['pekanbaru', 'riau'] },

  // Jambi
  { id: 'jambi-jambi', name: 'Jambi', type: 'city', province: 'Jambi', searchTerms: ['jambi'] },
  { id: 'jambi-sungai-penuh', name: 'Sungai Penuh', type: 'city', province: 'Jambi', searchTerms: ['sungai penuh', 'jambi'] },

  // South Sumatra
  { id: 'sumsel-lubuklinggau', name: 'Lubuklinggau', type: 'city', province: 'South Sumatra', searchTerms: ['lubuklinggau', 'sumatera selatan', 'sumsel'] },
  { id: 'sumsel-palembang', name: 'Palembang', type: 'city', province: 'South Sumatra', searchTerms: ['palembang', 'sumatera selatan', 'sumsel'] },
  { id: 'sumsel-pagaralam', name: 'Pagaralam', type: 'city', province: 'South Sumatra', searchTerms: ['pagaralam', 'sumatera selatan', 'sumsel'] },
  { id: 'sumsel-prabumulih', name: 'Prabumulih', type: 'city', province: 'South Sumatra', searchTerms: ['prabumulih', 'sumatera selatan', 'sumsel'] },

  // Bengkulu
  { id: 'bengkulu-bengkulu', name: 'Bengkulu', type: 'city', province: 'Bengkulu', searchTerms: ['bengkulu'] },

  // Lampung
  { id: 'lampung-bandarlampung', name: 'Bandar Lampung', type: 'city', province: 'Lampung', searchTerms: ['bandar lampung', 'lampung'] },
  { id: 'lampung-metro', name: 'Metro', type: 'city', province: 'Lampung', searchTerms: ['metro', 'lampung'] },

  // Jakarta
  { id: 'jakarta-jakarta-barat', name: 'Jakarta Barat', type: 'city', province: 'Jakarta', searchTerms: ['jakarta barat', 'jakarta', 'dki'] },
  { id: 'jakarta-jakarta-pusat', name: 'Jakarta Pusat', type: 'city', province: 'Jakarta', searchTerms: ['jakarta pusat', 'jakarta', 'dki'] },
  { id: 'jakarta-jakarta-selatan', name: 'Jakarta Selatan', type: 'city', province: 'Jakarta', searchTerms: ['jakarta selatan', 'jakarta', 'dki'] },
  { id: 'jakarta-jakarta-timur', name: 'Jakarta Timur', type: 'city', province: 'Jakarta', searchTerms: ['jakarta timur', 'jakarta', 'dki'] },
  { id: 'jakarta-jakarta-utara', name: 'Jakarta Utara', type: 'city', province: 'Jakarta', searchTerms: ['jakarta utara', 'jakarta', 'dki'] },

  // West Java
  { id: 'jabar-bandung', name: 'Bandung', type: 'city', province: 'West Java', searchTerms: ['bandung', 'jawa barat', 'jabar'] },
  { id: 'jabar-bekasi', name: 'Bekasi', type: 'city', province: 'West Java', searchTerms: ['bekasi', 'jawa barat', 'jabar'] },
  { id: 'jabar-bogor', name: 'Bogor', type: 'city', province: 'West Java', searchTerms: ['bogor', 'jawa barat', 'jabar'] },
  { id: 'jabar-cimahi', name: 'Cimahi', type: 'city', province: 'West Java', searchTerms: ['cimahi', 'jawa barat', 'jabar'] },
  { id: 'jabar-cirebon', name: 'Cirebon', type: 'city', province: 'West Java', searchTerms: ['cirebon', 'jawa barat', 'jabar'] },
  { id: 'jabar-depok', name: 'Depok', type: 'city', province: 'West Java', searchTerms: ['depok', 'jawa barat', 'jabar'] },
  { id: 'jabar-sukabumi', name: 'Sukabumi', type: 'city', province: 'West Java', searchTerms: ['sukabumi', 'jawa barat', 'jabar'] },
  { id: 'jabar-tasikmalaya', name: 'Tasikmalaya', type: 'city', province: 'West Java', searchTerms: ['tasikmalaya', 'jawa barat', 'jabar'] },
  { id: 'jabar-banjar', name: 'Banjar', type: 'city', province: 'West Java', searchTerms: ['banjar', 'jawa barat', 'jabar'] },

  // Central Java
  { id: 'jateng-magelang', name: 'Magelang', type: 'city', province: 'Central Java', searchTerms: ['magelang', 'jawa tengah', 'jateng'] },
  { id: 'jateng-pekalongan', name: 'Pekalongan', type: 'city', province: 'Central Java', searchTerms: ['pekalongan', 'jawa tengah', 'jateng'] },
  { id: 'jateng-salatiga', name: 'Salatiga', type: 'city', province: 'Central Java', searchTerms: ['salatiga', 'jawa tengah', 'jateng'] },
  { id: 'jateng-semarang', name: 'Semarang', type: 'city', province: 'Central Java', searchTerms: ['semarang', 'jawa tengah', 'jateng'] },
  { id: 'jateng-surakarta', name: 'Surakarta', type: 'city', province: 'Central Java', searchTerms: ['surakarta', 'solo', 'jawa tengah', 'jateng'] },
  { id: 'jateng-tegal', name: 'Tegal', type: 'city', province: 'Central Java', searchTerms: ['tegal', 'jawa tengah', 'jateng'] },

  // Yogyakarta
  { id: 'yogyakarta-yogyakarta', name: 'Yogyakarta', type: 'city', province: 'Yogyakarta', searchTerms: ['yogyakarta', 'jogja', 'yogya', 'diy'] },

  // East Java
  { id: 'jatim-batu', name: 'Batu', type: 'city', province: 'East Java', searchTerms: ['batu', 'jawa timur', 'jatim'] },
  { id: 'jatim-blitar', name: 'Blitar', type: 'city', province: 'East Java', searchTerms: ['blitar', 'jawa timur', 'jatim'] },
  { id: 'jatim-kediri', name: 'Kediri', type: 'city', province: 'East Java', searchTerms: ['kediri', 'jawa timur', 'jatim'] },
  { id: 'jatim-madiun', name: 'Madiun', type: 'city', province: 'East Java', searchTerms: ['madiun', 'jawa timur', 'jatim'] },
  { id: 'jatim-malang', name: 'Malang', type: 'city', province: 'East Java', searchTerms: ['malang', 'jawa timur', 'jatim'] },
  { id: 'jatim-mojokerto', name: 'Mojokerto', type: 'city', province: 'East Java', searchTerms: ['mojokerto', 'jawa timur', 'jatim'] },
  { id: 'jatim-pasuruan', name: 'Pasuruan', type: 'city', province: 'East Java', searchTerms: ['pasuruan', 'jawa timur', 'jatim'] },
  { id: 'jatim-probolinggo', name: 'Probolinggo', type: 'city', province: 'East Java', searchTerms: ['probolinggo', 'jawa timur', 'jatim'] },
  { id: 'jatim-surabaya', name: 'Surabaya', type: 'city', province: 'East Java', searchTerms: ['surabaya', 'jawa timur', 'jatim'] },

  // Banten
  { id: 'banten-cilegon', name: 'Cilegon', type: 'city', province: 'Banten', searchTerms: ['cilegon', 'banten'] },
  { id: 'banten-serang', name: 'Serang', type: 'city', province: 'Banten', searchTerms: ['serang', 'banten'] },
  { id: 'banten-tangerang', name: 'Tangerang', type: 'city', province: 'Banten', searchTerms: ['tangerang', 'banten'] },
  { id: 'banten-tangerang-selatan', name: 'Tangerang Selatan', type: 'city', province: 'Banten', searchTerms: ['tangerang selatan', 'banten'] },

  // Bali
  { id: 'bali-denpasar', name: 'Denpasar', type: 'city', province: 'Bali', searchTerms: ['denpasar', 'bali'] },

  // West Nusa Tenggara
  { id: 'ntb-bima', name: 'Bima', type: 'city', province: 'West Nusa Tenggara', searchTerms: ['bima', 'nusa tenggara barat', 'ntb'] },
  { id: 'ntb-mataram', name: 'Mataram', type: 'city', province: 'West Nusa Tenggara', searchTerms: ['mataram', 'nusa tenggara barat', 'ntb'] },

  // East Nusa Tenggara
  { id: 'ntt-kupang', name: 'Kupang', type: 'city', province: 'East Nusa Tenggara', searchTerms: ['kupang', 'nusa tenggara timur', 'ntt'] },

  // West Kalimantan
  { id: 'kaltim-pontianak', name: 'Pontianak', type: 'city', province: 'West Kalimantan', searchTerms: ['pontianak', 'kalimantan barat', 'kaltim'] },
  { id: 'kaltim-singkawang', name: 'Singkawang', type: 'city', province: 'West Kalimantan', searchTerms: ['singkawang', 'kalimantan barat', 'kaltim'] },

  // Central Kalimantan
  { id: 'kalteng-palangkaraya', name: 'Palangkaraya', type: 'city', province: 'Central Kalimantan', searchTerms: ['palangkaraya', 'kalimantan tengah', 'kalteng'] },

  // South Kalimantan
  { id: 'kalsel-banjarbaru', name: 'Banjarbaru', type: 'city', province: 'South Kalimantan', searchTerms: ['banjarbaru', 'kalimantan selatan', 'kalsel'] },
  { id: 'kalsel-banjarmasin', name: 'Banjarmasin', type: 'city', province: 'South Kalimantan', searchTerms: ['banjarmasin', 'kalimantan selatan', 'kalsel'] },

  // East Kalimantan
  { id: 'kaltim-balikpapan', name: 'Balikpapan', type: 'city', province: 'East Kalimantan', searchTerms: ['balikpapan', 'kalimantan timur', 'kaltim'] },
  { id: 'kaltim-bontang', name: 'Bontang', type: 'city', province: 'East Kalimantan', searchTerms: ['bontang', 'kalimantan timur', 'kaltim'] },
  { id: 'kaltim-samarinda', name: 'Samarinda', type: 'city', province: 'East Kalimantan', searchTerms: ['samarinda', 'kalimantan timur', 'kaltim'] },

  // North Kalimantan
  { id: 'kaltara-tarakan', name: 'Tarakan', type: 'city', province: 'North Kalimantan', searchTerms: ['tarakan', 'kalimantan utara', 'kaltara'] },

  // North Sulawesi
  { id: 'sulut-bitung', name: 'Bitung', type: 'city', province: 'North Sulawesi', searchTerms: ['bitung', 'sulawesi utara', 'sulut'] },
  { id: 'sulut-kotamobagu', name: 'Kotamobagu', type: 'city', province: 'North Sulawesi', searchTerms: ['kotamobagu', 'sulawesi utara', 'sulut'] },
  { id: 'sulut-manado', name: 'Manado', type: 'city', province: 'North Sulawesi', searchTerms: ['manado', 'sulawesi utara', 'sulut'] },
  { id: 'sulut-tomohon', name: 'Tomohon', type: 'city', province: 'North Sulawesi', searchTerms: ['tomohon', 'sulawesi utara', 'sulut'] },

  // Central Sulawesi
  { id: 'sulteng-palu', name: 'Palu', type: 'city', province: 'Central Sulawesi', searchTerms: ['palu', 'sulawesi tengah', 'sulteng'] },

  // South Sulawesi
  { id: 'sulsel-makassar', name: 'Makassar', type: 'city', province: 'South Sulawesi', searchTerms: ['makassar', 'sulawesi selatan', 'sulsel'] },
  { id: 'sulsel-palopo', name: 'Palopo', type: 'city', province: 'South Sulawesi', searchTerms: ['palopo', 'sulawesi selatan', 'sulsel'] },
  { id: 'sulsel-parepare', name: 'Parepare', type: 'city', province: 'South Sulawesi', searchTerms: ['parepare', 'sulawesi selatan', 'sulsel'] },

  // Southeast Sulawesi
  { id: 'sultra-bau-bau', name: 'Bau-Bau', type: 'city', province: 'Southeast Sulawesi', searchTerms: ['bau-bau', 'sulawesi tenggara', 'sultra'] },
  { id: 'sultra-kendari', name: 'Kendari', type: 'city', province: 'Southeast Sulawesi', searchTerms: ['kendari', 'sulawesi tenggara', 'sultra'] },

  // Gorontalo
  { id: 'gorontalo-gorontalo', name: 'Gorontalo', type: 'city', province: 'Gorontalo', searchTerms: ['gorontalo'] },

  // West Sulawesi
  { id: 'sulbar-mamuju', name: 'Mamuju', type: 'city', province: 'West Sulawesi', searchTerms: ['mamuju', 'sulawesi barat', 'sulbar'] },

  // Maluku
  { id: 'maluku-ambon', name: 'Ambon', type: 'city', province: 'Maluku', searchTerms: ['ambon', 'maluku'] },
  { id: 'maluku-tual', name: 'Tual', type: 'city', province: 'Maluku', searchTerms: ['tual', 'maluku'] },

  // North Maluku
  { id: 'malut-tidore-kepulauan', name: 'Tidore Kepulauan', type: 'city', province: 'North Maluku', searchTerms: ['tidore kepulauan', 'maluku utara', 'malut'] },
  { id: 'malut-ternate', name: 'Ternate', type: 'city', province: 'North Maluku', searchTerms: ['ternate', 'maluku utara', 'malut'] },

  // Papua
  { id: 'papua-jayapura', name: 'Jayapura', type: 'city', province: 'Papua', searchTerms: ['jayapura', 'papua'] },

  // West Papua
  { id: 'papua-barat-sorong', name: 'Sorong', type: 'city', province: 'West Papua', searchTerms: ['sorong', 'papua barat'] },
];

// Add some popular districts/regencies
export const indonesianDistricts: IndonesianLocation[] = [
  // Popular districts in major cities
  { id: 'jakarta-menteng', name: 'Menteng', type: 'district', province: 'Jakarta', searchTerms: ['menteng', 'jakarta', 'dki'] },
  { id: 'jakarta-kebayoran-baru', name: 'Kebayoran Baru', type: 'district', province: 'Jakarta', searchTerms: ['kebayoran baru', 'jakarta', 'dki'] },
  { id: 'jakarta-senayan', name: 'Senayan', type: 'district', province: 'Jakarta', searchTerms: ['senayan', 'jakarta', 'dki'] },
  { id: 'jakarta-kuningan', name: 'Kuningan', type: 'district', province: 'Jakarta', searchTerms: ['kuningan', 'jakarta', 'dki'] },
  { id: 'jakarta-sudirman', name: 'Sudirman', type: 'district', province: 'Jakarta', searchTerms: ['sudirman', 'jakarta', 'dki'] },
  { id: 'jakarta-thamrin', name: 'Thamrin', type: 'district', province: 'Jakarta', searchTerms: ['thamrin', 'jakarta', 'dki'] },
  
  // Bandung districts
  { id: 'bandung-cidadap', name: 'Cidadap', type: 'district', province: 'West Java', searchTerms: ['cidadap', 'bandung', 'jawa barat', 'jabar'] },
  { id: 'bandung-coblong', name: 'Coblong', type: 'district', province: 'West Java', searchTerms: ['coblong', 'bandung', 'jawa barat', 'jabar'] },
  { id: 'bandung-sukajadi', name: 'Sukajadi', type: 'district', province: 'West Java', searchTerms: ['sukajadi', 'bandung', 'jawa barat', 'jabar'] },
  
  // Surabaya districts
  { id: 'surabaya-genteng', name: 'Genteng', type: 'district', province: 'East Java', searchTerms: ['genteng', 'surabaya', 'jawa timur', 'jatim'] },
  { id: 'surabaya-gubeng', name: 'Gubeng', type: 'district', province: 'East Java', searchTerms: ['gubeng', 'surabaya', 'jawa timur', 'jatim'] },
  { id: 'surabaya-tunjungan', name: 'Tunjungan', type: 'district', province: 'East Java', searchTerms: ['tunjungan', 'surabaya', 'jawa timur', 'jatim'] },
  
  // Yogyakarta districts
  { id: 'yogyakarta-gondokusuman', name: 'Gondokusuman', type: 'district', province: 'Yogyakarta', searchTerms: ['gondokusuman', 'yogyakarta', 'jogja', 'diy'] },
  { id: 'yogyakarta-jetis', name: 'Jetis', type: 'district', province: 'Yogyakarta', searchTerms: ['jetis', 'yogyakarta', 'jogja', 'diy'] },
  { id: 'yogyakarta-gedongtengen', name: 'Gedongtengen', type: 'district', province: 'Yogyakarta', searchTerms: ['gedongtengen', 'yogyakarta', 'jogja', 'diy'] },
  
  // Medan districts
  { id: 'medan-medan-petisah', name: 'Medan Petisah', type: 'district', province: 'North Sumatra', searchTerms: ['medan petisah', 'medan', 'sumatera utara', 'sumut'] },
  { id: 'medan-medan-polos', name: 'Medan Polos', type: 'district', province: 'North Sumatra', searchTerms: ['medan polos', 'medan', 'sumatera utara', 'sumut'] },
  
  // Semarang districts
  { id: 'semarang-semarang-tengah', name: 'Semarang Tengah', type: 'district', province: 'Central Java', searchTerms: ['semarang tengah', 'semarang', 'jawa tengah', 'jateng'] },
  { id: 'semarang-semarang-utara', name: 'Semarang Utara', type: 'district', province: 'Central Java', searchTerms: ['semarang utara', 'semarang', 'jawa tengah', 'jateng'] },
  
  // Malang districts
  { id: 'malang-klojen', name: 'Klojen', type: 'district', province: 'East Java', searchTerms: ['klojen', 'malang', 'jawa timur', 'jatim'] },
  { id: 'malang-blimbing', name: 'Blimbing', type: 'district', province: 'East Java', searchTerms: ['blimbing', 'malang', 'jawa timur', 'jatim'] },
  
  // Palembang districts
  { id: 'palembang-ilir-barat-i', name: 'Ilir Barat I', type: 'district', province: 'South Sumatra', searchTerms: ['ilir barat i', 'palembang', 'sumatera selatan', 'sumsel'] },
  { id: 'palembang-seberang-uling', name: 'Seberang Uling', type: 'district', province: 'South Sumatra', searchTerms: ['seberang uling', 'palembang', 'sumatera selatan', 'sumsel'] },
  
  // Makassar districts
  { id: 'makassar-panakkukang', name: 'Panakkukang', type: 'district', province: 'South Sulawesi', searchTerms: ['panakkukang', 'makassar', 'sulawesi selatan', 'sulsel'] },
  { id: 'makassar-tamalate', name: 'Tamalate', type: 'district', province: 'South Sulawesi', searchTerms: ['tamalate', 'makassar', 'sulawesi selatan', 'sulsel'] },
];

export const allIndonesianLocations = [...indonesianCities, ...indonesianDistricts];

export const searchLocations = (query: string): IndonesianLocation[] => {
  if (!query.trim()) return [];
  
  const searchTerm = query.toLowerCase().trim();
  
  return allIndonesianLocations.filter(location => 
    location.searchTerms.some(term => term.toLowerCase().includes(searchTerm)) ||
    location.name.toLowerCase().includes(searchTerm) ||
    location.province.toLowerCase().includes(searchTerm)
  );
}; 