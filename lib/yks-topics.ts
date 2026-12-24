import type { TrackId } from './yks-data';

/**
 * 2027 YKS KONU VERİSİ — TEK DÜZENLENEBİLİR DOSYA
 *
 * UYARI: Bu liste, 17 Aralık 2026 tarihli MEB/TTKB dokümanına ilişkin ikincil
 * özetlerden derlenmiştir ("summary, not verified against official outcomes").
 * Resmi kazanımlara karşı doğrulanmamıştır. Soru sayıları önceki sınavlara
 * dayanmaktadır; 2027 ÖSYM kılavuzu yayımlandığında doğrulanmalıdır.
 *
 * ÖNEMLİ: Aşağıdaki konularda yalnızca verilen özet listedeki başlıklar yer alır;
 * hafızadan ek konu eklenmemiştir. Önkoşul bağlantıları muhafazakâr biçimde
 * çıkarılmış olup `prerequisitesInferred: true` ile işaretlenmiştir.
 */

export const TOPIC_DATA_NOTICE =
  'Özet veri, resmi kazanımlara karşı doğrulanmamıştır (17 Aralık 2026 MEB/TTKB dokümanı ikincil özetleri). Soru sayıları önceki sınavlara dayanır; 2027 ÖSYM kılavuzuyla doğrulanmalıdır.';

export const YDT_DISTRIBUTION_NOTICE =
  'YDT soru tipi dağılımı önceki sınavlara göre varsayılandır; resmi 2027 dağılımı değildir.';

export const EXAM_DATES_2027 = {
  tyt: '2027-06-19',
  ayt: '2027-06-20',
  ydt: '2027-06-20',
} as const;

export type PlannerSubjectKey =
  | 'tyt_tr'
  | 'tyt_mat'
  | 'tyt_tar'
  | 'tyt_cog'
  | 'tyt_fel'
  | 'tyt_din'
  | 'tyt_fiz'
  | 'tyt_kim'
  | 'tyt_biy'
  | 'ayt_mat'
  | 'ayt_fiz'
  | 'ayt_kim'
  | 'ayt_biy'
  | 'ayt_edb'
  | 'ayt_tar'
  | 'ayt_cog'
  | 'ayt_fel'
  | 'ayt_din'
  | 'ydt';

export interface PlannerSubjectRow {
  key: PlannerSubjectKey;
  label: string;
  shortLabel: string;
  exam: 'TYT' | 'AYT' | 'YDT';
  /** Default question count C used in the per-subject exponential net-gain curve */
  questionCount: number;
  /** Optional track-specific question count (EA takes Sos-1 only, SÖZ takes Sos-1 + Sos-2) */
  questionCountByTrack?: Partial<Record<TrackId, number>>;
  /** Assumed effective hours per net at r = 0.5 [Varsayım] */
  baseHoursPerNet: number;
  /** Share of exam score within a given track (normalized per track) */
  weightShare: Partial<Record<TrackId, number>>;
  cognitiveLoad: 'high' | 'medium';
  isMath: boolean;
  isYdt?: boolean;
  /** Default assumed starting net for onboarding prefill */
  defaultCurrentRatio: number;
  defaultTargetRatio: number;
}

export interface TopicDefinition {
  id: string;
  subjectKey: PlannerSubjectKey;
  name: string;
  subGroup?: 'Geometri' | 'Matematik' | 'YDT';
  /** Prerequisite topic IDs (must be solid before scheduling this topic) */
  prerequisites: string[];
  /** Explicit flag indicating prerequisites were inferred rather than stated in MEB doc */
  prerequisitesInferred: boolean;
  /** Default exam weight used ONLY for YDT question types unless overridden in PAST_OSYM_TOPIC_WEIGHTS */
  defaultExamWeight?: number;
  /** True for YDT Vocabulary (short daily spaced review, never interleaved) */
  isVocabulary?: boolean;
}

/**
 * Geçmiş ÖSYM sınavlarından sayılan konu soru ağırlıkları (düzenlenebilir veri alanı).
 *
 * Boş bırakıldığı sürece (`{}`), TYT ve AYT konuları eşit ağırlıklı sayılır ve
 * arayüzde bu durum açıkça belirtilir. YDT için aşağıdaki varsayılan dağılım
 * (`defaultExamWeight`) kullanılır; buraya girilen değerler YDT dahil her dersi ezer.
 *
 * Örnek kullanım:
 *   tyt_tr_paragraf: 24,
 *   ayt_mat_turev: 4,
 *   ydt_reading: 15,
 */
export const PAST_OSYM_TOPIC_WEIGHTS: Partial<Record<string, number>> = {};

export const HAS_PAST_OSYM_WEIGHTS = Object.keys(PAST_OSYM_TOPIC_WEIGHTS).length > 0;

/** Default YDT question counts from earlier exams (sum = 80, NOT official 2027 distribution) */
export const DEFAULT_YDT_QUESTION_COUNTS: Record<string, number> = {
  ydt_vocab: 5,
  ydt_grammar: 10,
  ydt_cloze: 5,
  ydt_sentence_comp: 8,
  ydt_en_tr: 6,
  ydt_tr_en: 6,
  ydt_reading: 15,
  ydt_dialogue: 5,
  ydt_restatement: 5,
  ydt_situation: 5,
  ydt_para_comp: 5,
  ydt_irrelevant: 5,
};

export const PLANNER_SUBJECT_ROWS: Record<PlannerSubjectKey, PlannerSubjectRow> = {
  // TYT (120)
  tyt_tr: {
    key: 'tyt_tr',
    label: 'TYT Türkçe',
    shortLabel: 'TYT Türkçe',
    exam: 'TYT',
    questionCount: 40,
    baseHoursPerNet: 6.0,
    weightShare: { SAY: 0.132, EA: 0.132, SOZ: 0.132, DIL: 0.132 },
    cognitiveLoad: 'medium',
    isMath: false,
    defaultCurrentRatio: 0.6,
    defaultTargetRatio: 0.85,
  },
  tyt_mat: {
    key: 'tyt_mat',
    label: 'TYT Matematik',
    shortLabel: 'TYT Mat',
    exam: 'TYT',
    questionCount: 40,
    baseHoursPerNet: 8.5,
    weightShare: { SAY: 0.132, EA: 0.132, SOZ: 0.132, DIL: 0.132 },
    cognitiveLoad: 'high',
    isMath: true,
    defaultCurrentRatio: 0.4,
    defaultTargetRatio: 0.75,
  },
  tyt_tar: {
    key: 'tyt_tar',
    label: 'TYT Tarih',
    shortLabel: 'TYT Tarih',
    exam: 'TYT',
    questionCount: 5,
    baseHoursPerNet: 4.0,
    weightShare: { SAY: 0.017, EA: 0.017, SOZ: 0.017, DIL: 0.017 },
    cognitiveLoad: 'medium',
    isMath: false,
    defaultCurrentRatio: 0.5,
    defaultTargetRatio: 0.8,
  },
  tyt_cog: {
    key: 'tyt_cog',
    label: 'TYT Coğrafya',
    shortLabel: 'TYT Coğrafya',
    exam: 'TYT',
    questionCount: 5,
    baseHoursPerNet: 4.0,
    weightShare: { SAY: 0.017, EA: 0.017, SOZ: 0.017, DIL: 0.017 },
    cognitiveLoad: 'medium',
    isMath: false,
    defaultCurrentRatio: 0.5,
    defaultTargetRatio: 0.8,
  },
  tyt_fel: {
    key: 'tyt_fel',
    label: 'TYT Felsefe',
    shortLabel: 'TYT Felsefe',
    exam: 'TYT',
    questionCount: 5,
    baseHoursPerNet: 3.5,
    weightShare: { SAY: 0.017, EA: 0.017, SOZ: 0.017, DIL: 0.017 },
    cognitiveLoad: 'medium',
    isMath: false,
    defaultCurrentRatio: 0.5,
    defaultTargetRatio: 0.8,
  },
  tyt_din: {
    key: 'tyt_din',
    label: 'TYT Din Kültürü',
    shortLabel: 'TYT Din',
    exam: 'TYT',
    questionCount: 5,
    baseHoursPerNet: 3.0,
    weightShare: { SAY: 0.017, EA: 0.017, SOZ: 0.017, DIL: 0.017 },
    cognitiveLoad: 'medium',
    isMath: false,
    defaultCurrentRatio: 0.6,
    defaultTargetRatio: 0.8,
  },
  tyt_fiz: {
    key: 'tyt_fiz',
    label: 'TYT Fizik',
    shortLabel: 'TYT Fizik',
    exam: 'TYT',
    questionCount: 7,
    baseHoursPerNet: 5.5,
    weightShare: { SAY: 0.0238, EA: 0.0238, SOZ: 0.0238, DIL: 0.0238 },
    cognitiveLoad: 'high',
    isMath: false,
    defaultCurrentRatio: 0.43,
    defaultTargetRatio: 0.8,
  },
  tyt_kim: {
    key: 'tyt_kim',
    label: 'TYT Kimya',
    shortLabel: 'TYT Kimya',
    exam: 'TYT',
    questionCount: 7,
    baseHoursPerNet: 4.8,
    weightShare: { SAY: 0.0238, EA: 0.0238, SOZ: 0.0238, DIL: 0.0238 },
    cognitiveLoad: 'high',
    isMath: false,
    defaultCurrentRatio: 0.43,
    defaultTargetRatio: 0.8,
  },
  tyt_biy: {
    key: 'tyt_biy',
    label: 'TYT Biyoloji',
    shortLabel: 'TYT Biyoloji',
    exam: 'TYT',
    questionCount: 6,
    baseHoursPerNet: 4.5,
    weightShare: { SAY: 0.0204, EA: 0.0204, SOZ: 0.0204, DIL: 0.0204 },
    cognitiveLoad: 'medium',
    isMath: false,
    defaultCurrentRatio: 0.5,
    defaultTargetRatio: 0.83,
  },

  // AYT (160 pool across tracks)
  ayt_mat: {
    key: 'ayt_mat',
    label: 'AYT Matematik',
    shortLabel: 'AYT Mat',
    exam: 'AYT',
    questionCount: 40,
    baseHoursPerNet: 11.0,
    weightShare: { SAY: 0.3, EA: 0.3 },
    cognitiveLoad: 'high',
    isMath: true,
    defaultCurrentRatio: 0.35,
    defaultTargetRatio: 0.75,
  },
  ayt_fiz: {
    key: 'ayt_fiz',
    label: 'AYT Fizik',
    shortLabel: 'AYT Fizik',
    exam: 'AYT',
    questionCount: 14,
    baseHoursPerNet: 10.5,
    weightShare: { SAY: 0.105 },
    cognitiveLoad: 'high',
    isMath: false,
    defaultCurrentRatio: 0.36,
    defaultTargetRatio: 0.78,
  },
  ayt_kim: {
    key: 'ayt_kim',
    label: 'AYT Kimya',
    shortLabel: 'AYT Kimya',
    exam: 'AYT',
    questionCount: 13,
    baseHoursPerNet: 9.5,
    weightShare: { SAY: 0.0975 },
    cognitiveLoad: 'high',
    isMath: false,
    defaultCurrentRatio: 0.38,
    defaultTargetRatio: 0.77,
  },
  ayt_biy: {
    key: 'ayt_biy',
    label: 'AYT Biyoloji',
    shortLabel: 'AYT Biyoloji',
    exam: 'AYT',
    questionCount: 13,
    baseHoursPerNet: 9.0,
    weightShare: { SAY: 0.0975 },
    cognitiveLoad: 'medium',
    isMath: false,
    defaultCurrentRatio: 0.38,
    defaultTargetRatio: 0.77,
  },
  ayt_edb: {
    key: 'ayt_edb',
    label: 'AYT Edebiyat',
    shortLabel: 'AYT Edebiyat',
    exam: 'AYT',
    questionCount: 24,
    baseHoursPerNet: 6.0,
    weightShare: { EA: 0.18, SOZ: 0.12 },
    cognitiveLoad: 'medium',
    isMath: false,
    defaultCurrentRatio: 0.45,
    defaultTargetRatio: 0.79,
  },
  ayt_tar: {
    key: 'ayt_tar',
    label: 'AYT Tarih',
    shortLabel: 'AYT Tarih',
    exam: 'AYT',
    questionCount: 21,
    questionCountByTrack: { EA: 10, SOZ: 21 },
    baseHoursPerNet: 5.5,
    weightShare: { EA: 0.075, SOZ: 0.1575 },
    cognitiveLoad: 'medium',
    isMath: false,
    defaultCurrentRatio: 0.45,
    defaultTargetRatio: 0.8,
  },
  ayt_cog: {
    key: 'ayt_cog',
    label: 'AYT Coğrafya',
    shortLabel: 'AYT Coğrafya',
    exam: 'AYT',
    questionCount: 17,
    questionCountByTrack: { EA: 6, SOZ: 17 },
    baseHoursPerNet: 5.0,
    weightShare: { EA: 0.045, SOZ: 0.1275 },
    cognitiveLoad: 'medium',
    isMath: false,
    defaultCurrentRatio: 0.5,
    defaultTargetRatio: 0.8,
  },
  ayt_fel: {
    key: 'ayt_fel',
    label: 'AYT Felsefe Grubu',
    shortLabel: 'AYT Felsefe',
    exam: 'AYT',
    questionCount: 12,
    baseHoursPerNet: 5.5,
    weightShare: { SOZ: 0.12 },
    cognitiveLoad: 'medium',
    isMath: false,
    defaultCurrentRatio: 0.45,
    defaultTargetRatio: 0.8,
  },
  ayt_din: {
    key: 'ayt_din',
    label: 'AYT Din / Ek Felsefe',
    shortLabel: 'AYT Din',
    exam: 'AYT',
    questionCount: 6,
    baseHoursPerNet: 4.5,
    weightShare: { SOZ: 0.075 },
    cognitiveLoad: 'medium',
    isMath: false,
    defaultCurrentRatio: 0.5,
    defaultTargetRatio: 0.83,
  },

  // YDT English (80 questions, 120 minutes)
  ydt: {
    key: 'ydt',
    label: 'YDT İngilizce',
    shortLabel: 'YDT İng.',
    exam: 'YDT',
    questionCount: 80,
    baseHoursPerNet: 4.0,
    weightShare: { DIL: 0.6 },
    cognitiveLoad: 'medium',
    isMath: false,
    isYdt: true,
    defaultCurrentRatio: 0.58,
    defaultTargetRatio: 0.85,
  },
};

export const PLANNER_TRACK_SUBJECTS: Record<TrackId, PlannerSubjectKey[]> = {
  SAY: ['tyt_tr', 'tyt_mat', 'tyt_tar', 'tyt_cog', 'tyt_fel', 'tyt_din', 'tyt_fiz', 'tyt_kim', 'tyt_biy', 'ayt_mat', 'ayt_fiz', 'ayt_kim', 'ayt_biy'],
  EA: ['tyt_tr', 'tyt_mat', 'tyt_tar', 'tyt_cog', 'tyt_fel', 'tyt_din', 'tyt_fiz', 'tyt_kim', 'tyt_biy', 'ayt_mat', 'ayt_edb', 'ayt_tar', 'ayt_cog'],
  SOZ: ['tyt_tr', 'tyt_mat', 'tyt_tar', 'tyt_cog', 'tyt_fel', 'tyt_din', 'tyt_fiz', 'tyt_kim', 'tyt_biy', 'ayt_edb', 'ayt_tar', 'ayt_cog', 'ayt_fel', 'ayt_din'],
  DIL: ['tyt_tr', 'tyt_mat', 'tyt_tar', 'tyt_cog', 'tyt_fel', 'tyt_din', 'tyt_fiz', 'tyt_kim', 'tyt_biy', 'ydt'],
};

export function getRowQuestionCount(subjectKey: PlannerSubjectKey, track: TrackId): number {
  const row = PLANNER_SUBJECT_ROWS[subjectKey];
  return row.questionCountByTrack?.[track] ?? row.questionCount;
}

export const TOPICS: TopicDefinition[] = [
  // ======================== TYT TÜRKÇE (40) ========================
  { id: 'tyt_tr_anlam', subjectKey: 'tyt_tr', name: 'Sözcükte ve cümlede anlam', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_tr_paragraf', subjectKey: 'tyt_tr', name: 'Paragraf', prerequisites: ['tyt_tr_anlam'], prerequisitesInferred: true },
  { id: 'tyt_tr_anlatim', subjectKey: 'tyt_tr', name: 'Anlatım biçimleri', prerequisites: ['tyt_tr_paragraf'], prerequisitesInferred: true },
  { id: 'tyt_tr_ses', subjectKey: 'tyt_tr', name: 'Ses bilgisi', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_tr_yazim', subjectKey: 'tyt_tr', name: 'Yazım ve noktalama', prerequisites: ['tyt_tr_ses'], prerequisitesInferred: true },
  { id: 'tyt_tr_yapi', subjectKey: 'tyt_tr', name: 'Sözcükte yapı ve türler', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_tr_isim', subjectKey: 'tyt_tr', name: 'İsim, sıfat, zamir, zarf', prerequisites: ['tyt_tr_yapi'], prerequisitesInferred: true },
  { id: 'tyt_tr_edat', subjectKey: 'tyt_tr', name: 'Edat, bağlaç, ünlem', prerequisites: ['tyt_tr_yapi'], prerequisitesInferred: true },
  { id: 'tyt_tr_fiil', subjectKey: 'tyt_tr', name: 'Fiil, ek fiil, fiilimsi', prerequisites: ['tyt_tr_yapi'], prerequisitesInferred: true },
  { id: 'tyt_tr_cati', subjectKey: 'tyt_tr', name: 'Çatı', prerequisites: ['tyt_tr_fiil'], prerequisitesInferred: true },
  { id: 'tyt_tr_ogeler', subjectKey: 'tyt_tr', name: 'Cümlenin ögeleri ve türleri', prerequisites: ['tyt_tr_isim', 'tyt_tr_fiil'], prerequisitesInferred: true },
  { id: 'tyt_tr_bozukluk', subjectKey: 'tyt_tr', name: 'Anlatım bozukluğu', prerequisites: ['tyt_tr_ogeler'], prerequisitesInferred: true },

  // ======================== TYT MATEMATİK (40, geometri dahil) ========================
  { id: 'tyt_mat_temel', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'Temel kavramlar, basamak', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_mat_bolune', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'Bölünebilme, EBOB-EKOK', prerequisites: ['tyt_mat_temel'], prerequisitesInferred: true },
  { id: 'tyt_mat_rasyonel', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'Rasyonel sayılar', prerequisites: ['tyt_mat_temel'], prerequisitesInferred: true },
  { id: 'tyt_mat_esit_mutlak', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'Eşitsizlik, mutlak değer', prerequisites: ['tyt_mat_rasyonel'], prerequisitesInferred: true },
  { id: 'tyt_mat_uslu_koklu', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'Üslü, köklü', prerequisites: ['tyt_mat_rasyonel'], prerequisitesInferred: true },
  { id: 'tyt_mat_carpan', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'Çarpanlara ayırma', prerequisites: ['tyt_mat_uslu_koklu'], prerequisitesInferred: true },
  { id: 'tyt_mat_oran', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'Oran-orantı', prerequisites: ['tyt_mat_rasyonel'], prerequisitesInferred: true },
  { id: 'tyt_mat_denklem', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'Denklemler', prerequisites: ['tyt_mat_esit_mutlak', 'tyt_mat_carpan'], prerequisitesInferred: true },
  { id: 'tyt_mat_problem', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'Sayı, kesir, yaş, hareket, yüzde, kâr-zarar, karışım, işçi problemleri', prerequisites: ['tyt_mat_oran', 'tyt_mat_denklem'], prerequisitesInferred: true },
  { id: 'tyt_mat_kumeler', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'Kümeler', prerequisites: ['tyt_mat_temel'], prerequisitesInferred: true },
  { id: 'tyt_mat_mantik_fonk', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'Mantık, fonksiyonlar', prerequisites: ['tyt_mat_kumeler', 'tyt_mat_denklem'], prerequisitesInferred: true },
  { id: 'tyt_mat_polinom', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'Polinom', prerequisites: ['tyt_mat_mantik_fonk', 'tyt_mat_carpan'], prerequisitesInferred: true },
  { id: 'tyt_mat_ikinci', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'İkinci derece denklemler', prerequisites: ['tyt_mat_carpan', 'tyt_mat_denklem'], prerequisitesInferred: true },
  { id: 'tyt_mat_sayma_olas', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'Sayma, olasılık', prerequisites: ['tyt_mat_kumeler'], prerequisitesInferred: true },
  { id: 'tyt_mat_veri', subjectKey: 'tyt_mat', subGroup: 'Matematik', name: 'Veri', prerequisites: ['tyt_mat_oran'], prerequisitesInferred: true },
  // TYT Geometri
  { id: 'tyt_geo_acilar', subjectKey: 'tyt_mat', subGroup: 'Geometri', name: 'Açılar', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_geo_dik_ucgen', subjectKey: 'tyt_mat', subGroup: 'Geometri', name: 'Dik ve özel üçgenler', prerequisites: ['tyt_geo_acilar'], prerequisitesInferred: true },
  { id: 'tyt_geo_aciortay', subjectKey: 'tyt_mat', subGroup: 'Geometri', name: 'Açıortay, kenarortay', prerequisites: ['tyt_geo_dik_ucgen'], prerequisitesInferred: true },
  { id: 'tyt_geo_benzerlik', subjectKey: 'tyt_mat', subGroup: 'Geometri', name: 'Eşlik, benzerlik, alan', prerequisites: ['tyt_geo_dik_ucgen'], prerequisitesInferred: true },
  { id: 'tyt_geo_aci_kenar', subjectKey: 'tyt_mat', subGroup: 'Geometri', name: 'Açı-kenar', prerequisites: ['tyt_geo_acilar'], prerequisitesInferred: true },
  { id: 'tyt_geo_cokgen', subjectKey: 'tyt_mat', subGroup: 'Geometri', name: 'Çokgenler', prerequisites: ['tyt_geo_acilar'], prerequisitesInferred: true },
  { id: 'tyt_geo_dortgen', subjectKey: 'tyt_mat', subGroup: 'Geometri', name: 'Dörtgenler', prerequisites: ['tyt_geo_cokgen', 'tyt_geo_benzerlik'], prerequisitesInferred: true },
  { id: 'tyt_geo_cember', subjectKey: 'tyt_mat', subGroup: 'Geometri', name: 'Çember, daire', prerequisites: ['tyt_geo_dik_ucgen'], prerequisitesInferred: true },
  { id: 'tyt_geo_analitik', subjectKey: 'tyt_mat', subGroup: 'Geometri', name: 'Analitik', prerequisites: ['tyt_geo_benzerlik', 'tyt_mat_denklem'], prerequisitesInferred: true },
  { id: 'tyt_geo_kati', subjectKey: 'tyt_mat', subGroup: 'Geometri', name: 'Katı cisimler', prerequisites: ['tyt_geo_dortgen', 'tyt_geo_cember'], prerequisitesInferred: true },

  // ======================== TYT TARİH (5) ========================
  { id: 'tyt_tar_zaman', subjectKey: 'tyt_tar', name: 'Tarih ve zaman', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_tar_ilkcag', subjectKey: 'tyt_tar', name: 'İlk Çağ', prerequisites: ['tyt_tar_zaman'], prerequisitesInferred: true },
  { id: 'tyt_tar_turk', subjectKey: 'tyt_tar', name: 'İlk Türk dünyası', prerequisites: ['tyt_tar_ilkcag'], prerequisitesInferred: true },
  { id: 'tyt_tar_islam', subjectKey: 'tyt_tar', name: 'İslam ve Türk-İslam', prerequisites: ['tyt_tar_turk'], prerequisitesInferred: true },
  { id: 'tyt_tar_selcuklu', subjectKey: 'tyt_tar', name: 'Selçuklu', prerequisites: ['tyt_tar_islam'], prerequisitesInferred: true },
  { id: 'tyt_tar_osmanli', subjectKey: 'tyt_tar', name: 'Osmanlı kuruluş, kültür, modernleşme, 20. yy başı', prerequisites: ['tyt_tar_selcuklu'], prerequisitesInferred: true },
  { id: 'tyt_tar_avrupa', subjectKey: 'tyt_tar', name: 'Avrupa', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_tar_ww1', subjectKey: 'tyt_tar', name: 'I. Dünya Savaşı', prerequisites: ['tyt_tar_osmanli', 'tyt_tar_avrupa'], prerequisitesInferred: true },
  { id: 'tyt_tar_milli', subjectKey: 'tyt_tar', name: 'Millî Mücadele', prerequisites: ['tyt_tar_ww1'], prerequisitesInferred: true },
  { id: 'tyt_tar_ilke', subjectKey: 'tyt_tar', name: 'İlke ve inkılaplar', prerequisites: ['tyt_tar_milli'], prerequisitesInferred: true },
  { id: 'tyt_tar_dis', subjectKey: 'tyt_tar', name: 'Dış politika', prerequisites: ['tyt_tar_ilke'], prerequisitesInferred: true },

  // ======================== TYT COĞRAFYA (5) ========================
  { id: 'tyt_cog_doga', subjectKey: 'tyt_cog', name: 'Doğa-insan', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_cog_hareket', subjectKey: 'tyt_cog', name: "Dünya'nın hareketleri", prerequisites: ['tyt_cog_doga'], prerequisitesInferred: true },
  { id: 'tyt_cog_harita', subjectKey: 'tyt_cog', name: 'Konum, harita', prerequisites: ['tyt_cog_hareket'], prerequisitesInferred: true },
  { id: 'tyt_cog_iklim', subjectKey: 'tyt_cog', name: 'İklim', prerequisites: ['tyt_cog_hareket'], prerequisitesInferred: true },
  { id: 'tyt_cog_kuvvet', subjectKey: 'tyt_cog', name: 'İç-dış kuvvetler', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_cog_su_toprak', subjectKey: 'tyt_cog', name: 'Su, toprak, bitki', prerequisites: ['tyt_cog_iklim', 'tyt_cog_kuvvet'], prerequisitesInferred: true },
  { id: 'tyt_cog_tr_sekil', subjectKey: 'tyt_cog', name: 'Türkiye yer şekilleri', prerequisites: ['tyt_cog_kuvvet'], prerequisitesInferred: true },
  { id: 'tyt_cog_nufus', subjectKey: 'tyt_cog', name: 'Nüfus, göç, yerleşme', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_cog_ekonomi', subjectKey: 'tyt_cog', name: 'Ekonomi', prerequisites: ['tyt_cog_nufus'], prerequisitesInferred: true },
  { id: 'tyt_cog_bolge', subjectKey: 'tyt_cog', name: 'Bölgeler, ulaşım', prerequisites: ['tyt_cog_harita'], prerequisitesInferred: true },
  { id: 'tyt_cog_afet', subjectKey: 'tyt_cog', name: 'Afetler, çevre', prerequisites: ['tyt_cog_kuvvet', 'tyt_cog_iklim'], prerequisitesInferred: true },

  // ======================== TYT FELSEFE (5) ========================
  { id: 'tyt_fel_dusunme', subjectKey: 'tyt_fel', name: 'Felsefi düşünme', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_fel_alanlar', subjectKey: 'tyt_fel', name: 'Bilgi, varlık, ahlak, bilim, din, siyaset, sanat felsefesi', prerequisites: ['tyt_fel_dusunme'], prerequisitesInferred: true },

  // ======================== TYT DİN KÜLTÜRÜ (5) ========================
  { id: 'tyt_din_bilgi', subjectKey: 'tyt_din', name: 'Bilgi-inanç', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_din_ibadet', subjectKey: 'tyt_din', name: 'İslam ve ibadet', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_din_ahlak', subjectKey: 'tyt_din', name: 'Ahlak', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_din_allah', subjectKey: 'tyt_din', name: 'Allah-insan', prerequisites: ['tyt_din_bilgi'], prerequisitesInferred: true },
  { id: 'tyt_din_muhammed', subjectKey: 'tyt_din', name: 'Hz. Muhammed', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_din_vahiy', subjectKey: 'tyt_din', name: 'Vahiy-akıl', prerequisites: ['tyt_din_bilgi'], prerequisitesInferred: true },
  { id: 'tyt_din_ahiret', subjectKey: 'tyt_din', name: 'Dünya-ahiret', prerequisites: ['tyt_din_bilgi'], prerequisitesInferred: true },
  { id: 'tyt_din_inanc_mes', subjectKey: 'tyt_din', name: 'İnanç meseleleri', prerequisites: ['tyt_din_bilgi'], prerequisitesInferred: true },
  { id: 'tyt_din_yorumlar', subjectKey: 'tyt_din', name: 'Yorumlar', prerequisites: ['tyt_din_ibadet'], prerequisitesInferred: true },
  { id: 'tyt_din_bilim', subjectKey: 'tyt_din', name: 'Bilim-medeniyet', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_din_guncel', subjectKey: 'tyt_din', name: 'Güncel meseleler', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_din_diger', subjectKey: 'tyt_din', name: 'Diğer dinler', prerequisites: [], prerequisitesInferred: false },

  // ======================== TYT FİZİK (7) ========================
  { id: 'tyt_fiz_giris', subjectKey: 'tyt_fiz', name: 'Fiziğe giriş', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_fiz_madde', subjectKey: 'tyt_fiz', name: 'Madde', prerequisites: ['tyt_fiz_giris'], prerequisitesInferred: true },
  { id: 'tyt_fiz_hareket', subjectKey: 'tyt_fiz', name: 'Hareket-kuvvet', prerequisites: ['tyt_fiz_giris'], prerequisitesInferred: true },
  { id: 'tyt_fiz_enerji', subjectKey: 'tyt_fiz', name: 'İş, güç, enerji', prerequisites: ['tyt_fiz_hareket'], prerequisitesInferred: true },
  { id: 'tyt_fiz_isi', subjectKey: 'tyt_fiz', name: 'Isı', prerequisites: ['tyt_fiz_madde'], prerequisitesInferred: true },
  { id: 'tyt_fiz_elektro', subjectKey: 'tyt_fiz', name: 'Elektrostatik', prerequisites: ['tyt_fiz_giris'], prerequisitesInferred: true },
  { id: 'tyt_fiz_devre', subjectKey: 'tyt_fiz', name: 'Devreler', prerequisites: ['tyt_fiz_elektro'], prerequisitesInferred: true },
  { id: 'tyt_fiz_manyet', subjectKey: 'tyt_fiz', name: 'Manyetizma', prerequisites: ['tyt_fiz_devre'], prerequisitesInferred: true },
  { id: 'tyt_fiz_basinc', subjectKey: 'tyt_fiz', name: 'Basınç, kaldırma', prerequisites: ['tyt_fiz_madde', 'tyt_fiz_hareket'], prerequisitesInferred: true },
  { id: 'tyt_fiz_dalga', subjectKey: 'tyt_fiz', name: 'Dalgalar', prerequisites: ['tyt_fiz_giris'], prerequisitesInferred: true },
  { id: 'tyt_fiz_optik', subjectKey: 'tyt_fiz', name: 'Optik', prerequisites: ['tyt_fiz_dalga'], prerequisitesInferred: true },

  // ======================== TYT KİMYA (7) ========================
  { id: 'tyt_kim_bilim', subjectKey: 'tyt_kim', name: 'Kimya bilimi', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_kim_atom', subjectKey: 'tyt_kim', name: 'Atom, periyodik sistem', prerequisites: ['tyt_kim_bilim'], prerequisitesInferred: true },
  { id: 'tyt_kim_etkilesim', subjectKey: 'tyt_kim', name: 'Etkileşimler', prerequisites: ['tyt_kim_atom'], prerequisitesInferred: true },
  { id: 'tyt_kim_hal', subjectKey: 'tyt_kim', name: 'Maddenin hâlleri', prerequisites: ['tyt_kim_etkilesim'], prerequisitesInferred: true },
  { id: 'tyt_kim_doga', subjectKey: 'tyt_kim', name: 'Doğa ve kimya', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_kim_kanun', subjectKey: 'tyt_kim', name: 'Temel kanunlar', prerequisites: ['tyt_kim_atom'], prerequisitesInferred: true },
  { id: 'tyt_kim_mol', subjectKey: 'tyt_kim', name: 'Mol', prerequisites: ['tyt_kim_kanun'], prerequisitesInferred: true },
  { id: 'tyt_kim_karisim', subjectKey: 'tyt_kim', name: 'Karışımlar', prerequisites: ['tyt_kim_hal'], prerequisitesInferred: true },
  { id: 'tyt_kim_asit', subjectKey: 'tyt_kim', name: 'Asit-baz-tuz', prerequisites: ['tyt_kim_etkilesim', 'tyt_kim_karisim'], prerequisitesInferred: true },
  { id: 'tyt_kim_gunluk', subjectKey: 'tyt_kim', name: 'Günlük hayatta kimya', prerequisites: ['tyt_kim_asit'], prerequisitesInferred: true },

  // ======================== TYT BİYOLOJİ (6) ========================
  { id: 'tyt_biy_ozellik', subjectKey: 'tyt_biy', name: 'Canlıların özellikleri', prerequisites: [], prerequisitesInferred: false },
  { id: 'tyt_biy_bilesik', subjectKey: 'tyt_biy', name: 'Temel bileşikler', prerequisites: ['tyt_biy_ozellik'], prerequisitesInferred: true },
  { id: 'tyt_biy_hucre', subjectKey: 'tyt_biy', name: 'Hücre', prerequisites: ['tyt_biy_bilesik'], prerequisitesInferred: true },
  { id: 'tyt_biy_gecis', subjectKey: 'tyt_biy', name: 'Madde geçişi', prerequisites: ['tyt_biy_hucre'], prerequisitesInferred: true },
  { id: 'tyt_biy_sinif', subjectKey: 'tyt_biy', name: 'Sınıflandırma', prerequisites: ['tyt_biy_hucre'], prerequisitesInferred: true },
  { id: 'tyt_biy_bolunme', subjectKey: 'tyt_biy', name: 'Bölünme', prerequisites: ['tyt_biy_hucre'], prerequisitesInferred: true },
  { id: 'tyt_biy_ureme', subjectKey: 'tyt_biy', name: 'Üreme', prerequisites: ['tyt_biy_bolunme'], prerequisitesInferred: true },
  { id: 'tyt_biy_kalitim', subjectKey: 'tyt_biy', name: 'Kalıtım', prerequisites: ['tyt_biy_bolunme'], prerequisitesInferred: true },
  { id: 'tyt_biy_ekoloji', subjectKey: 'tyt_biy', name: 'Ekoloji', prerequisites: ['tyt_biy_ozellik'], prerequisitesInferred: true },
  { id: 'tyt_biy_cevre', subjectKey: 'tyt_biy', name: 'Çevre sorunları', prerequisites: ['tyt_biy_ekoloji'], prerequisitesInferred: true },

  // ======================== AYT MATEMATİK (40, geometri dahil) ========================
  { id: 'ayt_mat_kumeler', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'Kümeler, mantık', prerequisites: ['tyt_mat_kumeler'], prerequisitesInferred: true },
  { id: 'ayt_mat_denklem', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'Denklem-eşitsizlik', prerequisites: ['tyt_mat_denklem'], prerequisitesInferred: true },
  { id: 'ayt_mat_fonk', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'Fonksiyonlar', prerequisites: ['tyt_mat_mantik_fonk', 'ayt_mat_denklem'], prerequisitesInferred: true },
  { id: 'ayt_mat_polinom', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'Polinom', prerequisites: ['ayt_mat_fonk'], prerequisitesInferred: true },
  { id: 'ayt_mat_ikinci', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'İkinci derece, karmaşık sayılar', prerequisites: ['tyt_mat_ikinci'], prerequisitesInferred: true },
  { id: 'ayt_mat_parabol', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'Parabol', prerequisites: ['ayt_mat_ikinci', 'ayt_mat_fonk'], prerequisitesInferred: true },
  { id: 'ayt_mat_sistemler', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'Sistemler', prerequisites: ['ayt_mat_denklem', 'ayt_mat_ikinci'], prerequisitesInferred: true },
  { id: 'ayt_mat_sayma', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'Sayma, binom', prerequisites: ['tyt_mat_sayma_olas'], prerequisitesInferred: true },
  { id: 'ayt_mat_olasilik', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'Olasılık', prerequisites: ['ayt_mat_sayma'], prerequisitesInferred: true },
  { id: 'ayt_mat_trigo', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'Trigonometri', prerequisites: ['tyt_geo_dik_ucgen', 'ayt_mat_fonk'], prerequisitesInferred: true },
  { id: 'ayt_mat_log', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'Üstel-logaritma', prerequisites: ['tyt_mat_uslu_koklu', 'ayt_mat_fonk'], prerequisitesInferred: true },
  { id: 'ayt_mat_diziler', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'Diziler', prerequisites: ['ayt_mat_fonk'], prerequisitesInferred: true },
  { id: 'ayt_mat_limit', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'Limit, süreklilik', prerequisites: ['ayt_mat_fonk', 'ayt_mat_trigo'], prerequisitesInferred: true },
  { id: 'ayt_mat_turev', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'Türev', prerequisites: ['ayt_mat_limit'], prerequisitesInferred: true },
  { id: 'ayt_mat_integral', subjectKey: 'ayt_mat', subGroup: 'Matematik', name: 'İntegral', prerequisites: ['ayt_mat_turev'], prerequisitesInferred: true },
  // AYT Geometri
  { id: 'ayt_geo_ucgen', subjectKey: 'ayt_mat', subGroup: 'Geometri', name: 'Üçgenler', prerequisites: ['tyt_geo_dik_ucgen'], prerequisitesInferred: true },
  { id: 'ayt_geo_benzerlik', subjectKey: 'ayt_mat', subGroup: 'Geometri', name: 'Eşlik-benzerlik', prerequisites: ['ayt_geo_ucgen'], prerequisitesInferred: true },
  { id: 'ayt_geo_cokgen', subjectKey: 'ayt_mat', subGroup: 'Geometri', name: 'Çokgen, dörtgen', prerequisites: ['tyt_geo_dortgen'], prerequisitesInferred: true },
  { id: 'ayt_geo_cember', subjectKey: 'ayt_mat', subGroup: 'Geometri', name: 'Çember', prerequisites: ['tyt_geo_cember'], prerequisitesInferred: true },
  { id: 'ayt_geo_analitik', subjectKey: 'ayt_mat', subGroup: 'Geometri', name: 'Doğru ve çember analitiği', prerequisites: ['tyt_geo_analitik', 'ayt_geo_cember'], prerequisitesInferred: true },
  { id: 'ayt_geo_donusum', subjectKey: 'ayt_mat', subGroup: 'Geometri', name: 'Dönüşüm', prerequisites: ['ayt_geo_analitik'], prerequisitesInferred: true },
  { id: 'ayt_geo_uzay', subjectKey: 'ayt_mat', subGroup: 'Geometri', name: 'Uzay geometri', prerequisites: ['tyt_geo_kati'], prerequisitesInferred: true },

  // ======================== AYT FİZİK (14) ========================
  { id: 'ayt_fiz_vektor', subjectKey: 'ayt_fiz', name: 'Vektör', prerequisites: ['tyt_fiz_hareket'], prerequisitesInferred: true },
  { id: 'ayt_fiz_bagil', subjectKey: 'ayt_fiz', name: 'Bağıl hareket', prerequisites: ['ayt_fiz_vektor'], prerequisitesInferred: true },
  { id: 'ayt_fiz_newton', subjectKey: 'ayt_fiz', name: 'Newton', prerequisites: ['ayt_fiz_vektor'], prerequisitesInferred: true },
  { id: 'ayt_fiz_1b2b', subjectKey: 'ayt_fiz', name: '1B-2B hareket', prerequisites: ['ayt_fiz_newton'], prerequisitesInferred: true },
  { id: 'ayt_fiz_enerji', subjectKey: 'ayt_fiz', name: 'Enerji', prerequisites: ['tyt_fiz_enerji', 'ayt_fiz_newton'], prerequisitesInferred: true },
  { id: 'ayt_fiz_momentum', subjectKey: 'ayt_fiz', name: 'Momentum', prerequisites: ['ayt_fiz_newton', 'ayt_fiz_enerji'], prerequisitesInferred: true },
  { id: 'ayt_fiz_tork', subjectKey: 'ayt_fiz', name: 'Tork, denge', prerequisites: ['ayt_fiz_vektor'], prerequisitesInferred: true },
  { id: 'ayt_fiz_basit', subjectKey: 'ayt_fiz', name: 'Basit makineler', prerequisites: ['ayt_fiz_tork'], prerequisitesInferred: true },
  { id: 'ayt_fiz_elektrik', subjectKey: 'ayt_fiz', name: 'Elektrik alan, potansiyel', prerequisites: ['tyt_fiz_elektro', 'ayt_fiz_vektor'], prerequisitesInferred: true },
  { id: 'ayt_fiz_siga', subjectKey: 'ayt_fiz', name: 'Sığa', prerequisites: ['ayt_fiz_elektrik'], prerequisitesInferred: true },
  { id: 'ayt_fiz_manyet', subjectKey: 'ayt_fiz', name: 'Manyetizma', prerequisites: ['tyt_fiz_manyet', 'ayt_fiz_vektor'], prerequisitesInferred: true },
  { id: 'ayt_fiz_induksiyon', subjectKey: 'ayt_fiz', name: 'İndüksiyon', prerequisites: ['ayt_fiz_manyet'], prerequisitesInferred: true },
  { id: 'ayt_fiz_ac', subjectKey: 'ayt_fiz', name: 'Alternatif akım', prerequisites: ['ayt_fiz_induksiyon'], prerequisitesInferred: true },
  { id: 'ayt_fiz_cembersel', subjectKey: 'ayt_fiz', name: 'Çembersel, dönme, açısal momentum', prerequisites: ['ayt_fiz_momentum', 'ayt_fiz_tork'], prerequisitesInferred: true },
  { id: 'ayt_fiz_cekimi', subjectKey: 'ayt_fiz', name: 'Kütle çekimi', prerequisites: ['ayt_fiz_cembersel'], prerequisitesInferred: true },
  { id: 'ayt_fiz_harmonik', subjectKey: 'ayt_fiz', name: 'Harmonik hareket', prerequisites: ['ayt_fiz_cembersel'], prerequisitesInferred: true },
  { id: 'ayt_fiz_dalga', subjectKey: 'ayt_fiz', name: 'Dalga mekaniği', prerequisites: ['tyt_fiz_dalga'], prerequisitesInferred: true },
  { id: 'ayt_fiz_atom', subjectKey: 'ayt_fiz', name: 'Atom, radyoaktivite', prerequisites: ['ayt_fiz_dalga'], prerequisitesInferred: true },
  { id: 'ayt_fiz_modern', subjectKey: 'ayt_fiz', name: 'Modern fizik ve uygulamaları', prerequisites: ['ayt_fiz_atom'], prerequisitesInferred: true },

  // ======================== AYT KİMYA (13) ========================
  { id: 'ayt_kim_modern', subjectKey: 'ayt_kim', name: 'Modern atom', prerequisites: ['tyt_kim_atom'], prerequisitesInferred: true },
  { id: 'ayt_kim_gaz', subjectKey: 'ayt_kim', name: 'Gazlar', prerequisites: ['tyt_kim_mol'], prerequisitesInferred: true },
  { id: 'ayt_kim_cozelti', subjectKey: 'ayt_kim', name: 'Çözeltiler', prerequisites: ['tyt_kim_karisim', 'tyt_kim_mol'], prerequisitesInferred: true },
  { id: 'ayt_kim_cozunurluk', subjectKey: 'ayt_kim', name: 'Çözünürlük', prerequisites: ['ayt_kim_cozelti'], prerequisitesInferred: true },
  { id: 'ayt_kim_enerji', subjectKey: 'ayt_kim', name: 'Tepkimede enerji', prerequisites: ['tyt_kim_mol'], prerequisitesInferred: true },
  { id: 'ayt_kim_hiz', subjectKey: 'ayt_kim', name: 'Hız', prerequisites: ['ayt_kim_enerji'], prerequisitesInferred: true },
  { id: 'ayt_kim_denge', subjectKey: 'ayt_kim', name: 'Kimyasal denge', prerequisites: ['ayt_kim_hiz'], prerequisitesInferred: true },
  { id: 'ayt_kim_asit_baz', subjectKey: 'ayt_kim', name: 'Asit-baz dengesi', prerequisites: ['ayt_kim_denge', 'tyt_kim_asit'], prerequisitesInferred: true },
  { id: 'ayt_kim_cozunurluk_d', subjectKey: 'ayt_kim', name: 'Çözünürlük dengesi', prerequisites: ['ayt_kim_denge', 'ayt_kim_cozunurluk'], prerequisitesInferred: true },
  { id: 'ayt_kim_elektro', subjectKey: 'ayt_kim', name: 'Elektrokimya', prerequisites: ['ayt_kim_modern'], prerequisitesInferred: true },
  { id: 'ayt_kim_karbon', subjectKey: 'ayt_kim', name: 'Karbon kimyasına giriş', prerequisites: ['tyt_kim_etkilesim'], prerequisitesInferred: true },
  { id: 'ayt_kim_hidrokarbon', subjectKey: 'ayt_kim', name: 'Hidrokarbonlar', prerequisites: ['ayt_kim_karbon'], prerequisitesInferred: true },
  { id: 'ayt_kim_fonk', subjectKey: 'ayt_kim', name: 'Fonksiyonel gruplar', prerequisites: ['ayt_kim_hidrokarbon'], prerequisitesInferred: true },
  { id: 'ayt_kim_enerji_kayn', subjectKey: 'ayt_kim', name: 'Enerji kaynakları', prerequisites: ['ayt_kim_hidrokarbon'], prerequisitesInferred: true },

  // ======================== AYT BİYOLOJİ (13) ========================
  { id: 'ayt_biy_sinir', subjectKey: 'ayt_biy', name: 'Sinir-endokrin', prerequisites: ['tyt_biy_hucre'], prerequisitesInferred: true },
  { id: 'ayt_biy_duyu', subjectKey: 'ayt_biy', name: 'Duyu', prerequisites: ['ayt_biy_sinir'], prerequisitesInferred: true },
  { id: 'ayt_biy_destek', subjectKey: 'ayt_biy', name: 'Destek-hareket', prerequisites: ['ayt_biy_sinir'], prerequisitesInferred: true },
  { id: 'ayt_biy_sindirim', subjectKey: 'ayt_biy', name: 'Sindirim', prerequisites: ['tyt_biy_bilesik'], prerequisitesInferred: true },
  { id: 'ayt_biy_dolasim', subjectKey: 'ayt_biy', name: 'Dolaşım-bağışıklık', prerequisites: ['ayt_biy_sindirim'], prerequisitesInferred: true },
  { id: 'ayt_biy_solunum', subjectKey: 'ayt_biy', name: 'Solunum', prerequisites: ['ayt_biy_dolasim'], prerequisitesInferred: true },
  { id: 'ayt_biy_uriner', subjectKey: 'ayt_biy', name: 'Üriner', prerequisites: ['ayt_biy_dolasim'], prerequisitesInferred: true },
  { id: 'ayt_biy_ureme', subjectKey: 'ayt_biy', name: 'Üreme ve gelişim', prerequisites: ['tyt_biy_ureme'], prerequisitesInferred: true },
  { id: 'ayt_biy_komunite', subjectKey: 'ayt_biy', name: 'Komünite-popülasyon', prerequisites: ['tyt_biy_ekoloji'], prerequisitesInferred: true },
  { id: 'ayt_biy_protein', subjectKey: 'ayt_biy', name: 'Nükleik asit, protein sentezi', prerequisites: ['tyt_biy_bilesik', 'tyt_biy_hucre'], prerequisitesInferred: true },
  { id: 'ayt_biy_biyo', subjectKey: 'ayt_biy', name: 'Biyoteknoloji', prerequisites: ['ayt_biy_protein'], prerequisitesInferred: true },
  { id: 'ayt_biy_foto', subjectKey: 'ayt_biy', name: 'Fotosentez, kemosentez', prerequisites: ['tyt_biy_hucre'], prerequisitesInferred: true },
  { id: 'ayt_biy_hucresel', subjectKey: 'ayt_biy', name: 'Hücresel solunum', prerequisites: ['ayt_biy_foto'], prerequisitesInferred: true },
  { id: 'ayt_biy_bitki', subjectKey: 'ayt_biy', name: 'Bitki yapısı ve üremesi', prerequisites: ['tyt_biy_hucre', 'ayt_biy_foto'], prerequisitesInferred: true },
  { id: 'ayt_biy_cevre', subjectKey: 'ayt_biy', name: 'Canlılar ve çevre', prerequisites: ['ayt_biy_komunite'], prerequisitesInferred: true },

  // ======================== AYT EDEBİYAT (24) ========================
  { id: 'ayt_edb_anlam', subjectKey: 'ayt_edb', name: 'Anlam bilgisi', prerequisites: ['tyt_tr_anlam'], prerequisitesInferred: true },
  { id: 'ayt_edb_sanat', subjectKey: 'ayt_edb', name: 'Sanat ve edebiyat', prerequisites: [], prerequisitesInferred: false },
  { id: 'ayt_edb_metin', subjectKey: 'ayt_edb', name: 'Metin özellikleri', prerequisites: ['ayt_edb_sanat'], prerequisitesInferred: true },
  { id: 'ayt_edb_siir', subjectKey: 'ayt_edb', name: 'Şiir bilgisi', prerequisites: ['ayt_edb_metin'], prerequisitesInferred: true },
  { id: 'ayt_edb_islamiyet', subjectKey: 'ayt_edb', name: 'İslamiyet öncesi', prerequisites: ['ayt_edb_siir'], prerequisitesInferred: true },
  { id: 'ayt_edb_gecis', subjectKey: 'ayt_edb', name: 'Geçiş dönemi', prerequisites: ['ayt_edb_islamiyet'], prerequisitesInferred: true },
  { id: 'ayt_edb_halk', subjectKey: 'ayt_edb', name: 'Halk', prerequisites: ['ayt_edb_siir'], prerequisitesInferred: true },
  { id: 'ayt_edb_divan', subjectKey: 'ayt_edb', name: 'Divan', prerequisites: ['ayt_edb_gecis'], prerequisitesInferred: true },
  { id: 'ayt_edb_tanzimat', subjectKey: 'ayt_edb', name: 'Tanzimat', prerequisites: ['ayt_edb_divan'], prerequisitesInferred: true },
  { id: 'ayt_edb_servet', subjectKey: 'ayt_edb', name: 'Servetifünun, Fecriati', prerequisites: ['ayt_edb_tanzimat'], prerequisitesInferred: true },
  { id: 'ayt_edb_milli', subjectKey: 'ayt_edb', name: 'Millî Edebiyat', prerequisites: ['ayt_edb_servet'], prerequisitesInferred: true },
  { id: 'ayt_edb_cumhuriyet', subjectKey: 'ayt_edb', name: 'Cumhuriyet', prerequisites: ['ayt_edb_milli'], prerequisitesInferred: true },
  { id: 'ayt_edb_hikaye', subjectKey: 'ayt_edb', name: 'Hikâye, roman, tiyatro', prerequisites: ['ayt_edb_metin'], prerequisitesInferred: true },
  { id: 'ayt_edb_ogretici', subjectKey: 'ayt_edb', name: 'Öğretici metinler', prerequisites: ['ayt_edb_metin'], prerequisitesInferred: true },
  { id: 'ayt_edb_akimlar', subjectKey: 'ayt_edb', name: 'Akımlar', prerequisites: ['ayt_edb_sanat'], prerequisitesInferred: true },
  { id: 'ayt_edb_sanatci', subjectKey: 'ayt_edb', name: 'Sanatçı-eser', prerequisites: ['ayt_edb_cumhuriyet'], prerequisitesInferred: true },

  // ======================== AYT TARİH (10 + 11) ========================
  { id: 'ayt_tar_ilk', subjectKey: 'ayt_tar', name: 'İlk uygarlıklar', prerequisites: ['tyt_tar_zaman'], prerequisitesInferred: true },
  { id: 'ayt_tar_turk', subjectKey: 'ayt_tar', name: 'Türk dünyası', prerequisites: ['tyt_tar_turk'], prerequisitesInferred: true },
  { id: 'ayt_tar_islam', subjectKey: 'ayt_tar', name: 'İslam', prerequisites: ['tyt_tar_islam'], prerequisitesInferred: true },
  { id: 'ayt_tar_selcuklu', subjectKey: 'ayt_tar', name: 'Türk-İslam ve Selçuklu', prerequisites: ['ayt_tar_islam'], prerequisitesInferred: true },
  { id: 'ayt_tar_osmanli', subjectKey: 'ayt_tar', name: 'Osmanlı kuruluş-yükseliş, toplum yapısı, diplomasi, değişim', prerequisites: ['ayt_tar_selcuklu'], prerequisitesInferred: true },
  { id: 'ayt_tar_devrim', subjectKey: 'ayt_tar', name: 'Devrimler çağı', prerequisites: ['tyt_tar_avrupa'], prerequisitesInferred: true },
  { id: 'ayt_tar_sosyo', subjectKey: 'ayt_tar', name: 'Sosyoekonomi', prerequisites: ['ayt_tar_osmanli'], prerequisitesInferred: true },
  { id: 'ayt_tar_20yy', subjectKey: 'ayt_tar', name: '20. yy başı', prerequisites: ['ayt_tar_osmanli', 'ayt_tar_devrim'], prerequisitesInferred: true },
  { id: 'ayt_tar_milli', subjectKey: 'ayt_tar', name: 'Millî Mücadele', prerequisites: ['ayt_tar_20yy'], prerequisitesInferred: true },
  { id: 'ayt_tar_inkilap', subjectKey: 'ayt_tar', name: 'İnkılap', prerequisites: ['ayt_tar_milli'], prerequisitesInferred: true },
  { id: 'ayt_tar_savas_arasi', subjectKey: 'ayt_tar', name: 'Savaş arası', prerequisites: ['ayt_tar_inkilap'], prerequisitesInferred: true },
  { id: 'ayt_tar_ww2', subjectKey: 'ayt_tar', name: 'II. Dünya Savaşı ve sonrası', prerequisites: ['ayt_tar_savas_arasi'], prerequisitesInferred: true },
  { id: 'ayt_tar_cagdas', subjectKey: 'ayt_tar', name: 'Çağdaş tarih', prerequisites: ['ayt_tar_ww2'], prerequisitesInferred: true },

  // ======================== AYT COĞRAFYA (6 + 11) ========================
  { id: 'ayt_cog_ekosistem', subjectKey: 'ayt_cog', name: 'Ekosistem, biyoçeşitlilik', prerequisites: ['tyt_cog_su_toprak'], prerequisitesInferred: true },
  { id: 'ayt_cog_nufus', subjectKey: 'ayt_cog', name: 'Nüfus, şehirler', prerequisites: ['tyt_cog_nufus'], prerequisitesInferred: true },
  { id: 'ayt_cog_ekonomi', subjectKey: 'ayt_cog', name: 'Ekonomi ve kaynaklar', prerequisites: ['tyt_cog_ekonomi'], prerequisitesInferred: true },
  { id: 'ayt_cog_tarim', subjectKey: 'ayt_cog', name: 'Tarım, maden, sanayi', prerequisites: ['ayt_cog_ekonomi'], prerequisitesInferred: true },
  { id: 'ayt_cog_ulasim', subjectKey: 'ayt_cog', name: 'Ulaşım, ticaret, turizm', prerequisites: ['ayt_cog_tarim'], prerequisitesInferred: true },
  { id: 'ayt_cog_bolgesel', subjectKey: 'ayt_cog', name: 'Bölgesel kalkınma', prerequisites: ['ayt_cog_ulasim'], prerequisitesInferred: true },
  { id: 'ayt_cog_orgutler', subjectKey: 'ayt_cog', name: 'Örgütler', prerequisites: ['tyt_cog_bolge'], prerequisitesInferred: true },
  { id: 'ayt_cog_kultur', subjectKey: 'ayt_cog', name: 'Kültür bölgeleri', prerequisites: ['tyt_cog_bolge'], prerequisitesInferred: true },
  { id: 'ayt_cog_jeopolitik', subjectKey: 'ayt_cog', name: 'Jeopolitik', prerequisites: ['ayt_cog_orgutler'], prerequisitesInferred: true },
  { id: 'ayt_cog_cevre', subjectKey: 'ayt_cog', name: 'Çevre, afet', prerequisites: ['tyt_cog_afet'], prerequisitesInferred: true },

  // ======================== AYT FELSEFE GRUBU (12) ========================
  { id: 'ayt_fel_tarihi', subjectKey: 'ayt_fel', name: "Felsefe tarihi (İlk Çağ'dan 20. yy'a)", prerequisites: ['tyt_fel_alanlar'], prerequisitesInferred: true },
  { id: 'ayt_fel_mantik', subjectKey: 'ayt_fel', name: 'Klasik ve sembolik mantık', prerequisites: ['tyt_fel_dusunme'], prerequisitesInferred: true },
  { id: 'ayt_fel_sosyoloji', subjectKey: 'ayt_fel', name: 'Sosyoloji (yöntem, değişme, kültür, tabakalaşma, kurumlar)', prerequisites: [], prerequisitesInferred: false },
  { id: 'ayt_fel_psikoloji', subjectKey: 'ayt_fel', name: 'Psikoloji (yöntem, alt dallar, gelişim, zekâ-kişilik, öğrenme-bellek, stres, sosyal davranış)', prerequisites: [], prerequisitesInferred: false },

  // ======================== AYT DİN / EK FELSEFE (6) ========================
  { id: 'ayt_din_inanc', subjectKey: 'ayt_din', name: 'İnanç-ibadet', prerequisites: ['tyt_din_bilgi'], prerequisitesInferred: true },
  { id: 'ayt_din_ahlak', subjectKey: 'ayt_din', name: 'Ahlak', prerequisites: [], prerequisitesInferred: false },
  { id: 'ayt_din_ahiret', subjectKey: 'ayt_din', name: 'Ahiret', prerequisites: ['ayt_din_inanc'], prerequisitesInferred: true },
  { id: 'ayt_din_kuran', subjectKey: 'ayt_din', name: "Kur'an'da Hz. Muhammed ve kavramlar", prerequisites: [], prerequisitesInferred: false },
  { id: 'ayt_din_meseleler', subjectKey: 'ayt_din', name: 'İnanç meseleleri', prerequisites: ['ayt_din_inanc'], prerequisitesInferred: true },
  { id: 'ayt_din_bilim', subjectKey: 'ayt_din', name: 'İslam-bilim', prerequisites: [], prerequisitesInferred: false },
  { id: 'ayt_din_anadolu', subjectKey: 'ayt_din', name: "Anadolu'da İslam", prerequisites: [], prerequisitesInferred: false },
  { id: 'ayt_din_tasavvuf', subjectKey: 'ayt_din', name: 'Tasavvuf', prerequisites: ['ayt_din_anadolu'], prerequisitesInferred: true },
  { id: 'ayt_din_guncel', subjectKey: 'ayt_din', name: 'Güncel meseleler', prerequisites: [], prerequisitesInferred: false },
  { id: 'ayt_din_diger', subjectKey: 'ayt_din', name: 'Diğer dinler', prerequisites: [], prerequisitesInferred: false },

  // ======================== YDT ENGLISH (80, 120 dk) ========================
  { id: 'ydt_vocab', subjectKey: 'ydt', subGroup: 'YDT', name: 'Vocabulary (words, phrasal verbs, collocations)', prerequisites: [], prerequisitesInferred: false, defaultExamWeight: 5, isVocabulary: true },
  { id: 'ydt_grammar', subjectKey: 'ydt', subGroup: 'YDT', name: 'Grammar (tenses, modals, conditionals, passive, relative clauses, connectors, prepositions, quantifiers)', prerequisites: [], prerequisitesInferred: false, defaultExamWeight: 10 },
  { id: 'ydt_cloze', subjectKey: 'ydt', subGroup: 'YDT', name: 'Cloze test', prerequisites: ['ydt_vocab', 'ydt_grammar'], prerequisitesInferred: true, defaultExamWeight: 5 },
  { id: 'ydt_sentence_comp', subjectKey: 'ydt', subGroup: 'YDT', name: 'Sentence completion', prerequisites: ['ydt_grammar'], prerequisitesInferred: true, defaultExamWeight: 8 },
  { id: 'ydt_en_tr', subjectKey: 'ydt', subGroup: 'YDT', name: 'English → Turkish translation', prerequisites: ['ydt_grammar'], prerequisitesInferred: true, defaultExamWeight: 6 },
  { id: 'ydt_tr_en', subjectKey: 'ydt', subGroup: 'YDT', name: 'Turkish → English translation', prerequisites: ['ydt_grammar'], prerequisitesInferred: true, defaultExamWeight: 6 },
  { id: 'ydt_reading', subjectKey: 'ydt', subGroup: 'YDT', name: 'Reading passages', prerequisites: ['ydt_vocab'], prerequisitesInferred: true, defaultExamWeight: 15 },
  { id: 'ydt_dialogue', subjectKey: 'ydt', subGroup: 'YDT', name: 'Dialogue completion', prerequisites: ['ydt_reading'], prerequisitesInferred: true, defaultExamWeight: 5 },
  { id: 'ydt_restatement', subjectKey: 'ydt', subGroup: 'YDT', name: 'Restatement', prerequisites: ['ydt_grammar'], prerequisitesInferred: true, defaultExamWeight: 5 },
  { id: 'ydt_situation', subjectKey: 'ydt', subGroup: 'YDT', name: 'Situation response', prerequisites: ['ydt_reading'], prerequisitesInferred: true, defaultExamWeight: 5 },
  { id: 'ydt_para_comp', subjectKey: 'ydt', subGroup: 'YDT', name: 'Paragraph completion', prerequisites: ['ydt_reading'], prerequisitesInferred: true, defaultExamWeight: 5 },
  { id: 'ydt_irrelevant', subjectKey: 'ydt', subGroup: 'YDT', name: 'Irrelevant sentence', prerequisites: ['ydt_reading'], prerequisitesInferred: true, defaultExamWeight: 5 },
];

export const TOPICS_BY_ID: Record<string, TopicDefinition> = Object.fromEntries(
  TOPICS.map((t) => [t.id, t])
);

export function getTopicsForSubject(subjectKey: PlannerSubjectKey): TopicDefinition[] {
  return TOPICS.filter((t) => t.subjectKey === subjectKey);
}

/**
 * Returns the effective question weight of a topic.
 * - If PAST_OSYM_TOPIC_WEIGHTS defines a value for the topic, use it.
 * - For YDT question types, fall back to DEFAULT_YDT_QUESTION_COUNTS.
 * - For TYT/AYT when PAST_OSYM_TOPIC_WEIGHTS is empty, weight topics equally.
 */
export function getTopicWeight(
  topic: TopicDefinition,
  subjectQuestionCount: number,
  subjectTopicCount: number
): { weight: number; isEqualFallback: boolean; isYdtDefault: boolean } {
  const override = PAST_OSYM_TOPIC_WEIGHTS[topic.id];
  if (typeof override === 'number' && Number.isFinite(override) && override > 0) {
    return { weight: override, isEqualFallback: false, isYdtDefault: false };
  }
  if (topic.subjectKey === 'ydt') {
    const ydtDefault = DEFAULT_YDT_QUESTION_COUNTS[topic.id] ?? topic.defaultExamWeight ?? 1;
    return { weight: ydtDefault, isEqualFallback: false, isYdtDefault: true };
  }
  const eq = subjectTopicCount > 0 ? subjectQuestionCount / subjectTopicCount : 1;
  return { weight: eq, isEqualFallback: true, isYdtDefault: false };
}
