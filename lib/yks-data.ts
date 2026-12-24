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
      'everycalculators.com reklam ve SEO odaklı çok amaçlı bir hesaplayıcı dizinidir (Scam Detector güven puanı ~30.7/100; gizli WHOIS ve Cloudflare HTTP 403 engeli). Açık kaynak kodlu veya hakemli akademik bir referans değildir; kesin bir dolandırıcılık/zararlı yazılım kanıtı bulunmamakla birlikte yüksek riskli sınav kararları için resmi College Board / ÖSYM kaynaklarının yerini tutamaz.',
    yksFix:
      'Tüm hesaplama formülleri açık kaynak, istemci tarafında çalışan, üçüncü taraf veri toplamayan ve her katsayısı arayüzde denetlenebilir şeffaf bir yapıya taşındı.',
    citation: 'Scam Detector & Bağımsız SEO/Araç Dizin İncelemesi',
  },
  {
    area: 'Sınav kuralları uyumsuzluğu',
    originalIssue:
      'Dijital SAT’ta dahili Desmos ve onaylı grafik hesap makineleri (TI-84 vb.) kullanılabilir. YKS’ye bu yaklaşım doğrudan aktarılamaz.',
    yksFix:
      'ÖSYM YKS’de tüm hesap makinelerini kesin olarak yasakladığı için odak, sınav içi kısa yol scriptlerinden kanıta dayalı çalışma programı ve net-puan optimizasyonuna kaydırıldı.',
    citation: 'ÖSYM YKS Başvuru ve Uygulama Kılavuzu',
  },
  {
    area: 'Doğrusal çalışma saati varsayımı',
    originalIssue:
      'Ham çalışma saatini doğrusal puan artışına çevirmek, yorgunluk ve bilişsel azalan verim etkisini yok sayarak aşırı iyimser hedefler üretir.',
    yksFix:
      'Günde 4 saatlik derin odak eşiğinden sonra marjinal verimin düştüğü içbükey (azalan verimli) bir etkinlik eğrisi uygulandı.',
    citation: 'Plant, Ericsson, Hill & Asberg (2005); Nonis & Hudson (2010)',
  },
  {
    area: 'Pasif ve bloklu tekrar hatası',
    originalIssue:
      'Tek tip konu blokları ve pasif tekrar listeleri, kısa vadede “öğrendim yanılsaması” yaratır ve sınav anında strateji seçimini zayıflatır.',
    yksFix:
      'Haftalık program; aktif geri çağırma (test), karma soru çözümü (interleaving) ve sınava kalan güne göre dinamik aralıklı tekrar oranlarına ayrıldı.',
    citation: 'Dunlosky et al. (2013); Roediger & Karpicke (2006); Rohrer & Taylor (2007)',
  },
  {
    area: 'Sabit tekrar aralıkları',
    originalIssue:
      'Kalan süreye bakılmaksızın aynı sıklıkta tekrar önermek, unutma eğrisiyle uyumsuz zaman kaybına yol açar.',
    yksFix:
      'Sınava kalan güne göre optimal tekrar aralığı (ISI) “zamansal sırt” oranıyla (kısa vadede %20–40, uzun vadede %5–10) dinamik olarak hesaplanır.',
    citation: 'Cepeda et al. (2006, 2008)',
  },
  {
    area: 'Uyku, sapma payı ve belirsizlik',
    originalIssue:
      'Öğrencilerin planlarını %100 uygulayacağı varsayılır; uyku kesintisi, başlangıç altyapı farkı ve yıllık standart sapma aralıkları gizlenir.',
    yksFix:
      'Ayarlanabilir planlama sapma payı (varsayılan %15, aralık %0–%40), uyku pekiştirme katsayısı, altyapı hızı ve ±%20 duyarlılık bandı eklendi. Deneme çözümü kayıp sayılmaz; aktif test payına dahildir.',
    citation: 'Buehler et al. (1994); Rasch & Born (2013); Albulescu et al. (2022)',
  },
];

export interface AcademicCitation {
  id: string;
  authors: string;
  year: number;
  title: string;
  journal: string;
  roleInCalculator: string;
  keyFinding: string;
}

export const ACADEMIC_CITATIONS: AcademicCitation[] = [
  {
    id: 'cepeda-2006',
    authors: 'Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D.',
    year: 2006,
    title: 'Distributed practice in verbal recall tasks: A review and quantitative synthesis.',
    journal: 'Psychological Bulletin, 132(3), 354–380.',
    roleInCalculator: 'Aralıklı tekrarın toplu (cramming) çalışmaya göre üstünlük katsayısı.',
    keyFinding:
      '317 deney ve 839 değerlendirme sonucunda dağıtılmış çalışmanın uzun vadeli hatırlamayı tutarlı şekilde yükselttiğini kanıtladı.',
  },
  {
    id: 'cepeda-2008',
    authors: 'Cepeda, N. J., Vul, E., Rohrer, D., Wixted, J. T., & Pashler, H.',
    year: 2008,
    title: 'Spacing effects in learning: A temporal ridgeline of optimal retention.',
    journal: 'Psychological Science, 19(11), 1095–1102.',
    roleInCalculator: 'Kalan güne göre dinamik tekrar aralığı (ISI) hesabı.',
    keyFinding:
      'Optimal tekrar aralığı, sınav 1 hafta uzaktaysa sürenin yaklaşık %20–40’ı, 1 yıl uzaktaysa yaklaşık %5–10’u civarındadır.',
  },
  {
    id: 'roediger-2006',
    authors: 'Roediger, H. L., & Karpicke, J. D.',
    year: 2006,
    title: 'Test-enhanced learning: Taking memory tests improves long-term retention.',
    journal: 'Psychological Science, 17(3), 249–255.',
    roleInCalculator: 'Aktif geri çağırma (%35 test) yönteminin verim çarpanı.',
    keyFinding:
      'Tekrar okuma yalnızca 5 dakika sonra üstün görünür; 2 gün ve 1 hafta sonraki ölçümlerde test çözerek öğrenme belirgin biçimde öne geçer.',
  },
  {
    id: 'dunlosky-2013',
    authors: 'Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T.',
    year: 2013,
    title: 'Improving students’ learning with effective learning techniques.',
    journal: 'Psychological Science in the Public Interest, 14(1), 4–58.',
    roleInCalculator: 'Pasif, karma ve aktif-aralıklı çalışma profillerinin karşılaştırılması.',
    keyFinding:
      '10 yaygın teknik arasında deneme testi ve dağıtılmış çalışma en yüksek etkiye sahipken, tekrar okuma ve altını çizme düşük etkilidir.',
  },
  {
    id: 'rohrer-2007',
    authors: 'Rohrer, D., & Taylor, K.',
    year: 2007,
    title: 'The shuffling of mathematics problems improves learning.',
    journal: 'Instructional Science, 35(6), 481–498.',
    roleInCalculator: 'Haftalık programdaki karma (interleaved) soru blokları.',
    keyFinding:
      'Farklı problem türlerini karıştırarak çözmek, öğrencinin hangi formül veya yöntemi seçeceğini öğrenmesini sağlayarak 1 hafta sonraki test başarısını yükseltir.',
  },
  {
    id: 'plant-2005',
    authors: 'Plant, E. A., Ericsson, K. A., Hill, L., & Asberg, K.',
    year: 2005,
    title: 'Why study time does not predict grade point average across college students.',
    journal: 'Contemporary Educational Psychology, 30(1), 96–116.',
    roleInCalculator: 'Günlük 4 saat üzeri derin çalışma için azalan verim eğrisi.',
    keyFinding:
      'Ham çalışma süresi tek başına not ortalamasını zayıf açıklar; dikkat kalitesi ve bilinçli pratik sınırı belirleyicidir.',
  },
  {
    id: 'nonis-2010',
    authors: 'Nonis, S. A., & Hudson, G. I.',
    year: 2010,
    title: 'Performance of college students: Impact of study time and study habits.',
    journal: 'Journal of Education for Business, 85(4), 229–238.',
    roleInCalculator: 'Süre ile çalışma alışkanlığı etkileşiminin birleşik verim modeli.',
    keyFinding:
      'Çalışma süresinin performansa katkısı zayıf ve koşulludur; verimi belirleyen unsur zaman yönetimi ve strateji kalitesidir.',
  },
  {
    id: 'rasch-2013',
    authors: 'Rasch, B., & Born, J.',
    year: 2013,
    title: 'About sleep’s role in memory.',
    journal: 'Physiological Reviews, 93(2), 681–766.',
    roleInCalculator: 'Uyku süresi pekiştirme katsayısı (6 saat altı keskin düşüş).',
    keyFinding:
      'Yavaş dalga uykusu (SWS) ve REM uykusu, yeni öğrenilen bildirimsel bilgilerin hipokampustan uzun süreli belleğe aktarılmasında aktif rol oynar.',
  },
  {
    id: 'albulescu-2022',
    authors: 'Albulescu, P., Macsinga, I., Rusu, A., Sulea, C., Bodnaru, A., & Tulbure, B. T.',
    year: 2022,
    title: '“Give me a break!” A systematic review and meta-analysis on the efficacy of micro-breaks.',
    journal: 'PLOS ONE, 17(8), e0272460.',
    roleInCalculator: 'Ders bilişsel yüküne göre mikro/uzun mola süresi önerisi.',
    keyFinding:
      '10 dakika altı molalar enerjiyi artırıp (d=0,36) yorgunluğu azaltır (d=0,35); yüksek bilişsel yükte ise daha uzun toparlanma molaları gerekir.',
  },
  {
    id: 'buehler-1994',
    authors: 'Buehler, R., Griffin, D., & Ross, M.',
    year: 1994,
    title: 'Exploring the “planning fallacy”: Why people underestimate their task completion times.',
    journal: 'Journal of Personality and Social Psychology, 67(3), 366–381.',
    roleInCalculator: 'Ayarlanabilir planlama sapma payı (varsayılan %15; %0–%40 arası serbest).',
    keyFinding:
      'Açık uçlu tez planlarında öğrencilerin öngördükleri 33,9 gün yerine 55,5 güne ihtiyaç duyması, sabit tarihli planlarda dahi ölçülü bir sapma payı bırakmanın gerçekçi olduğunu gösterir.',
  },
  {
    id: 'adesope-2017',
    authors: 'Adesope, O. O., Trevisan, D. A., & Sundararajan, N.',
    year: 2017,
    title: 'Rethinking the use of tests: A meta-analysis of practice testing.',
    journal: 'Review of Educational Research, 87(3), 659–701.',
    roleInCalculator: 'Pasif tekrar (×0,65) ile aktif geri çağırma (×1,00) göreli oran doğrulaması.',
    keyFinding:
      'Geniş kapsamlı meta-analizde deneme/uygulama testleri toplamda Hedges’ g=0,61; yalnızca tekrar okumaya kıyasla g=0,51 anlamlı kalıcılık avantajı sağladı.',
  },
  {
    id: 'brunmair-2019',
    authors: 'Brunmair, M., & Richter, T.',
    year: 2019,
    title: 'Similarity matters: A meta-analysis of interleaved learning and its moderators.',
    journal: 'Psychological Bulletin, 145(11), 1029–1052.',
    roleInCalculator: 'Ders türüne göre karma çalışma uyarısı (Matematikte yararlı, kelime ezberinde bloklu daha iyi).',
    keyFinding:
      '59 çalışma (8.466 katılımcı) sonucunda karma çalışma genel olarak g=0,42 ve matematikte g=0,34 katkı sağlarken; kelime ezberinde g=−0,39 ile bloklu çalışmanın gerisinde kaldı.',
  },
  {
    id: 'rohrer-2015',
    authors: 'Rohrer, D., Dedrick, R. F., & Stershic, S.',
    year: 2015,
    title: 'Interleaved practice improves mathematics learning.',
    journal: 'Journal of Educational Psychology, 107(3), 900–908.',
    roleInCalculator: 'TYT/AYT Matematik bloklarındaki karma soru dağılımının saha kanıtı.',
    keyFinding:
      'Gerçek sınıf ortamında yapılan uzun süreli deneyde karma matematik alıştırmaları, gecikmeli sınavda bloklu çözüme kıyasla belirgin başarı artışı üretti.',
  },
  {
    id: 'okano-2019',
    authors: 'Okano, K., Kaczmarzyk, J. R., Dave, N., Gabrieli, J. D. E., & Grossman, J. C.',
    year: 2019,
    title: 'Sleep quality, duration, and consistency are associated with better academic performance in college students.',
    journal: 'npj Science of Learning, 4, 16 (1–5).',
    roleInCalculator: 'Düzenli uyku vurgusu (tek gecelik değil, haftalar süren uyku tutarlılığı).',
    keyFinding:
      'MIT öğrencileriyle yapılan nesnel takip çalışmasında uyku süresi, kalitesi ve tutarlılığı dönem notlarındaki varyansın yaklaşık %25’ini açıkladı; sınav öncesi tek gece tek başına belirleyici değildi.',
  },
  {
    id: 'gollwitzer-2006',
    authors: 'Gollwitzer, P. M., & Sheeran, P.',
    year: 2006,
    title: 'Implementation intentions and goal achievement: A meta-analysis of effects and processes.',
    journal: 'Advances in Experimental Social Psychology, 38, 69–119.',
    roleInCalculator: 'Haftalık programdaki “Eğer–Öyleyse” başlama kuralı önerisi.',
    keyFinding:
      '94 bağımsız deneyde “Eğer şu saat/durum olursa şu görevi başlatacağım” biçimindeki somut planların hedefe ulaşmada d=0,65 orta-büyük etki yarattığı doğrulandı.',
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
