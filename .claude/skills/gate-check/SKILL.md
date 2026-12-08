---
name: gate-check
description: "Bir fazın tüm task'ları bittikten sonra faz kapanışını doğrular — uçtan uca demo kaydı, test, build, ortam, migration, faz satırları, öğrenim terfisi, backlog hijyeni. Kullan: 'FX gate check', 'faz kontrolü', /gate-check FX. Ayrı chat'te."
user-invocable: true
---

# Gate Check — Faz Sonu Doğrulama

> **Ne zaman:** Bir fazın tüm task'ları tamamlandıktan ve fazın uçtan uca demosu yapıldıktan sonra, sonraki faza geçiş onayı için.
> **Tetikleme:** "FX gate check", "faz kontrolü" veya `/gate-check FX`.
> **Parametre:** `hedef` — faz numarası (örn. `F0`, `F1`)
> **Kural:** **Ayrı chat**'te çalıştırılır. Gate check PASS vermeden sonraki faza geçilmez. Kapının satır kuralları `Docs/12_VALIDATION_PROTOCOL.md` §6.2, §6.3, §7.5 ve §8.4'tedir; bu skill onları adım adım işletir.
> **Yapan denetlemez:** kapı ajanı denetçidir; para ya da güvenlik kodu yazmaz (Adım 8).

---

## Ön kontrol

1. **Faz tamamlanmış mı?** `Docs/IMPLEMENTATION_STATUS.md`'de fazın tüm task'ları `✓ Tamamlandı` mı? `✗ FAIL` varsa ya da `⛔ BLOCKED` varsa gate başlatılmaz. Tek istisna: bütün kabul kriterleri proje sahibinin dış girdisine bağlı olduğu için `OWNER_INPUT` alt türüyle `⬚ Bekliyor (sahip girdisi)` kalan task (`00 §D.8`; bu işaret `⛔` değildir); gate başlar, o ölçütün çevrimdışı payını denetler ve gözlem payını Adım 8'in açık risk envanterine yazar (proje sahibinin o risk için onayıyla, `12 §8.4`).
2. **Rapor tutarlılığı:** Her task için rapor mevcut ve finalize mi? Status tablosu ile rapor verdict'leri eşleşiyor mu? PR numaraları birebir mi?
3. **Working tree temiz mi?** Dirty ise karar al (task/validate Adım -1 ile aynı kural).
4. **Ana dal CI yeşil mi?** Son 3 tamamlanmış run (`gh run list --branch main --status completed --limit 3`) + HEAD commit'in tüm workflow'ları.
5. **Ortam bilgisi kaydedilir** — çalıştırma ortamının sürümleri (runtime, container motoru, paket yöneticisi). Gate raporu tekrar edilebilir olmalı.
6. **Faz ölçütünün aracı var mı?** Fazın `11 §6.2` ve `12 §6.2` ölçütleri bir araç gerektiriyorsa (tarayıcı gözlemi, erişilebilirlik taraması vb.) aracı kuran task faz planında ve status'ta ✓ olmalıdır; yoksa kapıda araç kurulmaz — kapı FAIL verir ve aracı kuran task faza eklenir.
7. **Uçtan uca demo kaydı var mı?** (Adım 0.) Fazın demo kaydı `Docs/CHECKPOINT_REPORTS/DEMO_E2E_FX*.md` yoksa ya da bulguları düzeltilmeden kalmışsa **gate başlatılmaz**.
8. **Büyük faz bölünür.** Çok task'lı ya da yüzlerce backlog kalemi taşıyan fazın kapısı tek ajanın bağlamına sığmaz: kapı baştan parçalara bölünerek planlanır — test ve ortam · matris ve faz satırları · backlog · kayıt, öğrenim ve rapor — ve her parça devir notuyla yürür.

---

## Adım 0 — Uçtan uca demo (her faz kapısından önce)

Testlerin yakalamadığını bulur: tek tek yeşil testler, kullanıcının gerçekten yürüdüğü yolda para hatası, çöken akış ya da kullanıcıya görünen teknik metin bırakabilir. **Demo adım kaydı olmadan kapı kapanmaz.** Demoyu kapı ajanı değil, ana oturum (ya da proje sahibi) yapar; bulguların düzeltmesi yeni task ve bağımsız doğrulamayla yapılır (yapan denetlemez).

**Yöntem:**

1. **Plan.** Demo planı (`demo-plan.md` gibi, depo dışında ya da çalışma klasöründe) bir **hikâye** kurar: kurgusal bir işletme ve rollerin her biri için bir kişi (yönetici, üye kullanıcı, misafir vb.); bölümler ekran envanterinin bütün ekranlarını ve e-postalarını kullanıcının ilk deneyeceği sırayla gezer. Plan **demo ortamı farklarını** ayrı listeler (ürün hatası değildir: yerel port, test servisleri, zamanı ileri almak için veri düzeltmesi vb.).
2. **Boş kurulum.** Demo boş veritabanından, kurulum belgesinin adımlarıyla başlar; hazır kayıt kestirmesi kullanılmaz. Ortam yereldir ve işçilerin ortamlarından ayrıdır; demo sürerken işçiler bu ortama dokunmaz ve aynı makinedeki işçi konteynerleri kaynak sınırıyla açılır.
3. **Gerçek tarayıcı, gerçek kullanıcı gibi.** Her adım tarayıcıda yürütülür: önce boş ve hatalı girdi, sonra doğru girdi; Enter ile gönderme; "ikinci kez" hâlleri (aynı işlemin ikinci denemesi, aynı bağlantının ikinci açılışı); gelen e-postaların bağlantıları açılır. Her ekranın görüntüsü üç genişlikte (dar, orta, geniş) alınır ve **bakılır**.
4. **Adım kaydı.** Her adım bir tablo satırıdır: `| # | Ekran | Eylem | Gözlenen | Önceki demo bulgusu → şimdi | Yeni sorun |`. Gözlenen metin ekrandaki gibi yazılır; sır, parola ve gerçek kişi verisi yazılmaz. Ekran görüntüleri depoya girmez.
5. **Bulgu ve düzeltme planı.** Bulgular ağırlığına göre sınıflanır — para, veri ya da durum hatası · kullanıcıya görünen hata (teknik metin, çöken akış) · kullanılabilirlik ve tutarlılık · küçük — ve "gözlem (hata değil)" ayrı tutulur. Her bulgu adım numarasıyla anılır; düzeltme planı bulguları faza **yeni task(lar)** olarak ekler ve her bulguyu bir kabul kriterine bağlar.
6. **Kayıt.** Adım kaydı ve düzeltme planı bir docs PR'ıyla `Docs/CHECKPOINT_REPORTS/DEMO_E2E_FX.md`'ye (sonraki turlar `_2`, `_3`…) yazılır; plan PR'ı task'ları `11`'e ve status'a, kararları karar kaydına ekler.
7. **Yeniden demo.** Düzeltme task'ları merge edilince demo boş kurulumdan yinelenir; kayıt her adımda önceki turun bulgusunun düzelip düzelmediğini yazar. **Bulgular küçük ve işlev hatası yoksa** tam demo yinelenmez: düzeltilen maddelerin ekranları boş kurulumdan **hedefli** denenir ve kayıt `| # | Ekran | Eylem | Gözlenen | Sonuç |` tablosuyla yazılır.
8. Demonun bulduğu ve testlerin kaçırdığı her hata sınıfı Adım 7'de öğrenim olarak yazılır (hangi test türü yakalamalıydı).

---

## Adım 1 — Regresyon testi

9. **Mevcut fazın testleri** — tüm test katmanları. Sonuçları kaydet (sayı, süre, başarısız varsa detay). Uzun koşular `Docs/09_CODING_GUIDELINES.md` "Test kuralları"nın koşu kurallarıyla parçalara bölünür; tarayıcı sınıfları motor, yol ve sınıf grubu olarak ayrı çağrılarla koşulur ve bir ölçütün kaydı tek çağrıda tamamlanır.

10. **Önceki fazların testleri** (ilk fazdan sonra) — tekrar çalıştırılır. Kırılan test = **S2 Kırılma** → gate FAIL. Kayıtlı `Durum` yeterli değildir: kanıtı Test raporu olmayan `12` satırlarından yeni kodun etkileyebilecekleri kanıt yeniden üretilerek doğrulanır (`12 §6.2` "Regresyon kontrolü", §11 "Faz geçişi"; şüphede yeniden doğrulanır, §8.3). Daha önce PASS almış satırın FAIL'i **S2 Kırılma**dır, satır severity'sini ayrıca alır (`12 §11.1` madde 2) → gate FAIL.

> **Test altyapısı artefaktı ≠ regresyon.** Paralel koşumda kaynak açlığından düşen testler *rasyonelize edilmez*, **temiz yeniden koşumla** ayrıştırılır: (a) seri/izole koşumda geçiyor mu, (b) aynı commit'in CI run'ı yeşil mi. Her iki kanıt da yoksa bu bir regresyondur.

---

## Adım 2 — Build ve ortam

11. **Temiz build** — tüm bileşenler.

12. **Fresh environment smoke test** — tüm servisleri sıfırdan ayağa kaldır, health check'leri doğrula, sonra temizle (konteynerler volume'üyle). Servislerin **hepsi** ayağa kalkmalı.

   **⚠ Hangi konfigürasyonla?** Bu adım **test/E2E konfigürasyonuyla** tatmin edilebilir — ve genellikle öyle olur, çünkü o konfigürasyon zaten çalışır durumdadır. Rapora **hangi konfigürasyonun kullanıldığı açıkça yazılır**.

   - Ara fazlarda test konfigürasyonu **kabul edilebilir**.
   - **Son fazda (kapanış) gerçek dağıtım konfigürasyonu zorunludur** — bkz. `00 §L.1` boot provası. Bir referans projede son gate, E2E harness'ının kendi konfigürasyonuyla ✓ PASS aldı; gerçek dağıtım konfigürasyonu ilk kez kapanıştan sonra denendi ve **hiç açılmadı**.

---

## Adım 3 — Migration rehearsal (veri katmanı fazından itibaren)

13. Temiz veritabanı üzerinde:
    - Model doğrulama (bekleyen model değişikliği uyarısı var mı?)
    - İlk uygulama — migration zinciri hatasız mı?
    - **İdempotency** — ikinci kez çalıştır, no-op olmalı
    - Seed verisi yükleniyor mu, sayılar bekleneni veriyor mu?

---

## Adım 4 — Traceability, faz satırları ve boşluk taraması

14. **Traceability matrix kontrolü** — `Docs/11_IMPLEMENTATION_PLAN.md` §7'deki matriste bu fazda implement edilmesi gereken her kaynak öğe implement edilmiş mi? Eşlenip implement edilmeyen öğe = **S3 Eksik**. Matris ile task metni (kabul kriterleri, doküman satırı) ayrışıyorsa kanıt zayıftır; bulgu olarak yazılır.

15. **Vacuous test taraması** — `skip` / `fixme` / `only` / `expect(true)` / boş assertion araması. Geçen ama hiçbir şey doğrulamayan test, boşluğun gizlenmiş hâlidir.

16. **Doküman uyumu** — enum değerleri, API sözleşmeleri, entity alanları referans dokümanlarla tutarlı mı?

    **Faz satırları (`12 §6.2`, `11 §6.2`):** fazın `11 §6.2` ek kontrolleri ve `12 §6.2` tablosunda bu faz için sayılan `12` satırları okunur, kanıtları üretilir ve gate raporunun "Faz Satırları" tablosuna satır kimliğiyle yazılır. Hiçbir task doğrulamasına düşmeyen ölçüt satırlarının durum sahibi kapıdır. Satır `PASS` ya da kaydı bulunan `KABUL EDİLMİŞ RİSK` (`grep -rn 'VAL-…' Docs/DEFERRED_BACKLOG.md Docs/DEFERRED_BACKLOG.d/`; `12 §8.4`) değilse — `BEKLEMEDE` dahil — verdict FAIL'dir. Satırların `Durum` hücresi gate raporuyla aynı commit'te güncellenir (`12 §7.5`).

    **Son fazın gate'i — final çıkış (`12 §6.3`):** `.github/ci-commands.env`'de `E2E_MAIN_CMD=PENDING` kaldıysa verdict FAIL'dir (Adım 8). Yukarıdaki satırlara ek olarak `12 §6.3` tablosunun her kriteri satır kimlikleriyle işaretlenir ve gate raporunun "Final Çıkış" tablosuna yazılır: tüm KRİTİK satırlar `PASS` (kimliklerle sayım) · ORTA satırlar `PASS` ya da kaydı bulunan `KABUL EDİLMİŞ RİSK` · `BEKLEMEDE` kalan DÜŞÜK satırlar kimliğiyle listelenir (istisna yalnız son fazın gate'inde okunmayan satır içindir) · çekirdek entegrasyon: Kanıt ortamı `sandbox`/`gerçek` olan satırlar `mock` ile `PASS` sayılmaz · seviye F satırları · kabul kanıtı. Final çıkış bütün faz gate'lerinin `PASS`'ini varsayar (`12 §5`); biri eksikse bu tablo doldurulmaz, verdict FAIL'dir. Gate raporu "bu MVP'nin son uygulama fazıdır" notunu taşır.

---

## Adım 5 — Güvenlik özeti

17. Bu fazdaki tüm task'ların mini güvenlik kontrollerini derle:
    - Açık kalan güvenlik bulgusu var mı?
    - **Yeni dış bağımlılıklar** — faz aralığındaki manifest diff'i (`git diff <önceki-tag>..HEAD -- <manifest dosyaları>`)
    - Auth/authorization değişiklikleri özeti
    - Kod içine gömülmüş secret taraması

---

## Adım 6 — Verdict

18. **Verdict:**
    - **PASS** — demo kaydı var ve bulguları kapanmış, testler geçiyor, build temiz, ortam ayağa kalkıyor, migration temiz, traceability boşluğu yok, S2 yok, fazın `12` satırları ve `11 §6.2` ek kontrolleri karşılanmış (Adım 4), açık risk envanteri proje sahibince görülmüş ve kabul edilmiş (Adım 8; `12 §6.2`)
    - **FAIL** — en az bir kritik bulgu (demo kaydı yok, kırık test, build hatası, traceability boşluğu, S2, `PASS` ya da kaydı bulunan `KABUL EDİLMİŞ RİSK` olmayan faz satırı, kaydı olmayan `KABUL EDİLMİŞ RİSK` hücresi, son fazda `E2E_MAIN_CMD=PENDING`)

19. **Bloke-etmeyen bulgular** ayrı tabloda listelenir. Her biri ya bu gate'in chore PR'ında kapatılır ya `Docs/DEFERRED_BACKLOG.md`'ye forward edilir. **Kaydı olmayan bulgu yoktur.** Bloke-etmeyen bulgu yalnız `12` satırına bağlı olmayan gözlemdir: FAIL alan satır severity'sine bakılmadan bloke eder ve backlog'a yalnız proje sahibinin o risk için onayıyla `KABUL EDİLMİŞ RİSK` olarak yazılır (KRİTİK olamaz; `12 §8.4`); düzeltme bu fazda yapılır (`12 §8.2`).

---

## Adım 7 — Öğrenim terfisi (00 §K)

20. **Bir faz, öğrenimi yazılmadan kapanmaz.** Bu adım atlanamaz.

    Her öğrenim için:
    1. Ne beklenmedik şekilde çalıştı / çalışmadı?
    2. Sınıfla:
       - **Tek seferlik gözlem** → yalnız gate raporunda kalır
       - **Tekrarlanacak desen** → `Docs/00_PROJECT_METHODOLOGY.md`'nin öğrenim bölümüne yazılır
       - **İhlali önleyen kural** → **terfi eder**: hedef katman (L1–L5) + hedef dosya belirtilir ve **aynı chore PR'ında uygulanır**
    3. Gate raporuna "Öğrenim terfileri" tablosu:

    | # | Öğrenim | Sınıf | Hedef katman | Uygulanan değişiklik |
    |---|---|---|---|---|

    **Terfi kaydı boşsa gerekçesi yazılır** ("bu fazda kurala dönüşecek öğrenim çıkmadı"). Boş bırakılmış bir terfi tablosu, kapanmamış bir gate demektir.

    **Playbook'a geri akış:** sonucu playbook'tan gelen bir dosyaya dokunan — ya da dokunması gereken — her öğrenim projenin playbook geri akış kaydına (`Docs/PLAYBOOK_FEEDBACK.md`) da satır olarak girer (`00 §K.1`). Yönetici düzeninin aday listesi varsa kapı talimatı listenin aktarımını **zorunlu satırla** ister: talimat yazılmadan önce yönetici kural dosyalarında son kapıdan beri eklenen kalıcı maddeleri tarar, aday listesinde karşılığı olmayanı ekler; kapı her adayı kayda satır olarak aktarır ve "aktarıldı" diye işaretler.

---

## Adım 8 — Backlog hijyeni

21. `Docs/DEFERRED_BACKLOG.md` ve `Docs/DEFERRED_BACKLOG.d/` parçalarındaki açık kalemleri **kod düzeyinde** yeniden doğrula:
    - Araya giren işlerle çözülmüş olanlar → `✅ Çözüldü → <nerede>`; kayıt kabul edilmiş riskse ("KABUL EDİLMİŞ RİSK — `VAL-…`") satır bu gate'te yeniden doğrulanır ve `Durum` hücresi `PASS` olur (`12 §8.4`)
    - Stale olanlar (açıklama artık gerçeği yansıtmıyor) → düzelt/daralt
    - Hâlâ açık olanlar → öncelik ve "neyi bloklar" alanını güncelle; "sonraki PR" hedefinin üst sınırını geçen kalem somut bir task'a ya da sonraki kapıya yeniden hedeflenir (backlog kayıt kuralı 5)
    - Kapanışı para ya da güvenlik kodu değişikliği gerektiren kalem → kapı (denetçi) o kodu yazmaz; yapım + bağımsız doğrulamadan geçecek yeni bir task'a hedeflenir (yapan denetlemez). Belge, karar kaydı ve plan düzeltmeleri kapı PR'ında kalır
    - **Açık risk envanteri (`12 §6.2`, §8.4, §10):** açıklaması "KABUL EDİLMİŞ RİSK — `VAL-…`" diye başlayan her kalem listelenir; matriste `Durum` hücresi `KABUL EDİLMİŞ RİSK` olan her satırın kaydı `grep -rn 'VAL-…' Docs/DEFERRED_BACKLOG.md Docs/DEFERRED_BACKLOG.d/` ile bulunur (kaydı olmayan hücre `FAIL`'dir → verdict FAIL), kaydın kabul tarihi ve proje sahibinin o risk için onayı okunur; envanter proje sahibine gösterilir ve kabulü gate raporuna yazılır. Onay gate-check'in kararı değildir.
    - **`E2E_MAIN_CMD=PENDING` (her faz kapısında):** `grep -E '^[[:space:]]*E2E_MAIN_CMD=' .github/ci-commands.env` okunur; değer `PENDING` ise envantere "ana akış tarayıcı testi henüz yok — bloklayıcı E2E kapısı çalışmıyor" kalemi, katmanı kuracak task'la birlikte yazılır (`SETUP.md` §4, `CI_CD_SETUP.md` §2). **Son fazın kapısında** değer hâlâ `PENDING` ise verdict **FAIL**'dir; bu kalem kabul edilmiş riske çevrilemez.

**Temizlik:** kapı ajanının açtığı konteynerler (volume'üyle), derleme çıktısı ve worktree'ler her parçanın commit + push'unun hemen ardından, bağlam devri eşiğinden önce silinir.

---

## PASS ritüeli

22. Tek bir `chore:` PR'ında (birleştiren taraf olarak ortak kayıt satırlarını bu PR günceller):
    - Gate raporu → `Docs/CHECKPOINT_REPORTS/GATE_CHECK_FX.md`
    - `Docs/IMPLEMENTATION_STATUS.md` faz satırı `✓ PASS` ve "Son güncelleme" satırı (eski giriş `STATUS_CHANGELOG.md`'nin en üstüne taşınır)
    - **Parçaları topla:** `Docs/STATUS_CHANGELOG.d/*.md` girişleri tarih sırasıyla `STATUS_CHANGELOG.md`'ye aktarılır, parça dosyaları (README hariç) silinir — parçada hafıza bölümü varsa changelog'a girmez, hafıza arşivine taşınır; `Docs/DEFERRED_BACKLOG.d/*.md` kalemleri ID sırasıyla `DEFERRED_BACKLOG.md` tablosunun sonuna aktarılır, parça dosyaları (README hariç) silinir; backlog başlığındaki "Aktif kalem" sayacı ve status'taki backlog sayısı yeniden sayılır
    - Repo memory: "Güncel Durum" bloğu (task/doğrulama commit'leri dokunmaz; önceki fazın paragrafı hafıza arşivine taşınır) + faz özet satırı (tarih, PR no, squash hash, tag, ana metrikler) + "sıradaki" satırı + tarih başlığı
    - Backlog forward'ları ve hijyen düzeltmeleri
    - Gate'te okunan ya da yeniden doğrulanan `12` satırlarının `Durum` hücreleri (`12 §7.5`, `§11.1` madde 1 ve 4; `12`'nin sürümünü artırmaz)
    - `11 §7.1`'de fazın task'larına bağlı satırların "Implement edildi" ve "Kanıt" hücreleri; projenin matris kapsama betiği varsa faz, betiğin "kapıyı geçmiş fazlar" listesine eklenir (o fazlara bağlı satırda hücreler dolu, ötekilerde boş beklenir) ve betik çıkış 0 verir
    - Fazın task satırlarının `Commit` hücreleri squash SHA'ya çevrilir (task PR'ı dal ucunu yazar) ve task raporlarının "Post-merge run'lar" satırı ana dal koşu kimlikleriyle doldurulur
    - Öğrenim terfileri

23. PR merge + CI yeşil + **tüm workflow'lar** teyit edildikten sonra ana dal üzerinde tag:
    ```bash
    git tag phase/FX-pass && git push origin phase/FX-pass
    ```

## FAIL durumunda

- Bulguları S1/S2/S3 sınıflamasıyla listele, etkilenen task'ları belirt, düzeltme planı öner.
- Düzeltmeler **bu fazda** yapılır, sonraki faza ertelenmez.
- Düzeltmeler tamamlandıktan sonra gate check tekrar çalıştırılır.

---

## Çıktı formatı

```
## Gate Check Sonucu — FX [Faz Adı]
**Tarih:** YYYY-AA-GG   **Task aralığı:** TXX–TYY   **Toplam task:** N
**Base tag:** phase/F(X-1)-pass → main HEAD <hash>

### Verdict: ✓ PASS / ✗ FAIL

### Ön Kontrol
[task durumları, rapor tutarlılığı, working tree, ana dal CI, ortam sürümleri, ölçüt araçları]

### Uçtan Uca Demo
- Kayıt: `Docs/CHECKPOINT_REPORTS/DEMO_E2E_FX*.md` (tur sayısı, son tur: tam / hedefli)
- Bulgular: N bulundu · N düzeltildi (task'lar) · açık: yok

### Test Sonuçları
| Katman | Tür | Sonuç | Detay |
|---|---|---|---|

### Build
| Bileşen | Sonuç | Detay |
|---|---|---|

### Fresh Environment
| Servis | Durum |
|---|---|

### Migration
| Adım | Sonuç |
|---|---|
| Model doğrulama | |
| İlk apply | |
| İdempotency (2. apply) | |
| Seed | |

### Traceability
| Kategori | Eşlenen | Implement | Boşluk (S3) | Kanıt |
|---|---|---|---|---|

### Faz Satırları (`12 §6.2`)
| Satır (`VAL-…`) | Severity | Kanıt | Önceki `Durum` | Yeni `Durum` | Backlog kaydı (KABUL EDİLMİŞ RİSK ise) |
|---|---|---|---|---|---|

### Final Çıkış (`12 §6.3`) — yalnız son faz
| Kriter (`12 §6.3`) | Satır kimlikleri / sayım | Sonuç | Kanıt |
|---|---|---|---|

### Güvenlik Özeti
- Açık bulgu: N
- Yeni dış bağımlılıklar: [liste veya yok]
- Auth değişiklikleri: [özet]

### Bulgular (FAIL durumunda)
| # | Madde (`VAL-…`) | Severity | Hata sınıfı | Açıklama | Etkilenen task | Düzeltme önerisi |
|---|---|---|---|---|---|---|

### Bloke-etmeyen Bulgular
| # | Seviye | Açıklama | Durum |
|---|---|---|---|

### Öğrenim Terfileri
| # | Öğrenim | Sınıf | Hedef katman | Uygulanan değişiklik |
|---|---|---|---|---|

### Açık Risk Envanteri (`12 §6.2`, §8.4)
| Backlog ID | Madde (`VAL-…`) | Severity | Kabul tarihi | Matris `Durum` | Proje sahibi gördü ve kabul etti |
|---|---|---|---|---|---|

### Backlog Hijyeni
| ID | Önceki durum | Yeni durum | Gerekçe |
|---|---|---|---|

### Faz Tag
- Tag: `phase/FX-pass`   - Commit: <hash>
```
