import type {
  AiArchetype,
  BossAnomalyDef,
  BossId,
  EncounterDef,
  RivalProfile,
} from './types.ts';

export const RIVAL_PROFILES: Record<AiArchetype, RivalProfile> = {
  vex: {
    id: 'vex',
    name: 'VEX',
    title: 'Tukang Gertak Koridor 4',
    tier: 1,
    bio: 'Mantan teknisi boiler yang dipecat karena sengaja memalsukan log tekanan. Bicara cepat, mata selalu melirik jarum merah.',
    aggression: 0.72,
    bluffRate: 0.68,
    grudgeSensitivity: 1.25,
    accentColor: '#ffb000',
  },
  kora: {
    id: 'kora',
    name: 'KORA',
    title: 'Auditor Logika Dingin',
    tier: 1,
    bio: 'Lulusan biro inspeksi pusat dengan lensa optik tunggal. Jarang menaikkan suara, tapi setiap kebohonganmu masuk spreadsheet.',
    aggression: 0.45,
    bluffRate: 0.34,
    grudgeSensitivity: 1.45,
    accentColor: '#39ff14',
  },
  mort: {
    id: 'mort',
    name: 'MORT',
    title: 'Paranoid Masker Retak',
    tier: 1,
    bio: 'Sudah tujuh tahun tidak melepas respiratornya. Yakin semua lampu indikator diretas oleh Direksi.',
    aggression: 0.6,
    bluffRate: 0.5,
    grudgeSensitivity: 1.6,
    accentColor: '#ff5c33',
  },
  nyx: {
    id: 'nyx',
    name: 'NYX',
    title: 'Bayangan Switchboard',
    tier: 1,
    bio: 'Operator shift malam yang hafal bunyi relai setiap lantai. Suka menyelinapkan kartu palsu tepat sebelum kamu berkedip.',
    aggression: 0.55,
    bluffRate: 0.75,
    grudgeSensitivity: 1.15,
    accentColor: '#d4ff00',
  },
  rukh: {
    id: 'rukh',
    name: 'RUKH',
    title: 'Kepala Pembersih Terak',
    tier: 2,
    bio: 'Bekas tukang las inti berpostur berat. Lebih percaya pada batang kendali bengkok ketimbang kalkulator.',
    aggression: 0.85,
    bluffRate: 0.4,
    grudgeSensitivity: 1.3,
    accentColor: '#ff7733',
  },
  sable: {
    id: 'sable',
    name: 'SABLE',
    title: 'Makelar Kredit Gelap',
    tier: 2,
    bio: 'Menguasai jalur penyelundupan suku cadang dan utang darah operator. Tersenyum setiap kali seseorang kehabisan napas.',
    aggression: 0.52,
    bluffRate: 0.82,
    grudgeSensitivity: 1.5,
    accentColor: '#f0ff66',
  },
  volt: {
    id: 'volt',
    name: 'VOLT',
    title: 'Pecandu Arus Pendek',
    tier: 2,
    bio: 'Kabel tembaga menggantung di sekitar lehernya. Mengukur kewarasan manusia dari seberapa sering sekering meletup.',
    aggression: 0.88,
    bluffRate: 0.58,
    grudgeSensitivity: 1.2,
    accentColor: '#4dffb8',
  },
  hess: {
    id: 'hess',
    name: 'HESS',
    title: 'Inspektur Senior Karat',
    tier: 2,
    bio: 'Veteran yang sudah melihat tiga meltdown tanpa sekali pun lari dari meja. Tidak ada gertakan murah yang lolos darinya.',
    aggression: 0.66,
    bluffRate: 0.46,
    grudgeSensitivity: 1.75,
    accentColor: '#ff4242',
  },
  echo9: {
    id: 'echo9',
    name: 'ECHO-9',
    title: 'Otomaton Protokol Mati',
    tier: 2,
    bio: 'Unit pengawas suara yang tidak pernah dimatikan setelah insiden Blok B. Mengulang kalimat korban terakhir dengan nada datar.',
    aggression: 0.78,
    bluffRate: 0.64,
    grudgeSensitivity: 1.4,
    accentColor: '#7dff4f',
  },
};

export const RIVAL_LIST: RivalProfile[] = Object.values(RIVAL_PROFILES);

export const BOSS_ANOMALIES: Record<BossId, BossAnomalyDef> = {
  warden_kalk: {
    id: 'warden_kalk',
    floor: 2,
    name: 'WARDEN KALK',
    ruleTitle: 'Katup Bocor Permanen',
    ruleDesc: 'Setiap awal giliranmu, reaktor menyuntik +5% panas liar otomatis ke dalam inti.',
    introQuote: '“Pendingin lantai dua disita. Kalau tidak kuat panas, silakan jadi abu di lorong.”',
  },
  blind_gauge: {
    id: 'blind_gauge',
    floor: 4,
    name: 'THE BLIND GAUGE',
    ruleTitle: 'Pemadaman Jarum',
    ruleDesc: 'Saat panas asli menembus ≥60%, meteran utama mati gelap (BLACKOUT). Andalkan Intel & insting!',
    introQuote: '“Kaca meterannya sengaja kupukul pecah. Sekarang kita lihat siapa yang hafal suara uap.”',
  },
  director_vane: {
    id: 'director_vane',
    floor: 6,
    name: 'DIRECTOR VANE',
    ruleTitle: 'Denda Kebohongan',
    ruleDesc: 'Semua AI memulai dengan Grudge +20%. Setiap gertakan yang tertangkap memotong HP dua kali lebih sakit.',
    introQuote: '“Anggaran keselamatan dicoret bulan ini. Meja ini cuma butuh satu operator yang masih bernapas.”',
  },
  core_omega: {
    id: 'core_omega',
    floor: 8,
    name: 'CORE OMEGA',
    ruleTitle: 'Anomali Kritis',
    ruleDesc: 'Panas liar +8% tiap giliranmu, meteran blackout di ≥65%, dan semua AI mulai dengan Grudge +15%.',
    introQuote: '“PROSEDUR PENGENDALIAN BERAKHIR. HITUNG MUNDUR TIDAK LAGI MEMBUTUHKAN IZIN MANUSIA.”',
  },
};

/** Returns the boss anomaly for a floor (4, 8, 12, 16, and every 4th floor in Endless). */
export function getBossForFloor(floor: number): BossAnomalyDef | null {
  if (floor === 4) return { ...BOSS_ANOMALIES.warden_kalk, floor: 4 };
  if (floor === 8) return { ...BOSS_ANOMALIES.blind_gauge, floor: 8 };
  if (floor === 12) return { ...BOSS_ANOMALIES.director_vane, floor: 12 };
  if (floor >= 16 && floor % 4 === 0) {
    const cycle: BossId[] = ['core_omega', 'warden_kalk', 'blind_gauge', 'director_vane'];
    const picked = cycle[((floor - 16) / 4) % cycle.length];
    const base = BOSS_ANOMALIES[picked];
    return { ...base, floor };
  }
  return null;
}

export const ENCOUNTERS: EncounterDef[] = [
  {
    id: 'enc_leaking_locker',
    title: 'Loker Tukang Las',
    sectorTag: 'SEKTOR B-2 // GUDANG PANAS',
    body: 'Pintu loker baja setengah terbuka, berbau ozon dan kopi basi. Di dalam ada kotak timbal tersegel yang berdetak pelan, serta sebuah buku catatan penuh skema ilegal.',
    choices: [
      {
        id: 'pry_box',
        label: 'Congkel kotak timbal',
        hint: 'Dapat +65 Credits & kartu acak, tapi risiko kena kutukan Batang Berkarat.',
      },
      {
        id: 'take_manual',
        label: 'Ambil buku skema',
        hint: 'Upgrade 1 kartu acak di dekmu secara gratis.',
      },
      {
        id: 'engineer_bypass',
        label: '[INSINYUR] Bongkar sekering intinya',
        hint: 'Aman tanpa kutukan: +1 Relik acak atau +90 Credits.',
        requiredRole: 'crazy_engineer',
      },
    ],
  },
  {
    id: 'enc_dying_technician',
    title: 'Teknisi di Pipa Uap',
    sectorTag: 'SEKTOR C-1 // LORONG CONDENSER',
    body: 'Seorang operator bersandar di pipa panas sambil menggenggam vial cairan biru dingin. “Bantu aku tutup katup itu... atau ambil saja kunci gudangnya sebelum aku lupa namaku.”',
    choices: [
      {
        id: 'give_meds',
        label: 'Berikan 35 Credits untuk pertolongan',
        hint: 'Pulihkan +1 HP dan bersihkan 1 Kutukan dari dek jika ada.',
      },
      {
        id: 'loot_key',
        label: 'Rebut kunci gudang',
        hint: 'Dapat +80 Credits, tapi semua AI mulai lantai berikutnya dengan grudge lebih tinggi.',
      },
      {
        id: 'cultist_blessing',
        label: '[KULTIS] Minta abu terakhirnya',
        hint: 'Max HP +1 atau dapat kartu Doa Meltdown tanpa biaya.',
        requiredRole: 'radiation_cultist',
      },
    ],
  },
  {
    id: 'enc_bribed_guard',
    title: 'Penjaga Loket 7',
    sectorTag: 'TRANSIT // POS PEMERIKSAAN',
    body: 'Penjaga bermasker mengetukkan linggis ke meja. “Sertifikat radiasimu sudah kedaluwarsa, kawan. Mau lewat bersih, mau lewat mahal, atau mau pura-pura kita tidak pernah ketemu?”',
    choices: [
      {
        id: 'pay_toll',
        label: 'Bayar suap 40 Credits',
        hint: 'Lewat mulus & hapus 1 kartu sampah acak dari dek.',
      },
      {
        id: 'bluff_badge',
        label: 'Gertak pakai lencana palsu',
        hint: 'Berhasil: +55 Credits. Gagal: -1 HP.',
      },
      {
        id: 'conman_flip',
        label: '[PENIPU] Jual balik lencananya',
        hint: '100% sukses: +105 Credits & 1 kartu Lidah Perak.',
        requiredRole: 'syndicate_conman',
      },
    ],
  },
  {
    id: 'enc_black_terminal',
    title: 'Terminal Hitam Offline',
    sectorTag: 'SEKTOR D-4 // RUANG RELAI',
    body: 'Satu monitor CRT masih berkedip hijau di tengah ruangan gelap. Layar menampilkan direktori “AMBANG_REAKTOR.LOG” yang masih terkunci dua kata sandi.',
    choices: [
      {
        id: 'force_dump',
        label: 'Paksa unduh data mentah',
        hint: 'Dapat kartu Pindai Dalam, tapi +1 kartu Kebocoran Statis masuk dek.',
      },
      {
        id: 'sell_coords',
        label: 'Cabut modul memorinya',
        hint: 'Dapat +70 Credits tanpa risiko.',
      },
      {
        id: 'auditor_decrypt',
        label: '[AUDITOR] Dekripsi manual',
        hint: 'Bersih tanpa kutukan: dapat kartu Jejak Audit + Upgrade 1 kartu acak.',
        requiredRole: 'cold_auditor',
      },
    ],
  },
  {
    id: 'enc_isotope_smuggler',
    title: 'Penyelundup Isotop',
    sectorTag: 'PASSAGE 9 // SALURAN PEMBUANGAN',
    body: 'Di balik tirai plastik tebal, dua mata goggle menyala kuning. “Barang segar dari inti nomor tiga. Berani pegang tanpa sarung tangan?”',
    choices: [
      {
        id: 'buy_vial',
        label: 'Tukar 50 Credits dengan relik gelap',
        hint: 'Dapat 1 Relik acak pilihan penyelundup.',
      },
      {
        id: 'steal_crate',
        label: 'Sambar peti kecil lalu lari',
        hint: 'Dapat kartu Tanam Isotop, tapi -1 HP (tidak bisa membunuh jika HP 1).',
      },
      {
        id: 'saboteur_trade',
        label: '[SABOTEUR] Tukar info jadwal patroli',
        hint: 'Gratis: dapat kartu Tanam Isotop + 55 Credits.',
        requiredRole: 'reactor_saboteur',
      },
    ],
  },
  {
    id: 'enc_cooling_bath',
    title: 'Bak Pendingin Darurat',
    sectorTag: 'SEKTOR A-3 // KOLAM DEKONTAMINASI',
    body: 'Air berat yang jernih berkilau biru tipis di lantai. Satu kali celup cukup untuk meredakan demam radiasi—atau membersihkan logam yang terlalu panas.',
    choices: [
      {
        id: 'soak_wound',
        label: 'Istirahatkan badan sejenak',
        hint: 'Pulihkan +1 HP penuh.',
      },
      {
        id: 'quench_card',
        label: 'Dinginkan komponen dek',
        hint: 'Upgrade 1 kartu acak di dekmu & hapus 1 Kutukan jika ada.',
      },
    ],
  },
  {
    id: 'enc_vending_shrine',
    title: 'Mesin Jual Rusak',
    sectorTag: 'KORIDOR TENGAH // KANTIN LAMA',
    body: 'Mesin kaleng kuno berkarat masih menyala. Labelnya sudah terkelupas: slot A berisi pasta kaleng hambar, slot B berisi sesuatu yang dibungkus kertas timah.',
    choices: [
      {
        id: 'kick_machine',
        label: 'Tendang kaca sampingnya',
        hint: 'Dapat +50 Credits atau 1 kartu Power acak.',
      },
      {
        id: 'insert_coin',
        label: 'Masukkan 25 Credits ke slot B',
        hint: 'Buka bungkusan timah: dapat kartu langka atau Upgrade.',
      },
    ],
  },
  {
    id: 'enc_broken_intercom',
    title: 'Interkom Berbisik',
    sectorTag: 'BLOK B // GARIS MATI',
    body: 'Gagang telepon bergantung di dinding, mengeluarkan suara napas berat dan derit relai. Suara itu mengaku tahu rahasia meja berikutnya.',
    choices: [
      {
        id: 'listen_long',
        label: 'Dengarkan sampai tuntas',
        hint: 'Dapat +0.5× mult bonus awal di lantai berikutnya (via +40 Credits & kartu Intel).',
      },
      {
        id: 'cut_wire',
        label: 'Putus kabel tembaganya',
        hint: 'Jual tembaga: +60 Credits aman.',
      },
    ],
  },
  {
    id: 'enc_ash_altar',
    title: 'Altar Abu Cerenkov',
    sectorTag: 'SUB-LANTAI 6 // RUANG TURBIN MATI',
    body: 'Tiga lilin darurat berdiri mengelilingi tabung uranium kosong. Seseorang menulis dengan kapur: “Berikan sedikit darah, ambil keberanian yang tersisa.”',
    choices: [
      {
        id: 'offer_blood',
        label: 'Gores telapak tangan (-1 HP)',
        hint: 'Dapat 1 Relik acak kuat & +75 Credits (hanya aman jika HP > 1).',
      },
      {
        id: 'sweep_ash',
        label: 'Sapu abu dan pergi',
        hint: 'Dapat +35 Credits tanpa risiko.',
      },
    ],
  },
  {
    id: 'enc_calibration_bench',
    title: 'Meja Kalibrasi Tua',
    sectorTag: 'SEKTOR C-4 // BENGKEL PRESISI',
    body: 'Osiloskop tua masih terpasang rapi bersama obeng berujung isolator. Kamu punya lima menit sebelum patroli lewat.',
    choices: [
      {
        id: 'tune_deck',
        label: 'Kalibrasi dek (Upgrade 1 kartu)',
        hint: 'Pilih otomatis 1 kartu yang belum di-upgrade untuk ditingkatkan.',
      },
      {
        id: 'scrap_parts',
        label: 'Preteli komponen langka',
        hint: 'Dapat +65 Credits & bersihkan 1 Kutukan jika ada.',
      },
    ],
  },
  {
    id: 'enc_sindikat_courier',
    title: 'Kurir Tanpa Wajah',
    sectorTag: 'SHAFT LIFT 2 // ZONA NETRAL',
    body: 'Kurir bertopi baja meletakkan amplop cokelat di lantai tanpa sepatah kata. Di amplop tertulis: “BUANG ATAU JUAL.”',
    choices: [
      {
        id: 'deliver_sealed',
        label: 'Ambil dan selundupkan',
        hint: 'Dapat +90 Credits & 1 kartu Kutukan Kebocoran Statis masuk dek.',
      },
      {
        id: 'open_envelope',
        label: 'Sobek segelnya di tempat',
        hint: 'Dapat 1 kartu Sabotase/Intel acak tanpa kutukan.',
      },
    ],
  },
  {
    id: 'enc_dead_shift_log',
    title: 'Jurnal Shift Terakhir',
    sectorTag: 'RUANG KONTROL LAMA // LOKASI 0',
    body: 'Sebuah map kotor bertuliskan “JANGAN PERCAYA ANGKA 90%”. Di sela-sela halamannya terselip kupon makan kantin dan sebuah kartu kunci.',
    choices: [
      {
        id: 'use_keycard',
        label: 'Pakai kartu kunci ke lemari darurat',
        hint: 'Pulihkan +1 HP & dapat +30 Credits.',
      },
      {
        id: 'study_notes',
        label: 'Pelajari catatan insiden',
        hint: 'Dapat kartu Kalibrasi Ulang & Upgrade 1 kartu acak.',
      },
    ],
  },
];
