import type { TrackId } from './yks-data';

export interface DistributionPoint {
  rawScore: number;
  count: number;
}

export interface UniversityProgram {
  university: string;
  major: string;
  rank: number;
  source: 'YÖK Atlas / ÖSYM 2026';
}

export interface ProgramMatchResult {
  match: UniversityProgram | null;
  note?: string;
}

/**
 * Resmi ÖSYM 2026-YKS Sınav Puanlarının Yığınsal Dağılımı (osym.gov.tr)
 * Not: Tablo ham sınav puanına (100–500) göredir; OBP eklenmiş yerleştirme
 * puanı değil, scoreBreakdown.rawScore değeriyle sorgulanmalıdır.
 */
export const OSYM_2026_DISTRIBUTION: Record<TrackId, DistributionPoint[]> = {
  SAY: [
    { rawScore: 100, count: 1135718 },
    { rawScore: 120, count: 1134006 },
    { rawScore: 140, count: 1078515 },
    { rawScore: 160, count: 923753 },
    { rawScore: 180, count: 721488 },
    { rawScore: 200, count: 549793 },
    { rawScore: 220, count: 430074 },
    { rawScore: 240, count: 344536 },
    { rawScore: 260, count: 279885 },
    { rawScore: 280, count: 228643 },
    { rawScore: 300, count: 187034 },
    { rawScore: 320, count: 153304 },
    { rawScore: 340, count: 125045 },
    { rawScore: 360, count: 100553 },
    { rawScore: 380, count: 78806 },
    { rawScore: 400, count: 58728 },
    { rawScore: 420, count: 39624 },
    { rawScore: 440, count: 22370 },
    { rawScore: 460, count: 8786 },
    { rawScore: 480, count: 1453 },
    { rawScore: 500, count: 1 },
  ],
  EA: [
    { rawScore: 100, count: 1421290 },
    { rawScore: 120, count: 1420558 },
    { rawScore: 140, count: 1391240 },
    { rawScore: 160, count: 1272506 },
    { rawScore: 180, count: 1069239 },
    { rawScore: 200, count: 832251 },
    { rawScore: 220, count: 615366 },
    { rawScore: 240, count: 440752 },
    { rawScore: 260, count: 308127 },
    { rawScore: 280, count: 210499 },
    { rawScore: 300, count: 140784 },
    { rawScore: 320, count: 89520 },
    { rawScore: 340, count: 50608 },
    { rawScore: 360, count: 23452 },
    { rawScore: 380, count: 9486 },
    { rawScore: 400, count: 4545 },
    { rawScore: 420, count: 2097 },
    { rawScore: 440, count: 874 },
    { rawScore: 460, count: 307 },
    { rawScore: 480, count: 52 },
    { rawScore: 500, count: 1 },
  ],
  SOZ: [
    { rawScore: 100, count: 1085698 },
    { rawScore: 120, count: 1084720 },
    { rawScore: 140, count: 1065157 },
    { rawScore: 160, count: 998826 },
    { rawScore: 180, count: 873860 },
    { rawScore: 200, count: 699304 },
    { rawScore: 220, count: 515916 },
    { rawScore: 240, count: 360487 },
    { rawScore: 260, count: 238848 },
    { rawScore: 280, count: 148959 },
    { rawScore: 300, count: 86560 },
    { rawScore: 320, count: 47292 },
    { rawScore: 340, count: 23653 },
    { rawScore: 360, count: 10259 },
    { rawScore: 380, count: 3936 },
    { rawScore: 400, count: 1418 },
    { rawScore: 420, count: 560 },
    { rawScore: 440, count: 214 },
    { rawScore: 460, count: 74 },
    { rawScore: 480, count: 10 },
    { rawScore: 500, count: 1 },
  ],
  DIL: [
    { rawScore: 100, count: 132826 },
    { rawScore: 120, count: 132443 },
    { rawScore: 140, count: 128950 },
    { rawScore: 160, count: 120099 },
    { rawScore: 180, count: 107579 },
    { rawScore: 200, count: 94735 },
    { rawScore: 220, count: 82982 },
    { rawScore: 240, count: 72025 },
    { rawScore: 260, count: 61992 },
    { rawScore: 280, count: 52590 },
    { rawScore: 300, count: 43883 },
    { rawScore: 320, count: 35020 },
    { rawScore: 340, count: 26469 },
    { rawScore: 360, count: 18265 },
    { rawScore: 380, count: 11576 },
    { rawScore: 400, count: 6683 },
    { rawScore: 420, count: 3632 },
    { rawScore: 440, count: 1795 },
    { rawScore: 460, count: 628 },
    { rawScore: 480, count: 118 },
    { rawScore: 500, count: 5 },
  ],
};

/**
 * 2026-YKS yerleştirme sonuçlarına dayalı doğrulanmış örnek lisans programları
 * (Kaynak: ÖSYM / YÖK Atlas 2026 yerleştirme verileri).
 * Diziler başarı sırasına göre artan (en yüksekten en düşüğe) sıralıdır.
 */
const SRC = 'YÖK Atlas / ÖSYM 2026' as const;

export const PROGRAM_CUTOFFS_2026: Record<TrackId, UniversityProgram[]> = {
  SAY: [
    { university: 'Koç Üni.', major: 'Bilgisayar Müh. (Burslu)', rank: 520, source: SRC },
    { university: 'İÜ-Cerrahpaşa', major: 'Tıp (İng.)', rank: 728, source: SRC },
    { university: 'Hacettepe Üni.', major: 'Tıp (İng.)', rank: 965, source: SRC },
    { university: 'İTÜ', major: 'Bilgisayar Müh. (İng.)', rank: 2503, source: SRC },
    { university: 'Bilkent Üni.', major: 'Bilgisayar Müh. (Burslu)', rank: 2646, source: SRC },
    { university: 'ODTÜ', major: 'Bilgisayar Müh. (İng.)', rank: 2989, source: SRC },
    { university: 'İTÜ', major: 'Endüstri Müh. (İng.)', rank: 3356, source: SRC },
    { university: 'ODTÜ', major: 'Makine Müh. (İng.)', rank: 4555, source: SRC },
    { university: 'Boğaziçi Üni.', major: 'Bilgisayar Müh. (İng.)', rank: 4560, source: SRC },
    { university: 'İTÜ', major: 'Elektrik Müh. (İng.)', rank: 6124, source: SRC },
    { university: 'İTÜ', major: 'Makine Müh. (%30 İng.)', rank: 7060, source: SRC },
    { university: 'Hacettepe Üni.', major: 'Bilgisayar Müh. (İng.)', rank: 15957, source: SRC },
    { university: 'İstanbul Üni.', major: 'Diş Hekimliği (İng.)', rank: 20226, source: SRC },
    { university: 'Gazi Üni.', major: 'Diş Hekimliği', rank: 23632, source: SRC },
    { university: 'Ege Üni.', major: 'Diş Hekimliği', rank: 23988, source: SRC },
    { university: 'Hacettepe Üni.', major: 'Diş Hekimliği', rank: 24599, source: SRC },
    { university: 'Ankara Üni.', major: 'Diş Hekimliği', rank: 26152, source: SRC },
    { university: 'İTÜ', major: 'İnşaat Müh. (İng.)', rank: 29386, source: SRC },
    { university: 'Hacettepe Üni.', major: 'Eczacılık', rank: 30718, source: SRC },
    { university: 'İTÜ', major: 'İnşaat Müh. (Türkçe)', rank: 41975, source: SRC },
    { university: 'Ağrı İbrahim Çeçen Üni.', major: 'Eczacılık', rank: 48795, source: SRC },
    { university: 'Hacettepe Üni.', major: 'Hemşirelik', rank: 55247, source: SRC },
    { university: 'Ankara Üni.', major: 'Hemşirelik', rank: 61851, source: SRC },
    { university: 'Kocaeli Üni.', major: 'Makine Müh. (%30 İng.)', rank: 69007, source: SRC },
    { university: 'Sakarya Üni.', major: 'Makine Müh.', rank: 77840, source: SRC },
    { university: 'Ege Üni.', major: 'Hemşirelik', rank: 84784, source: SRC },
    { university: 'KTÜ', major: 'Makine Müh.', rank: 89745, source: SRC },
    { university: 'Selçuk Üni.', major: 'Hemşirelik', rank: 90815, source: SRC },
    { university: 'Dokuz Eylül Üni.', major: 'Hemşirelik', rank: 92518, source: SRC },
    { university: 'Pamukkale Üni.', major: 'Makine Müh.', rank: 113151, source: SRC },
    { university: 'Hacettepe Üni.', major: 'Biyoloji', rank: 115301, source: SRC },
    { university: 'Ankara Üni.', major: 'Kimya', rank: 115608, source: SRC },
    { university: 'Ankara Üni.', major: 'Biyoloji (İng.)', rank: 119484, source: SRC },
    { university: 'Sivas Cumhuriyet Üni.', major: 'Hemşirelik', rank: 124619, source: SRC },
    { university: 'Ege Üni.', major: 'Kimya', rank: 127445, source: SRC },
    { university: 'Selçuk Üni.', major: 'Makine Müh. (Tekn. Fak.)', rank: 129914, source: SRC },
    { university: 'Ankara Üni.', major: 'Fizik', rank: 139541, source: SRC },
    { university: 'Dokuz Eylül Üni.', major: 'Kimya (%30 İng.)', rank: 146466, source: SRC },
    { university: 'Kafkas Üni.', major: 'Hemşirelik', rank: 150180, source: SRC },
    { university: 'Ankara Üni.', major: 'Biyoloji (Türkçe)', rank: 163960, source: SRC },
    { university: 'KTÜ', major: 'İnşaat Müh. (İng.)', rank: 169611, source: SRC },
    { university: 'Kocaeli Üni.', major: 'İnşaat Müh.', rank: 171212, source: SRC },
    { university: 'Pamukkale Üni.', major: 'İnşaat Müh.', rank: 205952, source: SRC },
    { university: 'Ege Üni.', major: 'Fizik', rank: 206181, source: SRC },
    { university: 'Ege Üni.', major: 'Biyoloji', rank: 213039, source: SRC },
    { university: 'SDÜ', major: 'İnşaat Müh.', rank: 214541, source: SRC },
    { university: 'Dokuz Eylül Üni.', major: 'Biyoloji', rank: 223374, source: SRC },
    { university: 'Erciyes Üni.', major: 'İnşaat Müh.', rank: 234888, source: SRC },
    { university: 'Dokuz Eylül Üni.', major: 'Fizik (%30 İng.)', rank: 255543, source: SRC },
    { university: 'Selçuk Üni.', major: 'Kimya', rank: 290322, source: SRC },
    { university: 'Erciyes Üni.', major: 'Kimya', rank: 292126, source: SRC },
    { university: 'Sivas Cumhuriyet Üni.', major: 'Kimya', rank: 324707, source: SRC },
    { university: 'Erciyes Üni.', major: 'Fizik', rank: 347330, source: SRC },
    { university: 'Selçuk Üni.', major: 'Fizik', rank: 352820, source: SRC },
    { university: 'Erciyes Üni.', major: 'Biyoloji', rank: 360812, source: SRC },
    { university: 'Selçuk Üni.', major: 'Biyoloji', rank: 383733, source: SRC },
    { university: 'Sivas Cumhuriyet Üni.', major: 'Biyoloji', rank: 455519, source: SRC },
    { university: 'Sivas Cumhuriyet Üni.', major: 'Fizik', rank: 456175, source: SRC },
  ],
  EA: [
    { university: 'Galatasaray Üni.', major: 'Hukuk (Fr.)', rank: 305, source: SRC },
    { university: 'Boğaziçi Üni.', major: 'İşletme (İng.)', rank: 560, source: SRC },
    { university: 'Boğaziçi Üni.', major: 'İktisat (İng.)', rank: 649, source: SRC },
    { university: 'Boğaziçi Üni.', major: 'YBS (İng.)', rank: 884, source: SRC },
    { university: 'Ankara Üni.', major: 'Hukuk', rank: 2056, source: SRC },
    { university: 'İstanbul Üni.', major: 'Hukuk', rank: 3140, source: SRC },
    { university: 'Marmara Üni.', major: 'Hukuk', rank: 4401, source: SRC },
    { university: 'Marmara Üni.', major: 'YBS (İng.)', rank: 4759, source: SRC },
    { university: 'Dokuz Eylül Üni.', major: 'Hukuk', rank: 6614, source: SRC },
    { university: 'İstanbul Üni.', major: 'YBS (İng.)', rank: 6878, source: SRC },
    { university: 'Marmara Üni.', major: 'YBS (Alm.)', rank: 8817, source: SRC },
    { university: 'Ankara Üni.', major: 'İşletme (İng.)', rank: 10794, source: SRC },
    { university: 'Ankara Üni.', major: 'Psikoloji', rank: 14158, source: SRC },
    { university: 'İstanbul Üni.', major: 'Psikoloji', rank: 17113, source: SRC },
    { university: 'Ege Üni.', major: 'Psikoloji', rank: 18261, source: SRC },
    { university: 'Ankara Üni.', major: 'İktisat', rank: 25087, source: SRC },
    { university: 'Dokuz Eylül Üni.', major: 'Psikoloji', rank: 31225, source: SRC },
    { university: 'Hacettepe Üni.', major: 'Sınıf Öğrt.', rank: 31341, source: SRC },
    { university: 'YTÜ', major: 'Sınıf Öğrt.', rank: 37753, source: SRC },
    { university: 'Gazi Üni.', major: 'Sınıf Öğrt.', rank: 39852, source: SRC },
    { university: 'Ankara Üni.', major: 'Sınıf Öğrt.', rank: 43570, source: SRC },
    { university: 'Ege Üni.', major: 'Sınıf Öğrt.', rank: 47234, source: SRC },
    { university: 'Marmara Üni.', major: 'Sınıf Öğrt.', rank: 49899, source: SRC },
    { university: 'Anadolu Üni.', major: 'Sınıf Öğrt.', rank: 50207, source: SRC },
    { university: 'Ege Üni.', major: 'İktisat (%30 İng.)', rank: 64588, source: SRC },
    { university: 'Ege Üni.', major: 'İşletme (%30 İng.)', rank: 69945, source: SRC },
    { university: 'Anadolu Üni.', major: 'İktisat (İng.)', rank: 83876, source: SRC },
    { university: 'Dokuz Eylül Üni.', major: 'İktisat', rank: 118087, source: SRC },
    { university: 'Anadolu Üni.', major: 'İşletme', rank: 119218, source: SRC },
    { university: 'Anadolu Üni.', major: 'İktisat (Türkçe)', rank: 131036, source: SRC },
    { university: 'Dokuz Eylül Üni.', major: 'İşletme', rank: 140949, source: SRC },
    { university: 'Pamukkale Üni.', major: 'İşletme (İng.)', rank: 145903, source: SRC },
    { university: 'Pamukkale Üni.', major: 'İşletme', rank: 200853, source: SRC },
    { university: 'Dokuz Eylül Üni.', major: 'İktisat (İng.)', rank: 260108, source: SRC },
    { university: 'Erciyes Üni.', major: 'İşletme', rank: 267236, source: SRC },
    { university: 'KTÜ', major: 'İşletme', rank: 272175, source: SRC },
    { university: 'Selçuk Üni.', major: 'İşletme', rank: 274902, source: SRC },
    { university: 'KTÜ', major: 'İktisat', rank: 303401, source: SRC },
    { university: 'Selçuk Üni.', major: 'İktisat', rank: 304086, source: SRC },
    { university: 'Erciyes Üni.', major: 'İktisat', rank: 331428, source: SRC },
    { university: 'Sivas Cumhuriyet Üni.', major: 'İşletme', rank: 539221, source: SRC },
    { university: 'Sivas Cumhuriyet Üni.', major: 'İktisat', rank: 603285, source: SRC },
  ],
  SOZ: [
    { university: 'Boğaziçi Üni.', major: 'Okul Öncesi Öğrt. (İng.)', rank: 1364, source: SRC },
    { university: 'Gazi Üni.', major: 'Okul Öncesi Öğrt.', rank: 6042, source: SRC },
    { university: 'Marmara Üni.', major: 'Radyo, TV ve Sinema', rank: 6237, source: SRC },
    { university: 'Ankara Üni.', major: 'Okul Öncesi Öğrt.', rank: 6889, source: SRC },
    { university: 'Ege Üni.', major: 'Okul Öncesi Öğrt.', rank: 6948, source: SRC },
    { university: 'Marmara Üni.', major: 'Okul Öncesi Öğrt.', rank: 7482, source: SRC },
    { university: 'İstanbul Üni.', major: 'Radyo, TV ve Sinema', rank: 8175, source: SRC },
    { university: 'Hacettepe Üni.', major: 'Türkçe Öğrt.', rank: 8780, source: SRC },
    { university: 'Dokuz Eylül Üni.', major: 'Okul Öncesi Öğrt.', rank: 8852, source: SRC },
    { university: 'YTÜ', major: 'Türkçe Öğrt.', rank: 11369, source: SRC },
    { university: 'Ankara Üni.', major: 'Radyo, TV ve Sinema', rank: 11578, source: SRC },
    { university: 'Ege Üni.', major: 'Türkçe Öğrt.', rank: 13892, source: SRC },
    { university: 'Gazi Üni.', major: 'Türkçe Öğrt.', rank: 14494, source: SRC },
    { university: 'Marmara Üni.', major: 'Türkçe Öğrt.', rank: 14640, source: SRC },
    { university: 'Dokuz Eylül Üni.', major: 'Türkçe Öğrt.', rank: 17819, source: SRC },
    { university: 'Marmara Üni.', major: 'Tarih Öğrt.', rank: 18014, source: SRC },
    { university: 'Ege Üni.', major: 'Radyo, TV ve Sinema', rank: 20798, source: SRC },
    { university: 'Gazi Üni.', major: 'Tarih Öğrt.', rank: 21317, source: SRC },
    { university: 'Gazi Üni.', major: 'Coğrafya Öğrt.', rank: 21595, source: SRC },
    { university: 'Ege Üni.', major: 'Türk Dili ve Ed.', rank: 33937, source: SRC },
    { university: 'Ege Üni.', major: 'Sosyal Bilgiler Öğrt.', rank: 41018, source: SRC },
    { university: 'Dokuz Eylül Üni.', major: 'Tarih Öğrt.', rank: 42601, source: SRC },
    { university: 'Ege Üni.', major: 'Gazetecilik', rank: 51475, source: SRC },
    { university: 'Dokuz Eylül Üni.', major: 'Radyo, TV ve Sinema', rank: 56341, source: SRC },
    { university: 'Gaziantep Üni.', major: 'Türk Dili ve Ed.', rank: 105516, source: SRC },
    { university: 'Çukurova Üni.', major: 'Radyo, TV ve Sinema', rank: 122692, source: SRC },
    { university: 'Selçuk Üni.', major: 'Türk Dili ve Ed.', rank: 125443, source: SRC },
    { university: 'Erciyes Üni.', major: 'Türk Dili ve Ed.', rank: 133368, source: SRC },
    { university: 'Atatürk Üni.', major: 'Türk Dili ve Ed.', rank: 216111, source: SRC },
    { university: 'Selçuk Üni.', major: 'Gazetecilik', rank: 256805, source: SRC },
    { university: 'Sivas Cumhuriyet Üni.', major: 'Türk Dili ve Ed.', rank: 260565, source: SRC },
    { university: 'Erciyes Üni.', major: 'Gazetecilik', rank: 291643, source: SRC },
    { university: 'Atatürk Üni.', major: 'Gazetecilik', rank: 422736, source: SRC },
    { university: 'Sivas Cumhuriyet Üni.', major: 'Gazetecilik', rank: 500543, source: SRC },
    { university: 'Kafkas Üni.', major: 'Türk Dili ve Ed.', rank: 507991, source: SRC },
    { university: 'Fırat Üni.', major: 'Gazetecilik', rank: 566584, source: SRC },
  ],
  DIL: [
    { university: 'Boğaziçi Üni.', major: 'Çeviribilim (İng.)', rank: 1823, source: SRC },
    { university: 'Boğaziçi Üni.', major: 'İngiliz Dili ve Ed.', rank: 2435, source: SRC },
    { university: 'Boğaziçi Üni.', major: 'Dilbilimi', rank: 2580, source: SRC },
    { university: 'Boğaziçi Üni.', major: 'İngilizce Öğrt.', rank: 2892, source: SRC },
    { university: 'Galatasaray Üni.', major: 'Fransız Dili ve Ed.', rank: 3164, source: SRC },
    { university: 'ODTÜ', major: 'İngilizce Öğrt.', rank: 3171, source: SRC },
    { university: 'Hacettepe Üni.', major: 'İng. Mütercim-Terc.', rank: 4184, source: SRC },
    { university: 'Hacettepe Üni.', major: 'İngilizce Öğrt.', rank: 4187, source: SRC },
    { university: 'YTÜ', major: 'İngilizce Öğrt.', rank: 4612, source: SRC },
    { university: 'Hacettepe Üni.', major: 'İngiliz Dili ve Ed.', rank: 4614, source: SRC },
    { university: 'Gazi Üni.', major: 'İngilizce Öğrt.', rank: 5804, source: SRC },
    { university: 'Marmara Üni.', major: 'İngilizce Öğrt.', rank: 6578, source: SRC },
    { university: 'Hacettepe Üni.', major: 'Amerikan Kültürü ve Ed.', rank: 6711, source: SRC },
    { university: 'Anadolu Üni.', major: 'İngilizce Öğrt.', rank: 7086, source: SRC },
    { university: 'İstanbul Üni.', major: 'İngiliz Dili ve Ed.', rank: 7341, source: SRC },
    { university: 'Ankara Üni.', major: 'İngiliz Dili ve Ed.', rank: 7516, source: SRC },
    { university: 'Dokuz Eylül Üni.', major: 'İngilizce Öğrt.', rank: 7965, source: SRC },
    { university: 'Marmara Üni.', major: 'İngiliz Dili ve Ed.', rank: 8272, source: SRC },
    { university: 'İÜ-Cerrahpaşa', major: 'İngilizce Öğrt.', rank: 8281, source: SRC },
    { university: 'Hacettepe Üni.', major: 'Fransız Dili ve Ed.', rank: 9138, source: SRC },
    { university: 'Türk-Alman Üni.', major: 'Alman Dili ve Ed.', rank: 9484, source: SRC },
    { university: 'Ankara Üni.', major: 'Amerikan Kültürü ve Ed.', rank: 9688, source: SRC },
    { university: 'Ege Üni.', major: 'İngiliz Dili ve Ed.', rank: 10037, source: SRC },
    { university: 'Hacettepe Üni.', major: 'Alman Dili ve Ed.', rank: 10616, source: SRC },
    { university: 'İstanbul Üni.', major: 'Fransız Dili ve Ed.', rank: 12927, source: SRC },
    { university: 'Ankara Üni.', major: 'Fransız Dili ve Ed.', rank: 14024, source: SRC },
    { university: 'İstanbul Üni.', major: 'Alman Dili ve Ed.', rank: 14127, source: SRC },
    { university: 'Ankara Üni.', major: 'Alman Dili ve Ed.', rank: 14529, source: SRC },
    { university: 'İstanbul Üni.', major: 'Rus Dili ve Ed.', rank: 14771, source: SRC },
    { university: 'Marmara Üni.', major: 'Alman Dili ve Ed.', rank: 15008, source: SRC },
    { university: 'Ankara Üni.', major: 'Rus Dili ve Ed.', rank: 15310, source: SRC },
    { university: 'Ege Üni.', major: 'Alman Dili ve Ed.', rank: 16960, source: SRC },
    { university: 'Akdeniz Üni.', major: 'Alman Dili ve Ed.', rank: 18361, source: SRC },
    { university: 'Akdeniz Üni.', major: 'Rus Dili ve Ed.', rank: 19635, source: SRC },
    { university: 'Hacı Bayram Veli Üni.', major: 'Fransız Dili ve Ed.', rank: 20907, source: SRC },
    { university: 'Hakkari Üni.', major: 'İngilizce Öğrt.', rank: 29351, source: SRC },
    { university: 'Atatürk Üni.', major: 'Amerikan Kültürü ve Ed.', rank: 36430, source: SRC },
    { university: 'Selçuk Üni.', major: 'Alman Dili ve Ed.', rank: 37294, source: SRC },
    { university: 'Selçuk Üni.', major: 'Rus Dili ve Ed.', rank: 39871, source: SRC },
    { university: 'Atatürk Üni.', major: 'Alman Dili ve Ed.', rank: 50817, source: SRC },
    { university: 'Sivas Cumhuriyet Üni.', major: 'Alman Dili ve Ed.', rank: 52858, source: SRC },
    { university: 'Fırat Üni.', major: 'Alman Dili ve Ed.', rank: 56701, source: SRC },
  ],
};

/**
 * Ham sınav puanından (100–500) 2026-YKS ÖSYM yığınsal dağılım tablosu
 * üzerinde log-lineer interpolasyon ile tahmini başarı sırasını döndürür.
 * 100 puanın altı / baraj altı durumlar için null döner.
 */
export function estimateRankFromRawScore(
  track: TrackId,
  rawScore: number,
  meetsThreshold = true
): number | null {
  if (!meetsThreshold || !Number.isFinite(rawScore) || rawScore < 100) {
    return null;
  }

  const table = OSYM_2026_DISTRIBUTION[track];
  const clamped = Math.min(500, Math.max(100, rawScore));

  if (clamped >= 500) {
    return table[table.length - 1].count;
  }
  if (clamped <= 100) {
    return table[0].count;
  }

  for (let i = 0; i < table.length - 1; i++) {
    const low = table[i];
    const high = table[i + 1];
    if (clamped >= low.rawScore && clamped <= high.rawScore) {
      const t = (clamped - low.rawScore) / (high.rawScore - low.rawScore);
      const logCount = Math.log(low.count) * (1 - t) + Math.log(high.count) * t;
      return Math.max(1, Math.round(Math.exp(logCount)));
    }
  }

  return table[0].count;
}

/**
 * Türkçe binlik ayraçlı başarı sırası biçimlendirme (örn: 58.728).
 */
export function formatRankTr(rank: number): string {
  return Math.max(1, Math.round(rank)).toLocaleString('tr-TR');
}

/**
 * Tahmini başarı sırasına göre 2026-YKS'de girilebilir en yakın üniversite-bölüm
 * eşleşmesini döndürür (program.rank >= estimatedRank).
 */
export function findMostLikelyProgram(
  track: TrackId,
  estimatedRank: number | null
): ProgramMatchResult {
  if (estimatedRank === null || !Number.isFinite(estimatedRank)) {
    return { match: null, note: 'Baraj altı' };
  }

  const list = PROGRAM_CUTOFFS_2026[track];
  const match = list.find((p) => p.rank >= estimatedRank) ?? null;

  if (!match) {
    return {
      match: null,
      note: 'Alt sıralardaki devlet veya açıköğretim programları',
    };
  }

  return { match };
}
