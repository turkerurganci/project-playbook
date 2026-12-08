# <PROJE> — Validation Protocol

**Versiyon: v0.1** | **Bağımlılıklar:** `02`–`11` | **Son güncelleme:** YYYY-AA-GG

> **Aşama:** 10 — Doğrulama Protokolü · **Rol:** QA / Verification Lead
> **Bu bir test case deposu değildir.** Cevapladığı soru: **"Bu ürün bir sonraki aşamaya geçilebilecek olgunlukta mı?"**
> **Kapsam `10_MVP_SCOPE.md` ile birebir hizalıdır.**

> **Başlık notu — yazımda doldurulur:**
> - **Yazım konvansiyonları:** bölüm sırası, kimlik biçimi (§4), atıf biçimi (başka doküman numarasıyla: `02 §3.8`), kural kopyalanmaz — satır kuralın evine kimlikle işaret eder (kaynak kazanır; bu doküman tüketicidir).
> - **Açık kararlar:** bu şablonda bölüm yoktur; açık kalem karar kaydındadır, sonraki dokümana talimat o dokümanın park bloğundadır.
> - **Üst dokümanlara geri besleme:** yazımda `02`–`11`'e dönen her fark bir satırla izlenir (üst doküman ve bölüm · sürüm · karar).
> - **Okuma tablosu ve boyut hedefi:** matris büyüdükçe doküman 100 KB'ı aşar ve bütün okunamaz; `validate` skill'i task'ın satırlarını bu tablonun komutlarıyla çeker. En az şunlar yazılır: bölüm başlıkları (`grep -n '^## ' <dosya>`), task'ın satırları (`grep -nE '<kaynak kimliği>([^0-9]|$)' <dosya>`), seviye başına satırlar (`grep -n '^| VAL-C' <dosya>`). Boyut hedefi (dosya, matris satırı) ve aşımda ne yapılacağı (bölünmez; karar kaydında konu açılır) yazılır.

---

## 1. Amaç ve kapsam

### 1.1 Amaç
### 1.2 Kapsam dahili

| Alan | Kapsam |
|---|---|

### 1.3 Kapsam dışı

| Alan | Neden |
|---|---|

---

## 2. Doğrulama prensipleri

> Bu bölüm **dolu başlar** — evrensel prensiplerdir, projeye göre değişmez.

| # | Prensip | Anlamı |
|---|---|---|
| **P1** | Gereksinim bazlı doğrulama | Her madde bir iş kuralına/akış adımına/spesifikasyona dayanır. "Çalışıyor gibi görünüyor" kabul edilmez; beklenen sonuç **önceden** tanımlıdır. |
| **P2** | Kanıt zorunluluğu | Kanıtsız PASS geçersizdir. Her sonuç en az bir kanıt türüyle desteklenir (§7). |
| **P3** | Çok katmanlı kanıt | Kritik akışlarda tek bir arayüz gözlemi yetmez; durum, veri, log ve olay düzeyinde tutarlılık aranır. |
| **P4** | Failure ve geri alma dahil | Yalnız happy path doğrulanmaz. "Başarısız olduğunda güvenli duruma dönüyor mu?" da kanıtlanır. |
| **P5** | Yapan ≠ denetleyen | Kodu yazan ajan kendi çıktısını doğrulayamaz. Doğrulama **ayrı context**te yapılır. |
| **P6** | Tekrar edilebilirlik | Manuel doğrulama geçici olarak kabul edilir; otomatize edilebilenler zamanla otomatize edilir. |
| **P7** | Kapsam hizalaması | MVP'de olmayan özellik kriter olamaz; MVP'de olan çıkarılamaz. |
| **P8** | Tıkanma yasağı | FAIL'de net düzeltme akışı vardır (§8). Kritik olmayan açık bulgular **kayıtlı** risk olarak kabul edilebilir. |
| **P9** | Uygulamada deneme | Kabul kriteri kodda ve testte görülmekle yetinilmez; doğrulayıcı uygulamayı açıp kriteri dener. Kullanıcıya görünen davranış gerçek tarayıcıda gözlenir (§7.1 "Tarayıcı gözlemi"). |

---

## 3. Doğrulama seviyeleri

> **Not:** Doğrulama **seviyeleri** (bu bölüm) ile kalite **kapıları** (00 §D.6) farklı eksenlerdir. Seviyeler *neyin* doğrulandığını, kapılar *ne zaman* doğrulandığını söyler. Seviye, satırın kimliğinde okunur (`VAL-C012` — C seviyesi) ve "Seviye" sütunuyla çelişemez.

| Seviye | Soru | Ne zaman tetiklenir | Kaynak |
|---|---|---|---|
| **A — Gereksinim** | İş kuralları gerçekten karşılanıyor mu? | İlgili task bitince | `02`, `10` |
| **B — Fonksiyonel** | Akışlar uçtan uca çalışıyor mu? | Task + faz | `02`, `03`, `10` |
| **C — Durum makinesi** | İzinli geçişler çalışıyor, yasak geçişler engelleniyor mu? | Durum makinesine dokunan her task | `03`, `06` |
| **D — Veri** | Veri doğru saklanıyor, dönüşüyor, siliniyor mu? | Veri katmanı task'ları | `06`, `09` |
| **E — Entegrasyon** | Dış servislerle sözleşme doğru mu? | Entegrasyon task'ları | `08` |
| **F — Operasyonel** | Sistem gerçek koşullarda ayakta kalıyor mu? | Faz sonu + final | `05`, `08`, `09` |

Her satır **tek** seviyededir: aynı kuralın iki seviyede satırı olmaz. Bir kural hem iş kuralı hem veri davranışı taşıyorsa kuralın kendisi A'da, saklanışı D'dedir ve iki ayrı kuraldır.

> **Ne yazılır (seviye ve kapı):** hangi kapının (task doğrulaması · PR/CI · faz gate'i · final çıkış) hangi satırları okuduğu. CI yeşili satırın yerine geçmez; CI satırın kanıtı olan testleri koşar.

---

## 4. Doğrulama matrisi

> **Ne yazılır:** Her doğrulama maddesi bir satır. Matrisin tablo başlığı her bölümde aynıdır.

| Sütun | Açıklama |
|---|---|
| **ID** | Tek biçim: `VAL-<seviye><NNN>` (ör. `VAL-A001`). Harf seviyeyi, üç haneli sayı o seviyenin sırasını verir; numaralar seviye başına 001'den verilir, bir kimlik hiçbir zaman yeniden kullanılmaz, silinen satırın numarası boş kalır; tekillik betikle sınanır |
| **Seviye** | A–F (§3); kimlikteki harfle aynıdır |
| **Kural / Gereksinim** | Doğrulanacak iş kuralı veya davranış; kaynağın cümlesini anlamını değiştirmeden taşır, ayrıntıyı kopyalamaz |
| **Kaynak** | Kuralın tanımlandığı doküman ve bölüm (ya da kaynak birim kimliği); task'ın satırları bu sütundan aranır |
| **Ön koşul** | Doğrulama öncesi sağlanması gereken durum; boş bırakılmaz |
| **Beklenen sonuç** | PASS için sağlanması gereken koşul |
| **Kanıt türü** | Kabul edilen kanıt(lar) — §7.1; KRİTİK satırda en az iki tür |
| **Kanıt ortamı** | `mock` / `sandbox` / `gerçek` / `yok` — kanıtın dış servisin hangi hâlinde üretildiği (§7.4) |
| **Severity** | KRİTİK / ORTA / DÜŞÜK — §8 |
| **Durum** | `BEKLEMEDE` / `PASS` / `FAIL` / `KABUL EDİLMİŞ RİSK` — işletim alanı (§7.5) |

| ID | Seviye | Kural | Kaynak | Ön koşul | Beklenen sonuç | Kanıt türü | Kanıt ortamı | Severity | Durum |
|---|---|---|---|---|---|---|---|---|---|
| VAL-A001 | A | | 02 §… | | | | mock/sandbox/gerçek/yok | KRİTİK/ORTA/DÜŞÜK | BEKLEMEDE |

> **Denetim:** kimlik tekilliği, seviye–kimlik uyumu, değer kümeleri, KRİTİK satırın iki kanıt türü, kaynak kümesinin kapsanması ve sayım tabloları bir matris denetim betiğiyle sınanır; elle sayılan özet sapar. Betik bilerek bozulmuş bir örnekle kırmızı gösterilir.

### 4.1 Durum tanımları

| Durum | Anlamı |
|---|---|
| `BEKLEMEDE` | Ön koşulu sağlanmadığı için **henüz doğrulanamadı**. PASS da FAIL da değildir. |
| `PASS` | Kanıtla doğrulandı |
| `FAIL` | Beklenen sonuç sağlanmadı — §8 akışı başlar |
| `KABUL EDİLMİŞ RİSK` | FAIL ama proje sahibi onayıyla kayda alındı (§8.4). KRİTİK olamaz. |

**Neden ayrı bir alan:** `§6.3` final çıkışı *"hiçbir KRİTİK madde FAIL veya BEKLEMEDE olamaz"* der. Durum bir alanda tutulmuyorsa bu soru **mekanik olarak cevaplanamaz** — "hangi maddeler hâlâ beklemede?" sorusu 200 madde arasında elle aranır ve pratikte hiç sorulmaz.

**Neden kanıt ortamı ayrı bir alan:** `§6.3` ve `§11` mock ile alınmış PASS'lere iki farklı sonuç bağlar (final gate'in çekirdek entegrasyon koşulunu karşılamaz · hücresi üst ortamı yazan satırda üst ortama geçince geçersizleşir). Hangi maddenin mock ile PASS aldığı kaydedilmiyorsa **her iki kural da sessizce devre dışı kalır** — bu, playbook'un önlemek için var olduğu defekt sınıfının ta kendisidir.

---

## 5. Giriş kriterleri

> **Ne yazılır:** Bir doğrulamanın başlayabilmesi için sağlanması gerekenler (seviye bazlı).

**Değişmez kapılar (00 §F.1; HARD STOP):** working tree temiz ve hook'lar kurulu (`git config core.hooksPath`) · ana dalın son 3 **tamamlanmış** CI run'ı yeşil. Repo hafızası task doğrulamasında kapı değildir: task ve doğrulama commit'leri hafızanın "Güncel Durum" bloğuna dokunmaz, bloğu faz kapısı günceller (`skills/validate` Faz 0).

**Değişmez giriş kuralları:**

| # | Kural |
|---|---|
| 1 | **Ön koşulu sağlanmayan madde `BEKLEMEDE` kalır — PASS veya FAIL verilemez.** Doğrulanamayan bir maddeyi FAIL saymak yanlış sinyal, PASS saymak kanıtsız onaydır. Kabul kriteri düzeyindeki karşılığı `? Doğrulanamadı`'dır (00 §D.7). |
| 2 | **Kanıt ortamı kayıt altındadır.** Beklenen sonucu bir dış servisin davranışına dayanan satır, hangi servisin `mock`, `sandbox` ya da `gerçek` olduğu "Kanıt ortamı" sütununa yazılmadan **başlatılamaz** (§7.4). |
| 3 | Task bazlı doğrulama, task'ın kabul kriterleri ve doğrulama kontrol listesi `11`'de tanımlı olmadan başlatılamaz. |
| 4 | Task doğrulamasında task dalının CI'ında en az bir run `success`'tir ve PR'ın baş commit'i dalın ucudur; dal yoksa ya da PR açılmamışsa BLOCKED (`skills/validate` 8a). |

---

## 6. Çıkış kriterleri

Üç çıkış birbirini içerir: faz çıkışı task çıkışını, final çıkış faz çıkışını varsayar.

### 6.1 Task bazlı çıkış

| Kriter | Açıklama |
|---|---|
| İlgili maddeler PASS | Task'ın kabul kriterlerine ve kontrol listesine bağlı bütün satırlar `PASS` ya da `KABUL EDİLMİŞ RİSK` — yalnız KRİTİK olmayan, proje sahibinin o risk için onayıyla ve açıklaması madde kimliğini anan backlog kaydıyla kayda alınmış satır (§8.4); onaydan önce satır `FAIL`'dir. Kabul kriterinin sonucu satıra şöyle yansır: `✓` → `PASS`; `✗` → `FAIL`; `?` → `BEKLEMEDE`; `~ Kısmi` → satır kısmi PASS olamaz: beklenen sonucun tamamı karşılanmadıysa `FAIL`, kriter birden çok satıra bölünmüşse karşılananlar `PASS`, karşılanmayanlar `FAIL` |
| Verdict PASS | `skills/validate` verdict'i: tüm kriterler `✓` (kabul edilmiş risk istisnası hariç) — `~ Kısmi` PASS sayılmaz —, güvenlik temiz, testler geçiyor, CI yeşil; FAIL ve BLOCKED'da merge yok |
| KRİTİK açık bulgu yok | Hiçbir KRİTİK satır FAIL ya da BEKLEMEDE değil |
| ORTA ve DÜŞÜK bulgular kayıt altında | Task doğrulamasında FAIL alan satır severity'sine bakılmadan verdict'i FAIL yapar ve aynı PR'da düzelir; proje sahibinin onayıyla `KABUL EDİLMİŞ RİSK` olmadıkça backlog'a yazılarak geçilmez. `DEFERRED_BACKLOG.md`'ye yalnız satıra bağlı olmayan bloke-etmeyen gözlem (K-notu) ve kabul edilmiş risk yazılır; kaydı olmayan bulgu yoktur |
| Kanıt üretilmiş | §7'ye uygun; her kanıt satır kimliğiyle eşleşmiş |
| Rapor ve status merge'den önce | Önce rapor, sonra status (00 §D.9); satırların `Durum` hücresi aynı commit'te güncellenir (§7.5) |

### 6.2 Faz bazlı çıkış

| Kriter | Açıklama |
|---|---|
| Faz içi tüm task'lar §6.1'i karşılamış | Raporlar finalize, status tutarlı |
| Uçtan uca demo yapılmış | Boş kurulumdan, gerçek tarayıcıda, gerçek kullanıcı gibi; adım kaydı `CHECKPOINT_REPORTS`'ta ve bulguları kapanmış (`skills/gate-check` Adım 0). Kayıt olmadan kapı kapanmaz |
| Entegrasyon kontrolü yapılmış | Gate'in her fazda koşan adımları ve faz-spesifik kontrolleri (`11 §6.2`) |
| Regresyon kontrolü yapılmış | Mevcut fazın ve önceki bütün fazların testleri yeniden koşulur; kayıtlı `Durum` yeterli değildir — kanıtı Test raporu olan satırlar bu koşunun sonucuyla, öteki satırlardan yeni kodun etkileyebilecekleri kanıt yeniden üretilerek doğrulanır (§11 "Faz geçişi"; şüphede yeniden doğrulanır, §8.3) |
| Faz ölçütünün aracı var | Ölçüt bir araç gerektiriyorsa (tarayıcı gözlemi, erişilebilirlik taraması) aracı kuran task faz planındadır ve tamamlanmıştır; kapıda araç kurulmaz |
| Açık risk envanteri güncel | Kabul edilmiş riskler proje sahibince görülmüş ve kabul edilmiş (§8.4) |
| Öğrenim terfisi yapılmış | 00 §K |

> **Ne yazılır (gate'te okunan satırlar):** faz başına hangi satırların gate'te okunduğu — `| Faz | Gate'te okunan satırlar |`. Hiçbir task doğrulamasına düşmeyen ölçüt satırlarının durum sahibi gate-check'tir. Okunan satır `PASS` ya da kaydı bulunan `KABUL EDİLMİŞ RİSK` değilse gate FAIL'dir ve satırların `Durum` hücresi gate raporuyla aynı commit'te güncellenir (§7.5).

### 6.3 Final çıkış (MVP release gate)

| Kriter | Açıklama |
|---|---|
| Tüm KRİTİK maddeler PASS | Hiçbiri FAIL veya BEKLEMEDE olamaz |
| ORTA maddeler PASS veya kabul edilmiş risk | |
| DÜŞÜK maddeler bloklamaz | Ama kayıtlıdır: `BEKLEMEDE` kalan DÜŞÜK satır final çıkış raporunda kimliğiyle listelenir. İstisna bir task ya da faz kapısının okuduğu satırı kapsamaz — o satır o kapıda `PASS` ya da `KABUL EDİLMİŞ RİSK` olmadan geçmez |
| Operasyonel doğrulama tamamlanmış | Seviye F |
| Happy path uçtan uca geçmiş | |
| Çekirdek entegrasyonlar **mock olmayan** ortamda doğrulanmış | Kanıt ortamı hücresi `sandbox`/`gerçek` olan satırlar `mock` ile PASS sayılmaz — BEKLEMEDE kalır. Hücresi `mock` olan satırların PASS'i ürünün sahte servise tepkisinin kanıtıdır, bu koşulu karşılamaz |
| Kanıt arşivi erişilebilir | Task raporları, gate raporları, demo kayıtları ve canlı kanıt satırları; bu tablonun kriterleri final çıkış raporunda — son fazın gate raporu — satır kimlikleriyle işaretlenir |
| Proje sahibi onayı | |

---

## 7. Kanıt standardı

### 7.1 Kabul edilen kanıt türleri

| Tür | Örnek |
|---|---|
| API/arayüz yanıtı | İstek + tam yanıt (durum kodu + başlıklar + gövde) |
| Tarayıcı gözlemi | Sayfanın tarayıcıdaki hâli: ekran görüntüsü, gözlenen genişlik ve tarayıcı; görünüş ve metin dahil (§2 P9) |
| Veri kaydı | İlgili tablo satırının snapshot'ı; kişisel veri maskeli |
| Yapılandırılmış log | Korelasyon kimliğiyle filtrelenmiş çıktı |
| Olay kaydı | Yayınlanmış/işlenmiş olay satırı |
| Test raporu | Otomatik test çıktısı (**tekrar edilebilirlik açısından tercih edilir**); commit ve CI run numarasıyla |
| Dış sistem kaydı | Üçüncü parti tarafındaki işlem kaydı |
| İzleme/uyarı | Tetiklenen uyarı veya pano görüntüsü |
| Runbook kaydı | Dağıtım runbook'unda işaretlenmiş prova satırı |

### 7.2 Severity'ye göre minimum kanıt

| Severity | Minimum |
|---|---|
| KRİTİK | **En az 2 farklı türde** kanıt (çok katmanlı — P3); biri sonucun kendisini, öteki yan etkisini (kayıt, iz, dış sistem) gösterir |
| ORTA | 1 kanıt türü |
| DÜŞÜK | 1 kanıt türü |

### 7.3 Kanıt kuralları

- Kanıt **doğrulama anında** üretilmiş olmalıdır — eski veya başka ortamdan alınan kanıt geçersizdir; yanında çalıştırılan komut ve bakılan commit yazılır.
- Kanıtlar madde ID'siyle eşleştirilerek saklanır (§7.5).
- Tek bir arayüz gözlemi KRİTİK akışlarda tek başına yeterli değildir.
- *"Lokal makinemde geçiyor"* CI kanıtını ikame etmez. Ana akışın uçtan uca tarayıcı testi CI'da bloklayıcıdır (`09` §19.2 madde 6, `CI_CD_SETUP.md` §1, "E2E ana akış bloklayıcıdır" paragrafı); geniş E2E advisory kalabilir. Bloklamayan bir CI işi kanıtsa son push'tan sonra bitmiş olmalıdır; bitmemiş koşu kanıt değildir.
- Bir ajanın sözü ya da görev metnindeki sayı kanıt değildir; sayı yeniden ölçülür.
- Kanıt **sır taşımaz:** anahtar, parola ve kart verisi yazılmaz; kişisel veri maskelenir.

### 7.4 Kanıt ortamı

| Değer | Anlamı |
|---|---|
| `mock` | Dış servis sahtedir (CI ve geliştirme makinesi) |
| `sandbox` | Servisin kendi test imkânı |
| `gerçek` | Referans kurulum, gerçek yapılandırma, gerçek servis |
| `yok` | Beklenen sonuç hiçbir dış servisin davranışına dayanmıyor |

`mock` satırın PASS'i ürünün sahte servise tepkisinin kanıtıdır ve final çıkışta çekirdek entegrasyon kanıtı sayılmaz. Kanıt ortamı hücresi üst ortamı yazan satırda üst ortama geçilince alt ortamda alınmış PASS geçersizleşir (§11.1 madde 4).

### 7.5 Kanıtın ve durumun saklanışı

- **Task satırları:** kanıt task doğrulama raporundadır (`Docs/TASK_REPORTS/TXX_REPORT.md`); her kanıt satır kimliğiyle anılır.
- **Faz satırları:** gate raporundadır (`Docs/CHECKPOINT_REPORTS/GATE_CHECK_FX.md`); gate'te okunan satırların `Durum` hücresini gate-check raporla aynı PR'da günceller.
- **Durum:** `Durum` sütunu **işletim alanıdır**, kural değildir. Yazımda her satır `BEKLEMEDE` doğar; durumu doğrulayıcı kendi kayıt commit'inde (`skills/validate` adım 16), task dışında yeniden doğrulanan satırların durumunu gate-check gate raporuyla aynı PR'da günceller. `Durum` hücresinin değişmesi bu dokümanın sürümünü artırmaz; `Kural`, `Beklenen sonuç`, `Severity`, `Kanıt ortamı` hücrelerinin değişmesi artırır ve bir karar ister.

---

## 8. Severity ve hata yönetimi

### 8.1 Sınıflandırma

Severity hatanın **etkisinin ağırlığını**, `00 §D.10`'un S1 / S2 / S3 hata sınıfı hatanın **türünü** söyler. İki ayrı eksendir; biri ötekini belirlemez.

| Severity | Tanım |
|---|---|
| **KRİTİK** | Veri/varlık kaybı, yanlış sahiplik, yasak durum geçişi, mükerrer tamamlanma, güvenlik ihlali. Release'i mutlak bloklar. |
| **ORTA** | Yanlış retry davranışı, eksik log, kurtarma zayıflığı, kayıp yaratmayan iş kuralı defekti. Kayıtlı risk olarak kabul edilebilir. |
| **DÜŞÜK** | Arayüz kusuru, metin hatası, operasyonu bloklamayan görünürlük sorunu. |

| Hata sınıfı (`00 §D.10`) | Anlamı | Doğrulamada nerede doğar |
|---|---|---|
| **S1 — Sapma** | Task tamamlandı ama dokümanla uyumsuz | Task doğrulamasında FAIL alan satır |
| **S2 — Kırılma** | Bir task başka bir task'ın çıktısını bozuyor | Gate regresyonunda ya da yeniden doğrulamada PASS'ten FAIL'e düşen satır (§11.1 madde 2); task doğrulamasında mevcut task'ın kırdığı ana dal CI'ı |
| **S3 — Eksik** | Eşlenmiş öğe implement edilmemiş | Gate'in boşluk taramasında |

Defect kaydı **ikisini birlikte** taşır. S2 sınıfı otomatik KRİTİK değildir.

### 8.2 FAIL akışı

```
FAIL tespit edilir
  → Defect kaydı (doğrulama raporunun bulgu tablosu)
  → Düzeltme (etki alanı belirlenir; numara 11 §4'e göre)
  → Yeniden doğrulama (task'ın tamamı + regresyon — §8.3, §11)
  → PASS → kapatılır, kanıt eklenir | Tekrar FAIL → döngüye döner (§8.5)
```

**Defect kaydının yeri** ayrı bir dosya değildir: task doğrulama raporunun (gate bulgularında gate raporunun) **bulgu tablosudur**. Tablo şu alanları taşır: `#` · Madde (`VAL-…`) · Severity · Hata sınıfı (S1/S2/S3) · Beklenen ↔ gerçekleşen · Etkilenen komşu maddeler (yeniden doğrulamanın kapsamı buradan okunur) · Karar (bu PR'da düzeltildi / `TXXa` açıldı / kabul edilmiş risk). Satıra bağlı bulgu onaysız backlog'a yazılarak kapanmaz.

### 8.3 Regresyon kuralları

- **FAIL alan task'ın yeniden doğrulaması task'ın bütün satırlarını kapsar** — hedefli kapsam yoktur. Aşağıdaki kurallar **öteki task'ların** satırları içindir.
- KRİTİK durum-akışı veya veri-akışı düzeltmelerinde **aynı akışa ait tüm maddeler** yeniden doğrulanır. Dar kapsam kabul edilmez.
- ORTA/DÜŞÜK düzeltmelerde yalnız doğrudan etkilenen maddeler (defect kaydının "etkilenen komşu maddeler" alanı).
- **Şüphe durumunda yeniden doğrulanır.** Şüpheli maddeyi atlamak kabul edilmez.

### 8.4 Kabul edilmiş risk

Koşullar: severity **KRİTİK olamaz** · proje sahibinin **o risk için** açık onayı zorunlu (toplu onay ve öneriyle kayıt modları bunun yerine geçmez) · risk kaydı oluşturulur · `DEFERRED_BACKLOG.md`'ye yazılır · final çıkışta yeniden değerlendirilir.

**Geçiş sırası:** FAIL alan satır proje sahibine doğrulama raporunun bulgularıyla (ya da §8.5 eskalasyonunda) sunulur; onay doğrulayıcıdan alınmaz (§10). Proje sahibi onay verirse backlog kaydını onayı alan taraf açar. Ardından task tam kapsamla yeniden doğrulanır; doğrulayıcı kaydı madde kimliğiyle okur, `Durum` hücresine `KABUL EDİLMİŞ RİSK` yazar. Düzeltme içermeyen bu **kabul turu** §8.5'in iterasyonu sayılmaz (tur numarası artmaz) ve eskalasyondan sonra da açılır.

**Kayıt biçimi:** backlog satırının açıklaması "KABUL EDİLMİŞ RİSK — `VAL-…`" diye başlar ve madde kimliğini, açıklamayı, olası etkiyi, mitigasyonu, kabul tarihini ve onayın kaynağını (karar kaydındaki satır) yazar. Matrisin `Durum` hücresi yalnız `KABUL EDİLMİŞ RİSK` değerini taşır; bağ, backlog açıklamasının başındaki madde kimliğidir (`grep -rn 'VAL-C012' Docs/DEFERRED_BACKLOG.md Docs/DEFERRED_BACKLOG.d/`). Açık kaydı olmayan `KABUL EDİLMİŞ RİSK` hücresi `FAIL` sayılır. **Çıkış:** satır beklenen sonucu karşılarsa hücre `PASS` olur ve kayıt `✅ Çözüldü` işaretlenir; sapma kayıttakini aşarsa ya da onay geri çekilirse satır `FAIL` olur ve §8.2 akışı başlar.

### 8.5 Tıkanma yasağı

- Bir FAIL düzeltilirken bağımsız task'ların doğrulaması devam eder.
- Düzeltme **2 iterasyonda** çözülemezse proje sahibine eskale edilir: kapsam daraltma, alternatif yaklaşım veya kabul edilmiş risk. İterasyon, bir düzeltme ve onu izleyen tam yeniden doğrulamadır; iterasyonlar doğrulama raporlarının başlığındaki tur numarasından sayılır.
- **BLOCKED, FAIL değildir:** doğrulama yapılamıyorsa (kod eksik, dal yok, önceki task'ın borcu) BLOCKED verilir ve alt türü yazılır (`SPEC_GAP`, `DEPENDENCY_MISMATCH`, `PLAN_CORRECTION_REQUIRED`, `EXTERNAL_BLOCKER`, `OWNER_INPUT`; 00 §D.8). `OWNER_INPUT` tracker'da `⛔` değil, "bekliyor (sahip girdisi)" diye işaretlenir (00 §D.8).

---

## 9. Ajan çalışma modeli

| Rol | Sorumluluk | Context |
|---|---|---|
| **Yapım işçisi** (coding agent) | Task'ı implement eder, testleri yazar, öz denetim yapar, PR açar, rapor taslağını yazar | Kendi context'i |
| **Doğrulayıcı** (reviewer agent) | Satırları çalıştırır, kanıt üretir, PASS / FAIL / BLOCKED verir; kriteri uygulamada dener | **Ayrı, izole context** — coding context'ini ve yapım raporunu görmez |
| **Gate-check** | Faz sonu regresyonu, faz satırları ve kapı ölçütleri | Ayrı chat |
| **Yönetici** (yardımcı düzeni açıkken) | Talimatı yazar, doğrulayıcıyı açar, sonucu rapor dosyasından okur; PASS ve dal CI yeşilse merge eder | Kodlamaz, doğrulamaz, PASS / FAIL vermez |

Aynı ajan aynı task için iki rolü üstlenemez. Merge'ün tek kapısı doğrulayıcının PASS'idir.

**Doğrulayıcıya verilecekler** (başka bir şey verilmez): task tanımı, kabul kriterleri, doğrulama kontrol listesi, referans dokümanların bölümleri (satır aralığıyla), task'ın `12` satırları, dal ya da PR, CI sonucu ve rapor yolu. Yapım raporu, işçinin dönüş metni ve yöneticinin yorumu verilmez; yapım raporu doğrulayıcı kendi verdict'ini oluşturduktan sonra açılır. Doğrulayıcı kaynak kararı yeniden açmaz: kaynak zaten hükmetmişse bulgu, kodun kaynakla uyumudur.

**Katman seti:** 00 §C.6 katman tablosu + task tanımı + değişen kod. 100 KB'ı aşan doküman bütün verilmez; satırlar başlık notunun okuma tablosuyla çekilir.
**Kaynak-güdümlü ek:** Bir maddenin kaynak sütununda referans verilen doküman katman setinde yoksa **yine de eklenir** (anılan bölüm).

---

## 10. Roller ve onay

| Karar | Onay veren |
|---|---|
| Madde PASS / FAIL / BLOCKED | Doğrulayıcı (kanıtla) |
| Task PR'ının merge'ü | Doğrulayıcının PASS'i ve dal CI yeşili şartıyla: validator chat; yardımcı düzeninde yönetici |
| Kabul edilmiş risk | **Proje sahibi** |
| Faz bazlı çıkış | Gate-check verdict'i; açık risk envanterinin kabulü proje sahibinin |
| Final çıkış | **Proje sahibi** |
| Eskalasyon | **Proje sahibi** |
| Regresyon kapsamını genişletme | Doğrulayıcı (şüphede genişletir); yönetici ya da ana oturum da isteyebilir |

**Sorumluluk sınırları:** Doğrulayıcı PASS/FAIL verir ama kabul edilmiş risk kararı **alamaz**. Yapım işçisi kendi kodunu doğrulayamaz. Yönetici PASS ya da FAIL veremez. Hiçbir rol tek başına final çıkış kararı veremez. Toplu onay ve öneriyle kayıt doküman kararlarının cevaplanışını kolaylaştırır; kabul edilmiş risk, final çıkış ve eskalasyon kararlarını kapsamaz — onlar proje sahibinin o karar için açık onayıdır.

---

## 11. Yeniden doğrulama

| Tetikleyici | Kapsam |
|---|---|
| Defect düzeltmesi | FAIL alan task'ın **bütün** satırları + etkilenen komşu maddeler (§8.3) |
| Kanıt ortamı yükselmesi (`mock` → `sandbox` → `gerçek`) | Kanıt ortamı hücresi yükselinen ortamı yazan **tüm** satırlar; bu satırların düşük ortamla alınmış PASS'leri **geçersiz sayılır**. Hücresi `mock` olan satırlar `mock`ta kalır |
| Faz geçişi | Yeni kodun etkileyebileceği önceki faz maddeleri (gate regresyonu) |
| Konfigürasyon değişikliği | Değişen parametreye, sırra ya da dış hesaba bağımlı maddeler |
| Altyapı değişikliği | Şema değişimi, ortam değişimi, bağımlılık ya da imaj güncellemesi → etkilenen seviyedeki tüm maddeler |

### 11.1 Yeniden doğrulama sonuçları

| # | Kural |
|---|---|
| 1 | Re-validation sonucu orijinal maddenin **Durum** alanını günceller (§7.5); `KABUL EDİLMİŞ RİSK` satırında yalnız kayıtta kabul edilen sapmanın yeniden görülmesi hücreyi değiştirmez. |
| 2 | **Daha önce PASS almış bir satır re-validation'da FAIL çıkarsa bu bir regresyondur** — §8 akışı **S2 Kırılma** olarak başlar. Hiç PASS almamış satırın düzeltme sonrası tekrar FAIL'i S1 olarak kalır. S2 sınıfı satırın severity'sini belirlemez. |
| 3 | **En güncel kanıt geçerlidir.** Yeni kanıt eskisinin yerine geçer; eski kanıt arşivde kalır ama geçerliliğini yitirir. Aynı madde için iki çelişen kanıt yan yana bırakılmaz. |
| 4 | Kanıt ortamı hücresi üst ortamı yazan satırın düşük ortamda alınmış PASS'i üst ortama geçildiğinde **geçersiz sayılır** ve madde `BEKLEMEDE`'ye döner (§6.3). `mock` ve `yok` satırları bundan etkilenmez. |

---

## 12. Proje-spesifik ekler

> **Ne yazılır:** Bu projenin domain'ine özel doğrulama tabloları — durum geçiş matrisi, kritik hesaplama doğrulamaları, sahiplik/yetki kontrolleri, idempotency kontrolleri, denetim izi kontrolleri, final çıkışın kabul kanıtı zinciri.
> Bu bölüm **projeye göre tamamen değişir**; yukarıdaki §1–§11 değişmez. Satırlar §4'ün sütunlarına ve kimlik biçimine uyar; §4'te satırı bulunan kural burada yeniden satır olmaz.

---

*<PROJE> — Validation Protocol v0.1*
