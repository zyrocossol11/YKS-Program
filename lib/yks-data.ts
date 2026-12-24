export type TrackId = 'SAY' | 'EA' | 'SOZ' | 'DIL';

export type StudyMethod = 'passive' | 'interleaved' | 'active_spaced';

export type BaselinePace = 'foundation' | 'standard' | 'review';

export type SubjectKey =
  | 'tyt_tr'
  | 'tyt_mat'
  | 'tyt_sos'
  | 'tyt_fen'
  | 'ayt_mat'
  | 'ayt_fen'
  | 'ayt_edsos1'
  | 'ayt_sos2'
  | 'ydt';

export interface SubjectDefinition {
  key: SubjectKey;
  label: string;
  shortLabel: string;
  exam: 'TYT' | 'AYT' | 'YDT';
  maxQuestions: number;
  cognitiveLoad: 'high' | 'medium';
  /** Hours of effective study needed to gain 1 net from a typical baseline */
  baseHoursPerNet: number;
  /** Approximate share within the exam section according to ÖSYM guidelines */
  weightShare: Record<TrackId, number>;
}

export interface TrackDefinition {
  id: TrackId;
  name: string;
  shortName: string;
  description: string;
  subjects: SubjectKey[];
  /** Approximate standard deviation adjustment / sample cohort shift disclaimer */
  baseUncertaintyPoints: number;
}

export const SUBJECT_DEFINITIONS: Record<SubjectKey, SubjectDefinition> = {
  tyt_tr: {
    key: 'tyt_tr',
    label: 'TYT Türkçe',
    shortLabel: 'TYT Türkçe',
    exam: 'TYT',
    maxQuestions: 40,
    cognitiveLoad: 'medium',
    baseHoursPerNet: 6.0,
    weightShare: { SAY: 0.132, EA: 0.132, SOZ: 0.132, DIL: 0.132 },
  },
  tyt_mat: {
    key: 'tyt_mat',
    label: 'TYT Matematik',
    shortLabel: 'TYT Mat',
    exam: 'TYT',
    maxQuestions: 40,
    cognitiveLoad: 'high',
    baseHoursPerNet: 8.5,
    weightShare: { SAY: 0.132, EA: 0.132, SOZ: 0.132, DIL: 0.132 },
  },
  tyt_sos: {
    key: 'tyt_sos',
    label: 'TYT Sosyal Bilimler',
    shortLabel: 'TYT Sosyal',
    exam: 'TYT',
    maxQuestions: 20,
    cognitiveLoad: 'medium',
    baseHoursPerNet: 4.0,
    weightShare: { SAY: 0.068, EA: 0.068, SOZ: 0.068, DIL: 0.068 },
  },
  tyt_fen: {
    key: 'tyt_fen',
    label: 'TYT Fen Bilimleri',
    shortLabel: 'TYT Fen',
    exam: 'TYT',
    maxQuestions: 20,
    cognitiveLoad: 'high',
    baseHoursPerNet: 5.0,
    weightShare: { SAY: 0.068, EA: 0.068, SOZ: 0.068, DIL: 0.068 },
  },
  ayt_mat: {
    key: 'ayt_mat',
    label: 'AYT Matematik',
    shortLabel: 'AYT Mat',
    exam: 'AYT',
    maxQuestions: 40,
    cognitiveLoad: 'high',
    baseHoursPerNet: 11.0,
    weightShare: { SAY: 0.3, EA: 0.3, SOZ: 0, DIL: 0 },
  },
  ayt_fen: {
    key: 'ayt_fen',
    label: 'AYT Fen (Fizik-Kimya-Biyoloji)',
    shortLabel: 'AYT Fen',
    exam: 'AYT',
    maxQuestions: 40,
    cognitiveLoad: 'high',
    baseHoursPerNet: 10.0,
    weightShare: { SAY: 0.3, EA: 0, SOZ: 0, DIL: 0 },
  },
  ayt_edsos1: {
    key: 'ayt_edsos1',
    label: 'AYT Edebiyat - Sosyal 1',
    shortLabel: 'AYT Ed-Sos1',
    exam: 'AYT',
    maxQuestions: 40,
    cognitiveLoad: 'medium',
    baseHoursPerNet: 6.0,
    weightShare: { SAY: 0, EA: 0.3, SOZ: 0.2, DIL: 0 },
  },
  ayt_sos2: {
    key: 'ayt_sos2',
    label: 'AYT Sosyal Bilimler 2',
    shortLabel: 'AYT Sos2',
    exam: 'AYT',
    maxQuestions: 40,
    cognitiveLoad: 'medium',
    baseHoursPerNet: 5.5,
    weightShare: { SAY: 0, EA: 0, SOZ: 0.4, DIL: 0 },
  },
  ydt: {
    key: 'ydt',
    label: 'YDT Yabancı Dil',
    shortLabel: 'YDT Dil',
    exam: 'YDT',
    maxQuestions: 80,
    cognitiveLoad: 'medium',
    baseHoursPerNet: 4.0,
    weightShare: { SAY: 0, EA: 0, SOZ: 0, DIL: 0.6 },
  },
};

export const TRACK_DEFINITIONS: Record<TrackId, TrackDefinition> = {
  SAY: {
    id: 'SAY',
    name: 'Sayısal',
    shortName: 'SAY',
    description: 'TYT (%40) + AYT Matematik (%30) + AYT Fen (%30)',
    subjects: ['tyt_tr', 'tyt_mat', 'tyt_sos', 'tyt_fen', 'ayt_mat', 'ayt_fen'],
    baseUncertaintyPoints: 14,
  },
  EA: {
    id: 'EA',
    name: 'Eşit Ağırlık',
    shortName: 'EA',
    description: 'TYT (%40) + AYT Matematik (%30) + AYT Ed-Sos1 (%30)',
    subjects: ['tyt_tr', 'tyt_mat', 'tyt_sos', 'tyt_fen', 'ayt_mat', 'ayt_edsos1'],
    baseUncertaintyPoints: 13,
  },
  SOZ: {
    id: 'SOZ',
    name: 'Sözel',
    shortName: 'SÖZ',
    description: 'TYT (%40) + AYT Ed-Sos1 (%20) + AYT Sosyal-2 (%40)',
    subjects: ['tyt_tr', 'tyt_mat', 'tyt_sos', 'tyt_fen', 'ayt_edsos1', 'ayt_sos2'],
    baseUncertaintyPoints: 12,
  },
  DIL: {
    id: 'DIL',
    name: 'Yabancı Dil',
    shortName: 'DİL',
    description: 'TYT (%40) + YDT (%60)',
    subjects: ['tyt_tr', 'tyt_mat', 'tyt_sos', 'tyt_fen', 'ydt'],
    baseUncertaintyPoints: 11,
  },
};

export const DEFAULT_CURRENT_NETS: Record<SubjectKey, number> = {
  tyt_tr: 24,
  tyt_mat: 16,
  tyt_sos: 11,
  tyt_fen: 9,
  ayt_mat: 14,
  ayt_fen: 15,
  ayt_edsos1: 18,
  ayt_sos2: 19,
  ydt: 46,
};

export const DEFAULT_TARGET_NETS: Record<SubjectKey, number> = {
  tyt_tr: 34,
  tyt_mat: 30,
  tyt_sos: 16,
  tyt_fen: 16,
  ayt_mat: 30,
  ayt_fen: 31,
  ayt_edsos1: 31,
  ayt_sos2: 32,
  ydt: 68,
};

export interface StudyMethodMeta {
  id: StudyMethod;
  label: string;
  shortLabel: string;
  retentionMultiplier: number;
  summary: string;
  evidenceTag: string;
  split: {
    learning: number;
    activeTest: number;
    interleaved: number;
    spacedReview: number;
  };
}

export interface BaselinePaceMeta {
  id: BaselinePace;
  label: string;
  shortLabel: string;
  multiplier: number;
  summary: string;
}

export const BASELINE_PACES: Record<BaselinePace, BaselinePaceMeta> = {
  foundation: {
    id: 'foundation',
    label: 'Temelden Öğrenme',
    shortLabel: 'Temelden',
    multiplier: 0.8,
    summary: 'Konuların çoğu ilk kez öğreniliyor; sıfırdan kavrama ve temel kurma daha fazla zaman gerektirir.',
  },
  standard: {
    id: 'standard',
    label: 'Standart Tempo',
    shortLabel: 'Standart',
    multiplier: 1.0,
    summary: 'Lise müfredatına genel aşinalık var; karma soru ve konu tamamlama dengeli ilerler.',
  },
  review: {
    id: 'review',
    label: 'Tekrar ve Hızlandırma',
    shortLabel: 'Altyapı Var',
    multiplier: 1.25,
    summary: 'Konular daha önce görüldü; yeniden öğrenme ve deneme pratiği sıfırdan öğrenmeye kıyasla belirgin şekilde hızlıdır.',
  },
};

export const STUDY_METHODS: Record<StudyMethod, StudyMethodMeta> = {
  passive: {
    id: 'passive',
    label: 'Pasif Okuma ve Özet',
    shortLabel: 'Pasif Tekrar',
    retentionMultiplier: 0.65,
    summary:
      'Sadece konu dinleme, altı çizili okuma ve özet çıkarma. Gecikmeli test araştırmalarında aktif geri çağırmaya kıyasla yaklaşık %35 daha düşük uzun vadeli kalıcılık sağlar.',
    evidenceTag: 'Dunlosky et al., 2013 (~%65 göreli verim)',
    split: {
      learning: 0.65,
      activeTest: 0.15,
      interleaved: 0.05,
      spacedReview: 0.15,
    },
  },
  interleaved: {
    id: 'interleaved',
    label: 'Karma Soru ve Dengeli Tekrar',
    shortLabel: 'Karma Çalışma',
    retentionMultiplier: 0.85,
    summary:
      'Konu sonrası farklı alt başlıkları karıştırarak çözme ve düzenli deneme. Strateji seçimini güçlendirir; tam aktif-aralıklı düzene oldukça yakındır.',
    evidenceTag: 'Rohrer & Taylor, 2007 (~%85 göreli verim)',
    split: {
      learning: 0.35,
      activeTest: 0.25,
      interleaved: 0.25,
      spacedReview: 0.15,
    },
  },
  active_spaced: {
    id: 'active_spaced',
    label: 'Aktif Geri Çağırma + Aralıklı Tekrar',
    shortLabel: 'Aktif + Aralıklı',
    retentionMultiplier: 1.0,
    summary:
      'Referans bilimsel standart (×1,00). Yapay bonus saat eklemez; zamanlı deneme ve hata analizi bu bütçenin içinde aktif test olarak yer alır.',
    evidenceTag: 'Roediger & Karpicke, 2006; Cepeda et al., 2008 (Referans: ×1,00)',
    split: {
      learning: 0.2,
      activeTest: 0.35,
      interleaved: 0.2,
      spacedReview: 0.25,
    },
  },
};

export interface CritiqueRow {
  area: string;
  originalIssue: string;
  yksFix: string;
  citation: string;
}

export const SITE_CRITIQUE_ROWS: CritiqueRow[] = [
  {
    area: 'Alan adı ve güvenilirlik',
    originalIssue:
      'everycalculators.com reklam ve SEO odaklı çok amaçlı bir hesaplayıcı dizinidir (Scam Detector güven puanı ~30.7/100; gizli WHOIS ve Cloudflare HTTP 403 engeli). Açık kaynak kodlu veya hakemli akademik bir referans değildir; yüksek riskli sınav kararları için resmi ÖSYM/YÖK kaynaklarının yerini tutamaz.',
    yksFix:
      'Tüm hesaplama formülleri açık kaynak, istemci tarafında çalışan, üçüncü taraf veri toplamayan ve her varsayımı açıkça etiketlenmiş şeffaf bir yapıya taşındı.',
    citation: 'Scam Detector & Bağımsız SEO/Araç Dizin İncelemesi',
  },
  {
    area: 'Sınav kuralları uyumsuzluğu',
    originalIssue:
      'Dijital SAT’ta dahili Desmos ve onaylı grafik hesap makineleri kullanılabilir. YKS’ye bu yaklaşım doğrudan aktarılamaz.',
    yksFix:
      'ÖSYM YKS’de tüm hesap makinelerini yasakladığı için odak, sınav içi kısa yollar yerine kanıta dayalı çalışma programı ve marjinal getiriye göre süre dağılımına kaydırıldı.',
    citation: 'ÖSYM YKS Başvuru ve Uygulama Kılavuzu',
  },
  {
    area: 'Tavan yakınında net artış maliyeti',
    originalIssue:
      'Doğrusal veya yumuşak karesel (0,60 + 1,20·r²) çarpanlar, üstel olarak artan son net maliyetini hafife alır ve tam puana yakın hedefleri yapay biçimde kolay gösterir.',
    yksFix:
      'Ders bazında üstel öğrenme eğrisi uygulandı: süre(n₀→n₁) = τ · ln((C−n₀)/(C−n₁)). Tavan (C net) modelde erişilemez olduğu için C−1’de sınırlandırılır; haftalık süreler her adımda en yüksek marjinal puan getirisi olan derse verilir.',
    citation: 'Messick & Jungeblut (1981); Heathcote, Brown & Mewhort (2000) + [Varsayım: k, τ]',
  },
  {
    area: 'Doğrusal çalışma saati varsayımı',
    originalIssue:
      'Ham çalışma saatini doğrusal puan artışına çevirmek, yorgunluk ve bilişsel azalan verim etkisini yok sayarak aşırı iyimser hedefler üretir.',
    yksFix:
      'Günlük 4 saat sonrası eğimi azalan içbükey bir etkinlik eğrisi uygulandı; kırılma eşikleri ve eğim katsayıları literatürden birebir değil, şeffaf varsayım olarak işaretlendi.',
    citation: 'Plant et al. (2005); Nonis & Hudson (2010) + [Varsayım: eğim katsayıları]',
  },
  {
    area: 'Pasif ve bloklu tekrar hatası',
    originalIssue:
      'Tek tip konu blokları ve pasif tekrar listeleri, kısa vadede “öğrendim yanılsaması” yaratır ve sınav anında strateji seçimini zayıflatır.',
    yksFix:
      'Haftalık program; aktif test, karma soru ve aralıklı tekrar bloklarına ayrıldı. YDT kelime ezberi için karma çalışmanın olumsuz etki gösterebileceği uyarısı eklendi.',
    citation: 'Dunlosky et al. (2013); Roediger & Karpicke (2006); Brunmair & Richter (2019)',
  },
  {
    area: 'Sabit tekrar aralıkları ve belirsizlik',
    originalIssue:
      'Sabit tekrar aralıkları unutma eğrisini ıskalar; uyku, sapma payı ve bireysel öğrenme hızı belirsizliği tek nokta çıktısında gizlenir.',
    yksFix:
      'Cepeda (2008) doğrultusunda kalan güne göre azalan tekrar oranı, uyku pekiştirme katsayısı, ayarlanabilir sapma payı, isteğe bağlı deneme tabanlı τ kalibrasyonu ve saat/puan aralığı eklendi.',
    citation: 'Cepeda et al. (2006, 2008); Buehler et al. (1994); Rasch & Born (2013)',
  },
];

export type AuditStatus = 'supported' | 'partial' | 'assumption_needed';

export interface AcademicCitation {
  id: string;
  authors: string;
  year: number;
  title: string;
  journal: string;
  roleInCalculator: string;
  keyFinding: string;
  auditStatus: AuditStatus;
  auditNote: string;
}

export const ACADEMIC_CITATIONS: AcademicCitation[] = [
  {
    id: 'messick-1981',
    authors: 'Messick, S., & Jungeblut, A.',
    year: 1981,
    title: 'Time and method in coaching for the SAT.',
    journal: 'Psychological Bulletin, 89(2), 191–216.',
    roleInCalculator: 'Puan artışında azalan verim (doğrusal olmayan zaman-kazanç ilişkisi) ilkesinin dayanağı.',
    keyFinding:
      'SAT hazırlık çalışmalarının incelemesinde süre ile puan artışı arasında güçlü ama doğrusal olmayan (logaritmik/azalan verimli) bir ilişki gözlendi.',
    auditStatus: 'partial',
    auditNote:
      'Sınırlılık: Bir SAT çalışmasıdır, YKS çalışması değildir. Ders bazlı τ veya k katsayısı sağlamaz; yalnızca doğrusal olmayan azalan verimi destekler.',
  },
  {
    id: 'heathcote-2000',
    authors: 'Heathcote, A., Brown, S., & Mewhort, D. J. K.',
    year: 2000,
    title: 'The power law repealed: The case for an exponential law of practice.',
    journal: 'Psychonomic Bulletin & Review, 7(2), 185–207.',
    roleInCalculator: 'Bireysel düzeyde üstel öğrenme eğrisi biçiminin seçilmesi.',
    keyFinding:
      'Grup ortalamalarında güç yasası gibi görünen eğrilerin toplulaştırma artefaktı olabileceğini; bireysel pratik eğrilerine üstel fonksiyonun daha iyi uyduğunu gösterdi.',
    auditStatus: 'partial',
    auditNote:
      'Sınırlılık: Tepki süresi (response time) görevleri ölçülmüştür, sınav neti değildir. YKS’de k ve τ katsayıları literatürden değil varsayım veya kişisel kalibrasyonla belirlenir.',
  },
  {
    id: 'cepeda-2006',
    authors: 'Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D.',
    year: 2006,
    title: 'Distributed practice in verbal recall tasks: A review and quantitative synthesis.',
    journal: 'Psychological Bulletin, 132(3), 354–380.',
    roleInCalculator: 'Dağıtılmış çalışmanın toplu çalışmaya göre niteliksel üstünlüğü.',
    keyFinding:
      '317 deney ve 839 değerlendirme sonucunda dağıtılmış çalışmanın uzun vadeli sözel hatırlamayı tutarlı biçimde yükselttiğini gösterdi.',
    auditStatus: 'partial',
    auditNote:
      'Denetim: Önceki metindeki “üstünlük katsayısı” ifadesi abartılıydı; çalışma ×0,65 / ×0,85 / ×1,00 gibi bir saat çarpanı üretmez.',
  },
  {
    id: 'cepeda-2008',
    authors: 'Cepeda, N. J., Vul, E., Rohrer, D., Wixted, J. T., & Pashler, H.',
    year: 2008,
    title: 'Spacing effects in learning: A temporal ridgeline of optimal retention.',
    journal: 'Psychological Science, 19(11), 1095–1102.',
    roleInCalculator: 'Kalan güne göre azalan optimal tekrar aralığı (ISI) oranı.',
    keyFinding:
      'Optimal tekrar aralığı, 1 haftalık gecikmede sürenin yaklaşık %20–40’ı, 1 yıllık gecikmede ise yaklaşık %5–10’u civarındadır.',
    auditStatus: 'partial',
    auditNote:
      'Denetim: Arayüzdeki 0,42 − 0,135·log₁₀(Gün) eğrisi makaleden alınmış hazır denklem değil, bu iki aralığa oturtulan yaklaşıklama [Varsayım]dır.',
  },
  {
    id: 'roediger-2006',
    authors: 'Roediger, H. L., & Karpicke, J. D.',
    year: 2006,
    title: 'Test-enhanced learning: Taking memory tests improves long-term retention.',
    journal: 'Psychological Science, 17(3), 249–255.',
    roleInCalculator: 'Haftalık bloklarda aktif geri çağırma (test) ağırlığı.',
    keyFinding:
      'Tekrar okuma 5 dakika sonra üstün görünse de 2 gün ve 1 hafta sonraki hatırlamada test çözerek öğrenme belirgin biçimde öne geçer.',
    auditStatus: 'partial',
    auditNote:
      'Denetim: Çalışma saat başına ×1,00 ile ×0,65 gibi evrensel bir verim çarpanı kanıtlamaz; yalnızca test pratiğinin uzun vadeli üstünlüğünü destekler.',
  },
  {
    id: 'dunlosky-2013',
    authors: 'Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T.',
    year: 2013,
    title: 'Improving students’ learning with effective learning techniques.',
    journal: 'Psychological Science in the Public Interest, 14(1), 4–58.',
    roleInCalculator: 'Pasif, karma ve aktif-aralıklı yöntemlerin göreli sıralaması.',
    keyFinding:
      '10 yaygın teknik arasında deneme testi ve dağıtılmış çalışma yüksek; tekrar okuma ve altını çizme düşük yararlılıkta sınıflandırıldı.',
    auditStatus: 'assumption_needed',
    auditNote:
      'Denetim: Makale “pasif yöntem ≈ %65 verimdir” sayısını vermez. ×0,65 / ×0,85 / ×1,00 çarpanları hesaplayıcıda kalibre edilmiş [Varsayım]lardır.',
  },
  {
    id: 'rohrer-2007',
    authors: 'Rohrer, D., & Taylor, K.',
    year: 2007,
    title: 'The shuffling of mathematics problems improves learning.',
    journal: 'Instructional Science, 35(6), 481–498.',
    roleInCalculator: 'Matematik bloklarına karma (interleaved) soru payı ayrılması.',
    keyFinding:
      'Farklı problem türlerini karıştırarak çözmek, strateji seçimini güçlendirip 1 hafta sonraki test başarısını yükseltti.',
    auditStatus: 'assumption_needed',
    auditNote:
      'Denetim: Makale ×0,85 göreli verim çarpanını ölçmez; yalnızca karma soru sırasının bloklu çözümden üstün olduğunu destekler.',
  },
  {
    id: 'plant-2005',
    authors: 'Plant, E. A., Ericsson, K. A., Hill, L., & Asberg, K.',
    year: 2005,
    title: 'Why study time does not predict grade point average across college students.',
    journal: 'Contemporary Educational Psychology, 30(1), 96–116.',
    roleInCalculator: 'Ham saat yerine nitelikli odak süresinin esas alınması ilkesi.',
    keyFinding:
      'Ham çalışma süresi tek başına not ortalamasını zayıf açıklar; dikkat kalitesi ve bilinçli pratik belirleyicidir.',
    auditStatus: 'assumption_needed',
    auditNote:
      'Denetim: Makale 4s / 6s / 8s kırılma noktalarını veya 0,92 / 0,72 / 0,48 / 0,22 eğimlerini vermez; bu eğri tamamen [Varsayım]dır.',
  },
  {
    id: 'nonis-2010',
    authors: 'Nonis, S. A., & Hudson, G. I.',
    year: 2010,
    title: 'Performance of college students: Impact of study time and study habits.',
    journal: 'Journal of Education for Business, 85(4), 229–238.',
    roleInCalculator: 'Süre ile çalışma alışkanlığının birlikte değerlendirilmesi.',
    keyFinding:
      'Çalışma süresinin performansa katkısı zayıf ve koşulludur; verimi belirleyen unsur zaman yönetimi ve strateji kalitesidir.',
    auditStatus: 'assumption_needed',
    auditNote:
      'Denetim: Günlük etkin saat formülündeki sabit sayıları doğrudan desteklemez; yalnızca niteliksel etkileşimi destekler.',
  },
  {
    id: 'rasch-2013',
    authors: 'Rasch, B., & Born, J.',
    year: 2013,
    title: 'About sleep’s role in memory.',
    journal: 'Physiological Reviews, 93(2), 681–766.',
    roleInCalculator: 'Uyku süresinin bellek pekiştirme üzerindeki niteliksel uyarısı.',
    keyFinding:
      'Yavaş dalga uykusu (SWS) ve REM uykusu, yeni öğrenilen bilgilerin uzun süreli belleğe aktarılmasında aktif rol oynar.',
    auditStatus: 'assumption_needed',
    auditNote:
      'Denetim: Makalede “6 saat uyku = ×0,86” veya “5 saat = ×0,72” biçiminde katsayı yoktur; uyku çarpanları [Varsayım]dır.',
  },
  {
    id: 'albulescu-2022',
    authors: 'Albulescu, P., Macsinga, I., Rusu, A., Sulea, C., Bodnaru, A., & Tulbure, B. T.',
    year: 2022,
    title: '“Give me a break!” A systematic review and meta-analysis on the efficacy of micro-breaks.',
    journal: 'PLOS ONE, 17(8), e0272460.',
    roleInCalculator: 'Kısa mola (≤10 dk) önerisinin iyi oluş dayanağı.',
    keyFinding:
      '10 dakika altı molalar enerjiyi artırıp (d=0,36) yorgunluğu azaltır (d=0,35); ancak genel görev performansı üzerindeki etki küçük ve istatistiksel olarak anlamsızdır (d=0,16, p=0,116).',
    auditStatus: 'partial',
    auditNote:
      'Denetim: Önceki metin performans etkisindeki anlamsızlığı atlamıştı; ayrıca 45/10 veya 50/10 dakika YKS blok uzunlukları çalışma tarafından belirlenmemiştir [Varsayım].',
  },
  {
    id: 'buehler-1994',
    authors: 'Buehler, R., Griffin, D., & Ross, M.',
    year: 1994,
    title: 'Exploring the “planning fallacy”: Why people underestimate their task completion times.',
    journal: 'Journal of Personality and Social Psychology, 67(3), 366–381.',
    roleInCalculator: 'Ayarlanabilir planlama sapma payı kavramı.',
    keyFinding:
      'Lisans tezi tahminlerinde öğrenciler ortalama 33,9 gün öngörürken gerçek süre 55,5 gün olmuştur (planlama yanılgısı).',
    auditStatus: 'partial',
    auditNote:
      'Denetim: Varsayılan %15 sapma payı YKS öğrencilerinden ölçülmüş bir oran değildir; kullanıcı tarafından %0–%40 arası değiştirilebilir [Varsayım]dır.',
  },
  {
    id: 'adesope-2017',
    authors: 'Adesope, O. O., Trevisan, D. A., & Sundararajan, N.',
    year: 2017,
    title: 'Rethinking the use of tests: A meta-analysis of practice testing.',
    journal: 'Review of Educational Research, 87(3), 659–701.',
    roleInCalculator: 'Deneme/uygulama testlerinin tekrar okumaya göre anlamlı avantajı.',
    keyFinding:
      'Meta-analizde deneme testleri toplamda Hedges’ g=0,61; yalnızca tekrar okumaya kıyasla g=0,51 kalıcılık avantajı sağladı.',
    auditStatus: 'partial',
    auditNote:
      'Denetim: Standart sapma birimli Hedges’ g=0,51 doğrudan “×0,65 çalışma saati verimi” anlamına gelmez; sayısal çarpan [Varsayım]dır.',
  },
  {
    id: 'brunmair-2019',
    authors: 'Brunmair, M., & Richter, T.',
    year: 2019,
    title: 'Similarity matters: A meta-analysis of interleaved learning and its moderators.',
    journal: 'Psychological Bulletin, 145(11), 1029–1052.',
    roleInCalculator: 'Ders türüne göre karma çalışma uyarısı (YDT kelime ezberi istisnası).',
    keyFinding:
      '59 çalışma (8.466 katılımcı): karma çalışma genel olarak g=0,42 ve matematikte g=0,34; kelime listelerinde ise g=−0,39 ile bloklu çalışmanın gerisindedir.',
    auditStatus: 'supported',
    auditNote: 'Denetim: İstatistikler ve YDT kelime uyarısı kaynakla doğrudan uyumludur.',
  },
  {
    id: 'rohrer-2015',
    authors: 'Rohrer, D., Dedrick, R. F., & Stershic, S.',
    year: 2015,
    title: 'Interleaved practice improves mathematics learning.',
    journal: 'Journal of Educational Psychology, 107(3), 900–908.',
    roleInCalculator: 'Matematikte karma soru çözümünün sınıf içi kanıtı.',
    keyFinding:
      'Gerçek sınıf ortamında karma matematik alıştırmaları gecikmeli sınavda bloklu çözüme kıyasla belirgin başarı artışı üretti.',
    auditStatus: 'supported',
    auditNote: 'Denetim: Niteliksel olarak desteklenir; sabit bir ×0,85 saat çarpanı sağlamaz.',
  },
  {
    id: 'okano-2019',
    authors: 'Okano, K., Kaczmarzyk, J. R., Dave, N., Gabrieli, J. D. E., & Grossman, J. C.',
    year: 2019,
    title: 'Sleep quality, duration, and consistency are associated with better academic performance in college students.',
    journal: 'npj Science of Learning, 4, 16 (1–5).',
    roleInCalculator: 'Düzenli ve tutarlı uyku alışkanlığının önemi.',
    keyFinding:
      'MIT öğrencileri (n=88) takibinde uyku süresi, kalitesi ve tutarlılığı not varyansının yaklaşık %25’ini açıkladı; tek gecelik sınav öncesi uyku anlamlı değildi.',
    auditStatus: 'partial',
    auditNote:
      'Denetim: Korelasyonel üniversite örneklemidir; nedensel bir YKS uyku katsayısı değildir.',
  },
  {
    id: 'gollwitzer-2006',
    authors: 'Gollwitzer, P. M., & Sheeran, P.',
    year: 2006,
    title: 'Implementation intentions and goal achievement: A meta-analysis of effects and processes.',
    journal: 'Advances in Experimental Social Psychology, 38, 69–119.',
    roleInCalculator: 'Haftalık programdaki “Eğer–Öyleyse” başlama kuralı önerisi.',
    keyFinding:
      '94 bağımsız testte somut “Eğer–Öyleyse” uygulama niyetleri hedefe ulaşmada d=0,65 etki büyüklüğü üretti.',
    auditStatus: 'supported',
    auditNote: 'Denetim: İstatistikler kaynakla uyumludur; hesaplamada çarpan olarak kullanılmaz, yalnızca davranış önerisidir.',
  },
];

export const MODEL_ASSUMPTIONS_LIST: Array<{ parameter: string; value: string; reason: string }> = [
  {
    parameter: 'Ders bazlı k ve τ = k·C/2',
    value: 'k = 4,0 – 11,0 sa/net (r = 0,5’te)',
    reason: 'YKS için yayımlanmış evrensel bir τ verisi yoktur; başlangıç varsayımıdır ve isteğe bağlı deneme verisiyle kişiselleştirilebilir.',
  },
  {
    parameter: 'Saat ve hız belirsizlik bandı',
    value: '±%20 (0,8× – 1,2×)',
    reason: 'Bireysel öğrenme hızı farklarını tek sayı yerine aralık olarak göstermek için kullanılan duyarlılık bandıdır.',
  },
  {
    parameter: 'Günlük odak eğrisi eğimleri',
    value: '0–4s: 0,92 · 4–6s: 0,72 · 6–8s: 0,48 · 8s+: 0,22',
    reason: 'Plant et al. (2005) yalnızca niteliksel azalan verimi destekler; kırılma noktaları kalibrasyon varsayımıdır.',
  },
  {
    parameter: 'Yöntem verim çarpanları',
    value: 'Pasif 0,65 · Karma 0,85 · Aktif+Aralıklı 1,00',
    reason: 'Literatür tekniklerin sırasını destekler; bu kesin oranlar doğrudan ölçülmüş sabitler değildir.',
  },
  {
    parameter: 'Uyku ve dinlenme düzeltmesi',
    value: 'Uyku 0,50–1,00 · 7 gün: 0,94 · Sapma: %15',
    reason: 'Rasch & Born (2013) ve Buehler et al. (1994) ilkelerinden esinlenen ayarlanabilir varsayımlardır.',
  },
  {
    parameter: 'Altyapı hızı ve ÖSYM puan bandı',
    value: '0,80 / 1,00 / 1,25 · ±11–14 puan',
    reason: 'Bireysel ön bilgi ve yıllık standart sapma kaymasını yansıtmak için eklenen şeffaf varsayımlardır.',
  },
];

export const TURKISH_WEEKDAYS = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
] as const;
