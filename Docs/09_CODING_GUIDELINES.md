# <PROJE> — Coding Guidelines

**Versiyon: v0.1** | **Bağımlılıklar:** `02`, `04`, `05`, `06`, `07`, `08`, `10_MVP_SCOPE.md` | **Son güncelleme:** YYYY-AA-GG

> **Aşama:** 8 — Kodlama Kılavuzu · **Rol:** Tech Lead
> **Amaç:** Ajanın tutarlı kod üretmesi. Bu doküman **her kodlama görevinde** ajana verilir.
> **Uyarı:** Bu doküman diğerlerinden zordur — hem çok sayıda dokümanla tutarlılık hem implementasyon düzeyi detay ister; kalite döngüsü genelde daha uzun sürer. Burada eklenen her yeni alan/parametre `06`'da tanımlı mı diye **kontrol edilmelidir**.

> **Başlık notu — yazımda doldurulur:**
> - **Yazım konvansiyonları:** bütün yazım oturumlarını bağlayan maddeler (dil: belge Türkçe, kod ve sembol adları İngilizce; her kuralın tek bir evi vardır, başka bölüm ona işaret eder; her kural somut örnekle ve kendi testiyle yazılır).
> - **Açık kararlar:** bu şablonda bölüm yoktur; açık kalem karar kaydındadır, sonraki dokümana talimat o dokümanın park bloğundadır.
> - **Okuma tablosu ve boyut hedefi:** bu doküman her kodlama görevinde verilir ve büyüyünce bütün okunamaz (100 KB üstü). Başlık notu **çekirdek bölümleri** (her görevde okunur; toplamı 100 KB'ın altında — tipik olarak §1, §2, §5, §6, §23, §24, §25) ve alan başına ek bölümleri tablo olarak yazar: `| Görevin dokunduğu alan | Okunacak bölümler |`. Bölümler `grep -n '^## '` ile bulunur ve satır aralığıyla okunur; her bölüm tek okumada okunabilir kalır. Implementation Planı her task'ın `Dokümanlar` alanında ek bölümleri yazar (`11` §5 "Task yapısı").

---

## 1. Temel ilkeler

- Somut örnekle tanımla. "Hata yönetimi yapılmalı" değil, "hata yönetimi şöyle yapılır: (somut örnek)".
- Tek kaynak, tek doğru. Bir kural iki yerde farklı anlatılmaz.

## 2. Source of truth hiyerarşisi

> **Ne yazılır:** Çelişki durumunda hangi doküman kazanır. Örn. iş kuralı → `02`; şema → `06`; sözleşme → `07`. Bu dokümanın bir kuralı kaynakla çelişirse kaynak kazanır; fark kaynakta ya da burada düzeltilir ve aşağıdaki tabloya satır olur.

#### Üst dokümanlara geri besleme

> Bu dokümanın workshop'unda ve yazımında `02`–`08` ve `10`'a dönen her fark bir satırla izlenir. Kuralı değiştiren düzeltmenin anahtar terimleri bütün `Docs/`'ta aranır ve sonuç satırın altına yazılır.

| Üst doküman ve bölüm | Sürüm | Karar |
|---|---|---|

## 3. Genel kod yazım kuralları

### Kütüphaneler

> **Ne yazılır:** Kütüphane seçimlerinin **tek yeri** — Teknik Mimari'nin (`05`) seçimi bu dokümana bıraktığı kütüphaneler dahil. Her satır: kütüphane · amaç · tam sürüm · lisans (ücretsiz ve ticari kullanıma açık mı) · bakım durumu · kanıt. "Kütüphanesiz kararlar" (bilinçli olarak eklenmeyenler) de burada yazılır. Yeni kütüphane bu tabloya satırla ve kanıtla girer.

| Kütüphane | Amaç | Sürüm | Lisans | Bakım | Kanıt |
|---|---|---|---|---|---|

## 4. Proje yapısı ve klasör organizasyonu

## 5. Adlandırma konvansiyonları

## 6. Mimari sınırlar

> **Ne yazılır:** Katman sınırları, modüller arası iletişim kuralı, iş kuralının hangi katmanda yaşayacağı.

## 7. Zaman ve biçim standartları

> **Ne yazılır:** Zaman damgası kaynağı (yerel saat kullanımı yasağı), tarih/sayı biçimleri, zaman dilimi politikası.

## 8. Hata yönetimi

## 9. Domain kuralları

> **Ne yazılır:** Durum makinesi kullanımı, geçiş koruma, yan etki yerleşimi, olay yayını, denetim kaydı.

## 10. Veri erişimi

> **Ne yazılır:** Sorgu kuralları, sayfalama zorunluluğu, izleme kapalı sorgular, işlem sınırları.

## 11. Entegrasyon kuralları

## 12. Sözleşme ve olay sürümleme

## 13. Arka plan iş kuralları

## 14. Hassas hesaplama kuralları

> **Ne yazılır:** Para/oran/ölçü hesaplamalarında tip seçimi, yuvarlama politikası (**ara adımda yuvarlama yok**), test zorunluluğu.

## 15. Güvenlik kuralları

## 16. İstemci tarafı kurallar

## 17. Yardımcı servis / sidecar standartları (varsa)

## 18. Loglama ve gözlemlenebilirlik

## 19. Test kuralları

> **Ne yazılır:** Test katmanları, hangi davranış hangi katmanda test edilir, test verisi stratejisi, izolasyon.
> **Ek kural:** `skip` / `only` / boş assertion içeren test **yazılmaz**; geçen ama hiçbir şey doğrulamayan test, boşluğun gizlenmiş hâlidir (gate check bunu tarar).
> Aşağıdaki üç alt bölüm **dolu başlar** — yığından bağımsız kurallardır; proje yalnız araç adlarını ve komutlarını ekler. Yığına özgü örnekler "örnek" diye işaretlidir.

### 19.1 Test yazım kuralları

1. **Boş port.** Gerçek sunucu açan test sabit porta değil, boş porta (0 — işletim sistemi seçer) bağlanır; sabit portta paralel test sınıfları "adres kullanımda" hatasıyla rastgele düşer.
2. **Paylaşılan veritabanı.** Testler aynı veritabanını paylaşıyorsa ortak satırları silen (ör. tabloyu boşaltan) test bitişte o satırları yeniden tohumlar; aksi hâlde aynı koleksiyondaki ilgisiz testler sıraya bağlı düşer.
3. **İkinci çağrı.** Bir yazma yolunun ikinci ve ardışık çağrısı tekil dizinlere (unique index) karşı sınanır; yalnız ilk kayıt sınanırsa beklenen akış ikinci denemede veritabanı istisnasıyla düşebilir.
4. **Geçici dizin.** Test uygulaması her dosya yolunu (görsel, dışa aktarma, günlük) kendi geçici dizinine yönlendirir; üretim varsayılanına yazan test geliştirici makinesinde geçer, yetkisi sınırlı CI kullanıcısında düşer.
5. **Önce kırmızı.** Davranış düzeltmesinin testi önce düzeltmesiz davranışta kırmızı gösterilir. Kanıt kaynak ağacının tamamını eski sürüme alarak değil, düzeltmenin gövdesini geçici olarak eski davranışa çevirerek alınır; eski ağaçta yeni testler derlenmez ve derleme kırmızısı davranış kanıtı değildir.
6. **Mimari testler ve kaynak taramaları** kasıtlı ihlalli bir örnekle kırmızı gösterilir; hiçbir şeyi yakalamayan tarama boşluğun gizlenmiş hâlidir. Ekran ekran değil **ortak parçadan** ölçülebilen kurallar (bildirim, hata metni, stil sınıfı — §19.2) mimari testle denetlenir ve ilk arayüz task'ıyla gelir.
7. **Belge–kod eşitlik denetimi** ayırt edici kanıtla yazılır: paylaşılan bileşenden gelen ortak ifade hedef değişince testi kırmaz; birden çok kod yerini kapsayan satır her yer için ayrı kanıtlanır; satırın kural hücresi bütünüyle okunur, tanınmayan metin testi kırar.

### 19.2 Tarayıcı testi kuralları

1. **Boş formdan.** Kullanıcı akışlarının (`03`) her akışının en az bir tarayıcı testi boş formdan, hazır kayıt kestirmesi olmadan ve kullanıcının ilk deneyeceği sırayla yürür. **"İkinci kez" senaryoları zorunludur:** aynı işlemin ikinci denemesi, bekleyen kaydı varken ikinci kayıt, aynı bağlantının ikinci açılışı.
2. **Görünüş ve metin de denetlenir:** hata özetlerinde ham alan adı ya da teknik anahtar taranır, hesaplanan stil (ör. tema rengi değişkeni) ve görsel boyutu ölçülür. Sayfanın açılması ve beklenen yazının varlığı yeterli kanıt değildir.
3. **Enter.** Formda birden çok gönderme düğmesi varsa Enter'ın hangisini gönderdiği tarayıcı testiyle ölçülür; HTTP testi bunu görmez. Belge sırasındaki ilk gönderme düğmesi kaydetme olmalıdır.
4. **Ekran görüntüsü.** Arayüz task'ı ekran görüntüsüne bakılmadan geçmez: değişen her ekran üç genişlikte (dar, orta, geniş) çekilir ve tasarım belgesinin yerleşim notuna karşı okunur. İşaretlemede kullanılan her stil sınıfının bir CSS kuralı olduğunu ölçen mimari test ilk arayüz task'ıyla gelir.
5. **Bildirim ve hata metni ortak parçadan.** Başarılı her gönderim (ör. her başarılı POST işleyicisi) kullanıcıya bir bildirim taşır ve kullanıcıya giden doğrulama metninde model ya da alan adı geçmez; ikisi ortak parçadan mimari testle denetlenir.
6. **CI'da bloklayıcı.** Ana akışın uçtan uca tarayıcı testi CI'da merge'ü durduran kontroldür (§21.4); uyarı olarak kalmaz.

### 19.3 Test koşusu

1. **Uzun komutlar bölünür.** Araç süre sınırını aşan komut arka plana düşer ve ön plan beklemesi bozulur: restore, derleme, biçim ve test parçaları ayrı çağrılarla koşulur, uzun komutlar tek çağrıda zincirlenmez ve süre parametresi açıkça aracın üst sınırına yakın verilir (parçalamak ya da yükseltmek tek başına yetmez). Kural yazılmadan önce arka plana düşen komutun süresi kayıttan ölçülür.
2. **Entegrasyon sınıf koşusu** her seferinde şablon veritabanını kuruyorsa ona ayrı, uzun bir süre sınırı verilir; kısa sınır koşuyu "hiç test koşmadı" sonucuyla boşa düşürür. Pahalı kurulum adımı (ör. göç paketi derlemesi) her koşuda tekrarlanmaz, önbellek anahtarıyla kurulur; fikstürün kendi süre sınırı yapılandırılabilir olur (yavaş makinede kalıcı çözüm).
3. **Tarayıcı sınıfları** motor × yol (ör. betikli / betiksiz) × sınıf grubu olarak ayrı çağrılarla koşulur; bir ölçütün kaydı (denetim, ölçüt ve kayıt sınıfları) aynı çağrıda tamamlanır.
4. **Yerel test ortamı komutu** (veritabanı konteyneri vb.) test altyapısı yeni bir ayar gerektirince işçi ve doğrulayıcı talimat şablonlarında aynı turda güncellenir.
5. **Port seçimi.** Yerel sunucu ya da konteyner portu task numarasından türetilmez (paralel işçiler aynı aralığa düşer); işletim sisteminin dışladığı aralıklara bakılır (örnek, Windows: `netsh int ipv4 show excludedportrange protocol=tcp`), port açılmazsa başka port denenir.
6. **Bloklamayan CI işi kanıtsa** son push'tan sonra bitmiş olmalıdır; sık push o işin koşularını iptal eder ve bitmemiş koşu kanıt değildir.

## 20. Performans kuralları

## 21. Git ve CI/CD kuralları

### 21.1 Dal stratejisi

> **Kural:** Bu bölüm `.claude/INSTRUCTIONS.md §3.2` ile **birebir aynı** olmalıdır. İki farklı yerde iki farklı dal stratejisi, bu dokümanların en sık çelişkisidir.

| Dal | Amaç |
|---|---|
| `main` | Çalışır durumda kod. Doğrudan push **yasak**. |
| `task/TXX-*` | Tek bir task. `main`'den ayrılır, `main`'e squash merge olur. |
| `chore/*`, `docs/*`, `infra/*` | Task'a ait olmayan işler — ayrı PR. |

### 21.2 Commit mesaj formatı

```
{tip}: {kısa açıklama}      # task dışı
TXX: {kısa açıklama}        # task commit'i
```

Tipler: `feat` · `fix` · `refactor` · `test` · `docs` · `chore` · `migration`

### 21.3 PR kuralları

- PR tek bir amaca hizmet eder. Karışık değişiklik yasak.
- **Bundled-PR yasağı** — başka bir task'ın PR'ına commit gömülmez.
- CI geçmeden merge yasak. Bağımsız validator PASS olmadan merge yasak.
- Merge'ü validator chat yapar; yönetici yardımcı düzeninde validator'ın PASS'iyle yönetici.
- PR açıklaması kod görevinde okunan bu dokümanın bölümlerini yazar (başlık notunun okuma tablosu).

### 21.4 CI pipeline sıralaması

```
0. Guard (direct push)
1. Lint
2. Build
3. Unit test
4. Integration test
5. Contract test
6. Migration dry-run
7. Paketleme doğrulaması
8. E2E (ana akış tarayıcı testi bloklayıcı; ötekiler advisory olabilir)
→ CI Gate (toplu kapı)
```

> Ana akışın uçtan uca tarayıcı testi CI Gate'in bloklayıcı girdisidir (§19.2 madde 6). Advisory kalan bir E2E işi kabul kriterinin kanıtıysa son push'tan sonra bitmiş olmalıdır (§19.3 madde 6).

Komutlar: `.github/ci-commands.env` · Kurulum: `Docs/CI_CD_SETUP.md`

### 21.5 Savunma katmanları

> Tek bir savunma katmanı yetmez. Katmanların tam listesi ve gerekçeleri: `00_PROJECT_METHODOLOGY.md` §F.
> Bu bölüm o listeye referans verir; **kuralı burada tekrar tanımlama** — iki yerde iki farklı ifade çelişki üretir.

## 22. Refactor kuralları

- Refactor davranış değiştirmeden yapılır. Davranış değişecekse **ayrı commit/PR**.
- Refactor PR'ı feature PR'ıyla karıştırılmaz.
- Kritik akışa dokunan kod, test veya koruma olmadan taşınmaz.

## 23. Yasaklar

> **Ne yazılır:** Koşulsuz yasaklar — iş kuralı uydurma, sessiz kapsam genişletme, katman ihlali, secret gömme, hassas veri loglama, exception yutma, sınırsız liste dönme, testsiz kritik davranış değişikliği, CI geçmeden merge.
> Süreç yasakları için ayrıca: `.claude/GUARDRAILS.md` §8.

## 24. AI çalışma kuralları

> **Okuma düzeni (dolu başlar):** önce dosyanın boyutu ölçülür; 100 KB'ı aşan dosya bütün okunmaz, bölüm bölüm okunur. Her görevde çekirdek bölümler, okuma tablosunda görevin dokunduğu alanın bölümleri ve Implementation Planı'nın task satırının yazdığı bölümler okunur — ikisi ayrışırsa birleşimi. Okunan kural başka bölüme işaret ediyorsa o madde de okunur; okunan bölümler PR açıklamasına yazılır (§21.3).
> **Ne yazılır:** Kod yazmadan önce hangi source-of-truth kontrol edilir · küçük diff · mevcut mimariyi bozmama · gereksiz bağımlılık eklememe · kritik akışlara özel kontroller (durum geçişi eklerken guard + yan etki + olay + denetim kaydının tamlığı gibi).

## 25. Review checklist

> **Ne yazılır:** Her kod tesliminde sorulacak sorular — doküman uyumu, mimari, durum/olay, güvenlik, test, performans.

---

*<PROJE> — Coding Guidelines v0.1*
