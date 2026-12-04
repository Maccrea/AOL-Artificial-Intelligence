# Frontend (Expo / React Native)

Aplikasi pemeriksaan kondisi (Normal / Lelah / Mabuk) dari pola langkah, dengan dua role: **Petugas** dan **User (peserta)**.

## Menjalankan

```bash
npm install
npx expo start      # lalu scan QR pakai Expo Go, atau tekan w untuk web
```

Akun demo (data dummy, hanya tampil di mode development):

| Role | Login |
|---|---|
| Petugas | `petugas@demo.id` / `demo1234` |
| Peserta | NIK `3171012345670001` atau tombol "Mulai Baca e-KTP" (simulasi) |

## Struktur folder

```
src/
├── app/                       # ROUTES (Expo Router, 1 file = 1 halaman)
│   ├── _layout.tsx            # root: AuthProvider + Splash Screen
│   ├── index.tsx              # redirect sesuai role
│   ├── login.tsx              # login Petugas (email/NIP) & Peserta (tap e-KTP / NIK)
│   ├── register.tsx           # daftar peserta
│   ├── petugas/
│   │   ├── (tabs)/            # Beranda · Riwayat · (+) · Profil
│   │   └── scan/              # identifikasi → rekam → hasil
│   ├── user/
│   │   └── (tabs)/            # Beranda · Riwayat · Profil
│   └── pemeriksaan/[id].tsx   # detail pemeriksaan (modal, dipakai 2 role)
├── components/
│   ├── ui/                    # komponen dasar reusable (Button, Card, TextField, ...)
│   ├── scan/                  # komponen fitur (ResultCard, HistoryList, grafik sensor, ...)
│   ├── navigation/bottom-tabs.tsx   # bottom tab bar ala Instagram (reusable)
│   └── profile-view.tsx       # halaman profil (dipakai 2 role)
├── services/
│   ├── api.ts                 # ⚠️ SATU-SATUNYA pintu data (masih mock)
│   └── mock-data.ts           # data dummy
├── context/                   # auth (sesi login) & scan-flow (data antar-step)
├── hooks/                     # useAsync, useNfcReader (mock), useMotionRecorder (mock)
├── constants/                 # theme (warna/spacing) & app (nama app, status)
├── types/                     # tipe data (Officer, Citizen, ScanHistory, ...)
└── utils/format.ts            # format tanggal, NIK, persen
```

## Bottom tab bar reusable

Satu komponen untuk semua role. Cukup kirim daftar tab:

```tsx
<BottomTabs
  tabs={[
    { name: 'beranda', href: '/user', label: 'Beranda', icon: 'home', activeIcon: 'homeFill' },
    { name: 'riwayat', href: '/user/riwayat', label: 'Riwayat', icon: 'history' },
  ]}
  action={{ icon: 'add', label: 'Baru', onPress: () => {} }} // opsional, tombol "+" di tengah
  showLabels={false}                                         // true = tampilkan teks di bawah ikon
/>
```

Ikon baru ditambahkan di `src/components/ui/icon.tsx`.

## Untuk branch `api-fetch`

UI **tidak** mengambil data langsung dari Supabase/FastAPI. Semua lewat `src/services/api.ts`.
Ganti isi tiap fungsi di sana dengan panggilan asli **tanpa mengubah nama, parameter, atau tipe return**, dan UI langsung jalan.
Kalau gagal, lempar `ApiError('pesan ramah')` dan pesannya otomatis tampil di layar.

Bagian lain yang masih simulasi (dicari dengan `TODO`):

- `context/auth.tsx`: simpan dan baca sesi login (Supabase session / SecureStore)
- `hooks/use-nfc-reader.ts`: baca UID e-KTP (`react-native-nfc-manager`, butuh development build)
- `hooks/use-motion-recorder.ts`: accelerometer & gyroscope (`expo-sensors`)
