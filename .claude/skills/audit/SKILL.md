---
name: audit
description: "Bir dokümanı envanter bazlı sistematik denetimden geçirir; önce kontrol edilecek her şeyi listeler, sonra tek tek denetler, atlama olmaz. Kullan: 'audit yap', 'sistematik kontrol', /audit XX."
user-invocable: true
---

# Audit — Sistematik Doküman Denetimi

> **Ne zaman:** Bir dokümanın eksik, tutarsız veya yetersiz noktalarını **eksiksiz** tespit etmek için.
> **Tetikleme:** "audit yap", "sistematik kontrol", "eksiksiz review" veya `/audit XX`.
>
> **Temel fark:** Klasik review *"dokümanı oku, ne bulursan raporla"* der — her seferinde farklı şeye dikkat eder, farklı şeyi atlar. Audit *"önce kontrol edilecek her şeyi listele, sonra her birini tek tek denetle"* der. **Envanter sabittir, atlama olmaz.**

## Parametreler

| Parametre | Zorunlu | Açıklama |
|---|---|---|
| `hedef` | Evet | Denetlenecek doküman numarası (örn. `05`) |
| `bağlam` | Hayır | Kaynak dokümanlar. Verilmezse hedefin `Bağımlılıklar` header alanı + `10_MVP_SCOPE.md` |
| `odak` | Hayır | Belirli bir konuya odaklanma; verilirse envantere yalnız o konuyla ilgili öğeler girer |

---

## Koşum biçimi — çok mercekli, karşı-doğrulamalı

Kalite döngüsünün audit'i ve deep review'ı **dokümanı yazan bağlamda koşmaz** ve tek bir okuyucuya bırakılmaz. Alt ajan modeli ve effort seçimi `INSTRUCTIONS.md` §9'daki alt ajan kuralına uyar: mekanik iş betikle ya da en ucuz modelde, bulgu bulan mercek orta modelde, bulgu doğrulaması güçlü modelde (`high`).

1. **Mercekler paralel koşar** — her biri ayrı bir boyutta: kapsama ve sayım (büyük dokümanda dilimlere bölünür) · atıflar · iç tutarlılık · çapraz referans (üst ve kardeş dokümanlar) · yasal uyum · terim ve enum tutarlılığı · ölçülebilirlik / doğrulanabilirlik. Deep review'ın katmanları aynı düzende ayrı mercek olarak koşabilir.
   - **İç tutarlılık merceği** özet yerleri ayrıntıya karşı okur: genel kural ve kapalı liste ↔ bölümün maddesi, geçiş satırı ↔ hedefin girişi, matris hâli ↔ ekranın düğmesi, "tek fark" cümlesi ↔ saydığı ayrıntı. Yazım turundan sonraki özet ↔ ayrıntı taraması (`.claude/checklists/document-stage.md` §4) koşmuşsa aynı yerler yeniden dilimlenmez, mercek taramanın kapsamadığı yerlere bakar. Bulgunun düzeltmesi de aynı ölçüyle uygulanır — maddeyi değiştiren düzeltme o maddeyi anan özet yerleri betikle bulur.
   - **İzlenebilirlik matrisi zorunlu dokümanda** iç tutarlılık merceğinin bir dilimi matrisin özet hücrelerini dokümanın ayrıntısına karşı okur — matris çıktıdan önce kurulur ve çıktı yazıldıktan sonra hücreleri eskir (checklist §2).
   - **Güvence merceği** — doküman kesin güvenceler koyuyorsa ("kaybolmaz", "tek işlenir", "silinemez", "anında", "en geç …"; teknik mimari, veri modeli, entegrasyon) güvence cümleleri betikle envantere çıkarılır (Faz 1.2) ve her biri onu sağlayan bileşen, ayar, sıra ve arıza hâline — eşzamanlı istek, çökme, yeniden deneme, saat kayması, kesinti ve dönüş, saldırgan, yedekten dönüş — karşı okunur; tutmayan ya da kısmen tutan güvence ya mekanizmasıyla tamamlanır ya kalan risk olarak adıyla daraltılır. Mercek dokümanın tamamında bir kez koşar; envanter önceki turlarda reddedilmiş iddialardan bağımsız sınıflanır. **Neden:** referans projede cross-review'ın orta bulgularının çoğu bu sınıftı ve ikinci model her turda bir tanesini başka bir bölgede buldu; hedefli mercek güvence cümlelerinin yaklaşık üçte birinin tutmadığını ya da kısmen tuttuğunu gösterdi.
   - **Her mercek ve doğrulayıcı önce kendi dilim dosyasını okur:** adımdan önce betik, adımın ihtiyacı olan metni (dokümanın ilgili bölümleri, karar kaydının ilgili satırları, aşamanın plan bölümü) satır numaralı ayrı dosyalara çıkarır; tam doküman yalnız bulgunun dayandığı yer dosyada yoksa ya da bir atfın hedefi doğrulanacaksa açılır. **Karar kaydı hiçbir ajana bütünüyle okutulmaz** — `grep` / `sed` / betikle bölüm bölüm okunur.
   - **Mercek brifi dar kapsam taşır:** yürütücü her merceğe incelenecek kararların ve bölümlerin listesini betikle çıkarıp brif dosyasında verir; mercek o listenin dışını okumaz. Büyük dosyanın bütün okunması ve alt ajan bağlamının sınırı kullanıcı düzeyi bekçilerle sınırlanır (`INSTRUCTIONS.md` §9). **Neden:** karar kaydını geniş okuyan birkaç mercek yüz binlerce belirteçlik bağlama ulaştı ve aynı metni defalarca yeniden okudu.
2. **Her bulgu karşı-doğrulanır** — doğrulayıcı güçlü modelle (`high`) ve bulgu kademesine göre açılır: **yüksek** bulgu başına bir, **orta** aynı bölümden 2–4'lü, **düşük** aynı bölümden 5–8'li; doğrulayıcı seviyeyi yükseltirse bulgu yeni kademede yeniden doğrulanır. Doğrulayıcı bulguyu güncel metne karşı yeniden okur; çürüttüğü bulgu rapora girmez, tartışmalı bulguyu yönetici karara bağlar. **Doğrulanmamış bulgu dokümana uygulanmaz.**
   - Şüphecinin bulguyla birlikte bıraktığı **yan yüzler** (aynı kalıbın başka yerleri) toplanır ve tek bir doğrulayıcıya verilir; aynı kapsam iki doğrulayıcıya verilmez.
   - **Aynı yere dokunan bulgular tek doğrulayıcıya gider:** paketleyici aynı yer alıntısına ve aynı bölüme dokunan bulguları tek pakette toplar.
   - **Hüküm ve düzeltme sabit biçimde yazılır:** doğrulayıcı talimatı her bulgunun hükmünü ve düzeltmesini betiğin okuduğu biçimde ister (`## #N | hukum: dogru|kismen|curuk`, ardından `ESKI:` ve `YENI:` satırları); biçimsiz hüküm yeniden biçimlendirme için ek ajan gerektirir.
   - **Düzeltme birebir şartname olarak uygulanır:** 'eski metin → yeni metin' çiftleri betikle uygulanır (her çiftin eski metni dosyada tam bir kez geçmelidir); uygulanamayanlar ve birden çok yeri etkileyenler dosya ya da bölüm başına gruplanıp tek bir uygulayıcıya verilir. Elle kısaltılan blok doğrulanmış şartnamenin her parçasıyla karşılaştırılır; düşen parça geri konur ya da kaybı kayda yazılır. **Neden:** doğrulanmış bulguların toplu ve betikle uygulanması uygulayıcı ajan maliyetini kaldırdı ve çakışma üretmedi; serbest yazılan hükümler ek ajan gerektirdi, elle kısaltmada doğrulanmış bir kriterin eki düştü.
3. **Yasal dayanağa yaslanan her kural resmî metnin güncel hâline karşı doğrulanır** — mevzuatın adı, maddesi ve okunduğu tarih rapora yazılır; doğrulanamayan dayanak "doğrulanamadı" diye raporlanır, varsayılmaz. **Aynı ilke kararın olgusal öncülüne de uygulanır:** gerekçe başka bir kuralın durumuna dayanıyorsa o kural evinde okunur — kapı hangi koşula bağlı, her sırada tutuyor mu (checklist §3, edge case maddesi).
4. **Mekanik sayımlar betikle yapılır** — satır, kimlik ve atıf sayımları gözle değil. **Betik mercekler başlamadan iki yönlü sınanır:** fazlayı görmek için eşleşmelerin birkaçı elle örneklenir (desen kimliklere, tarihlere ya da başka ailelere takılıyor mu — `\b03\b` deseni `K-03`'e ve `2026-10-03`'e de takılır); eksiği görmek için betik **bilerek bozulmuş** ya da bilinen eksik örneklerle denenir, kapsamın numaralı maddeleri betiğin çıktısıyla karşılaştırılır ve "yanlış pozitif" diye elenecek her satır okunarak elenir. **Genişletilen betik önceki kümeyi değiştirmemelidir:** önceki kapsamın kümesi eski çıktıyla `cmp` ile karşılaştırılır. Mercekle bulunan sayımlar da betikle karşılaştırılır. **Neden:** sınanmamış desenler brifi şişirdi, ilk sürümler gerçek eksikleri kaçırdı ve bir betik gerçek bir eksiği yanlış pozitif diye eledi.
5. **Dalga ve kesintiye dayanıklılık** — mercekler en çok **beşli dalgalarla** başlatılır ve dilim dar tutulur (yaklaşık 60 KB; tablo ağırlıklı içerikte daha az). Her mercek bitirirken **hangi dilimleri bitirdiğini** bir satırda yazar; yazılmayan dilim bitmemiş sayılır ve yeniden paketlenir. **Bulgu dosyası mercek başlamadan yaratılır:** yönetici her merceğin bulgu dosyasını başlık satırıyla önceden açar ve yolunu talimata yazar; mercek bulgusunu **bulduğu anda** dosyaya ekler, sona saklamaz — kesilen mercek o ana kadarki bulgularını bırakır. Mercekleri bir alt ajan yönetiyorsa onları — ve şüphecileri, doğrulayıcıları, uygulayıcıları — **ön planda** başlatır (Agent aracında `run_in_background: false`): arka plana atılan alt ajanın bitiş bildirimi onu başlatana değil en üst bağlama gider ve yönetilen iş sahipsiz kalır. **Neden:** aynı anda başlatılan on mercek oturum limitini doldurdu ve hiçbiri sonuç üretmedi; beşli iki dalga, bulgular bulundukça yazılarak kesintisiz bitti. Büyük dilimler merceğin bağlam sınırında kapsamı yarıda bıraktı.

**Sonraki koşum önceki kararların yan yüzlerine odaklanır:** audit'ten sonra koşan deep review ya da aynı dokümanda ikinci bir koşum, öncekinin geniş koştuğu kapsam ve tutarlılık boyutunu yeniden tam koşmaz; bir mercekte önceki kararların doğurduğu yeni tutarsızlıklara bakar.

Bu düzen yazım oturumunda kullanılmaz: yazım tek bağlamda yapılır, çok mercekli denetim kalite döngüsünün işidir (checklist §4).

---

## Faz 0 — Ön hazırlık

1. **Hedef dokümanı oku** — baştan sona, tam olarak.
2. **Bağlam dokümanlarını belirle** — `bağlam` parametresi veya hedefin header'ındaki bağımlılıklar + MVP kapsamı.
3. **Bağlam dokümanlarını oku** — baştan sona, tam olarak.
4. **Metodoloji kontrolü** — `Docs/00_PROJECT_METHODOLOGY.md` §C.1'den hedefin aşamasını bul; o aşamanın amacı ve çıktı beklentisi referanstır.

**Kural:** Tüm dokümanlar tam okunmadan Faz 1'e geçilmez.

---

## Faz 1 — Envanter çıkarma

**Amaç:** Analiz başlamadan önce kontrol edilecek **her** öğeyi çıkar ve numaralandır. Envanter = neyin kontrol edileceğinin sözleşmesi.

### 1.1 Kaynak dokümanlardan

| Yapı | Kural |
|---|---|
| Tablo satırları | Her satır bir öğe |
| Madde işaretli listeler | Her madde bir öğe |
| Numaralı adımlar | Her adım bir öğe |
| Alt başlık altındaki kurallar | Her kural bir öğe |
| Edge case tabloları | Her senaryo satırı bir öğe |

**Numaralandırma:** `[DokümanNo]-§[BölümNo]-[SıraNo]` → örn. `02-§4.4-02`

### 1.2 Hedef dokümanın iç envanteri

İç tutarlılık ve kalite kontrolü için hedeften de öğe çıkarılır: her bileşen/servis/modül · her teknoloji seçimi veya mimari karar · her sayısal değer (timeout, oran, limit, eşik) · her dış bağımlılık · her iletişim kanalı · her veri varlığı veya akışı · her kesin güvence cümlesi ("kaybolmaz", "tek işlenir", "silinemez", "en geç …" — güvence merceğinin envanteri, "Koşum biçimi" 1. madde).

Format: `HH-§[BölümNo]-[SıraNo]` (HH = hedef doküman numarası)

### 1.3 Envanter çıktısı

Her kaynak için ayrı tablo + **toplam öğe sayısı**.

**Kural:** Envanter çıktıya yazılmadan ve toplam sayı belirtilmeden Faz 2'ye geçilmez.

---

## Faz 2 — Eşleştirme

Her envanter öğesi için hedefte karşılığını bul ve işaretle:

- **✓** — açık karşılığı var
- **⚠** — var ama eksik, belirsiz veya kısmi
- **✗** — karşılığı yok (GAP)

**Kural:** Hiçbir öğe durumu belirsiz bırakılamaz. Faz 2 sonunda her kaynak için `Toplam: N öğe (X ✓, Y ⚠, Z ✗)` yazılır ve **Faz 1'deki toplamla eşleşmelidir**.

---

## Faz 3 — Analiz

### 3.1 ✗ (GAP) öğeler
- **Ne eksik:** kaynakta ne tanımlı, hedefte ne yok
- **Seviye:** bu dokümanın kapsamında mı (High), sonraki dokümanın doğal sorumluluğunda mı (Medium)
- **Öneri:** nereye, ne eklenmeli

### 3.2 ⚠ (Kısmi) öğeler
- **Ne var, ne eksik** + seviye + öneri

### 3.3 ✓ öğeler — kalite denetimi

Her ✓ öğesi aşağıdaki sorularla denetlenir. **Her soru her öğe için geçerli değildir** — yalnız ilgili olanları uygula:

| Soru | Ne zaman |
|---|---|
| **Tutarlılık:** Kaynakla birebir aynı mı? Terimler, sayısal değerler, sıralama eşleşiyor mu? | Her zaman |
| **Yeterlilik:** Bu bilgiyle geliştirici uygulamaya başlayabilir mi, yoksa "ama nasıl?" mı diyecek? | Mekanizma/akış/teknik karar içerenler |
| **Güvenlik:** Dış etkileşim, veri saklama veya yetkilendirme içeriyorsa ele alınmış mı? | Dış iletişim, hassas veri, auth |
| **Dayanıklılık:** Bu bileşen/bağımlılık çökerse ne olur? Hata senaryosu tanımlı mı? | Bileşen, servis, dış bağımlılık |
| **Veri bütünlüğü:** Bu veri nerede oluşuyor, doğrulanıyor, kullanılıyor? Yaşam döngüsü izlenebilir mi? | Veri akışı/dönüşümü |

**Sorun yoksa bulgu üretme.** "Sorun yok" geçerli ve istenen bir sonuçtur.

Her bulgu için: envanter ID'si + seviye (Critical / High / Medium / Low) + somut öneri.

---

## Çıktı formatı

```
## Audit Raporu — [Hedef Doküman]
**Tarih:** … **Hedef:** … **Bağlam:** … **Odak:** [veya "Tam denetim"]

### Envanter Özeti
| Kaynak | Toplam | ✓ | ⚠ | ✗ |
|---|---|---|---|---|
| … | | | | |
| **Toplam** | | | | |

### Envanter ve Eşleştirme Detayı
[her kaynak için Faz 1 + Faz 2 birleşik tablosu]

### Bulgular
| # | Envanter ID | Tür | Seviye | Bulgu | Öneri |
|---|---|---|---|---|---|

### Aksiyon Planı
**Critical:** …  **High:** …  **Medium:** … → [hangi dokümanda]  **Low:** …
```

**Seviye tanımları:**
- **Critical** — güvenlik açığı, veri kaybı riski, temel işlevsellik eksikliği; düzeltilmeden ilerlenmez
- **High** — bu dokümanda düzeltilmeli
- **Medium** — bu veya sonraki dokümanda ele alınabilir
- **Low** — farkındalık yeterli

---

## Kurallar

1. **Envanter her şeyden önce gelir.** Faz sırası kesindir.
2. **Her öğenin durumu işaretlenir.** Belirsiz bırakılamaz.
3. **Sayılar tutmalı.** Faz 1 toplamı = Faz 2 eşleştirme sayısı. Eşit değilse öğe atlanmıştır.
4. **"Sorun yok" geçerli bir sonuçtur.** Bulgu üretme zorunluluğu yoktur.
5. **Seviye ayrımını doğru yap.** Her şey Critical değildir.
6. **Sonraki dokümanların kapsamını bil.** Eksiklik sonraki dokümanın doğal kapsamındaysa Medium + hedef doküman belirtilir.
7. **Pozitif bulguları envanter özeti gösterir** — ayrı "iyi yapılmış" listesi gerekmez.
8. **Hedefin kendi iç tutarlılığı da envanterin parçasıdır.**
