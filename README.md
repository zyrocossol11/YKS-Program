# YKS Program Hesaplayıcısı

`everycalculators.com/program-calculator-for-sat.html` sayfasının güvenilirlik analizi ve hakemli bilişsel psikoloji araştırmaları ışığında iyileştirilerek **YKS (TYT – AYT – YDT)** için uyarlanmış sade, açık kaynaklı ve şeffaf çalışma programı hesaplayıcısı.

## Neden Doğrudan Kopyalanmadı?

1. **Güvenilirlik ve şeffaflık eksikliği:** `everycalculators.com` yeni ve reklam destekli bir genel hesaplayıcı dizinidir; otomatik alan adı güvenlik analizlerinde düşük güven puanı (~30.7/100) almaktadır ve Cloudflare bot engeli (HTTP 403) arkasında formül kaynakları açıkça denetlenememektedir.
2. **Sınav kuralları uyumsuzluğu:** Dijital SAT’ta dahili Desmos ve onaylı grafik hesap makineleri serbesttir; **ÖSYM YKS’de tüm hesap makineleri kesin olarak yasaktır.**
3. **Bilimsel eksiklikler:** Ham çalışma saatini doğrusal verime çevirme, sabit tekrar aralığı, pasif/bloklu çalışma ve uyku/mola etkilerini yok sayma gibi hatalar hakemli çalışmalarla düzeltildi.

## Kullanılan Akademik Çalışmalar

- **Cepeda et al. (2006)** — *Psychological Bulletin*: Dağıtılmış çalışmanın (spaced practice) toplu çalışmaya üstünlüğü.
- **Cepeda et al. (2008)** — *Psychological Science*: Sınava kalan güne göre optimal tekrar aralığı (zamansal sırt).
- **Roediger & Karpicke (2006)** — *Psychological Science*: Test etkisi (aktif geri çağırma).
- **Dunlosky et al. (2013)** — *Psychological Science in the Public Interest*: 10 öğrenme tekniğinin etki sıralaması.
- **Rohrer & Taylor (2007)** — *Instructional Science*: Karma (interleaved) problem çözme.
- **Plant, Ericsson, Hill & Asberg (2005)** — *Contemporary Educational Psychology*: Ham çalışma süresi ve bilinçli pratik sınırı (~4 saat/gün).
- **Nonis & Hudson (2010)** — *Journal of Education for Business*: Süre ile çalışma alışkanlığı etkileşimi.
- **Rasch & Born (2013)** — *Physiological Reviews*: Uyku ve bellek pekiştirmesi.
- **Albulescu et al. (2022)** — *PLOS ONE*: Bilişsel yüke göre mikro ve toparlanma molaları.

## Özellikler

- Puan türü desteği: **SAY, EA, SÖZ, DİL** (ÖSYM %40 TYT + %60 AYT/YDT oranları)
- **4 yanlış 1 doğruyu götürür** net hesabı + satır içi Doğru/Yanlış hesaplayıcı
- **OBP hesabı** (`Diploma × 5 × 0,12`; kırık OBP için `0,06`) ve ± belirsizlik bandı
- Azalan verim eğrisi ve Cepeda (2008) optimal tekrar aralığı (ISI) canlı SVG grafikleri
- Otomatik haftalık çalışma programı (`localStorage` kayıtlı)
- **Yazdır**, **CSV İndir** ve **JSON İndir** desteği
- Sıfır sunucu bağımlılığı, sıfır veri toplama

## Yerel Kurulum

```bash
npm install
npm test
npm run dev
```

Tarayıcıda `http://localhost:3000` adresini açın.

## GitHub ve Vercel ile Yayınlama

1. Projeyi GitHub deposuna gönderin (`git init`, `git add .`, `git commit`, `git push`).
2. [Vercel](https://vercel.com) panelinden **Add New → Project** seçip GitHub deponuzu bağlayın.
3. Framework otomatik olarak **Next.js** algılanır; hiçbir ortam değişkeni (env) gerekmez.
4. **Deploy** butonuna basın. Her `push` işleminde `.github/workflows/ci.yml` otomatik olarak test, lint ve build kontrollerini çalıştırır.

## Uyarı

Tahmini YKS puanları, ÖSYM’nin yıllık ortalama ve standart sapma normalizasyonu nedeniyle kesin sonuç değil, planlama amaçlı belirsizlik bandı içeren yaklaşımlardır. Resmi kurallar için güncel ÖSYM YKS kılavuzunu esas alın.
