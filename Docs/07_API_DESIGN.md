# <PROJE> — API Design

**Versiyon: v0.1** | **Bağımlılıklar:** `02`, `03`, `04`, `05`, `06`, `10_MVP_SCOPE.md` | **Son güncelleme:** YYYY-AA-GG

> **Aşama:** 6 — API Tasarımı · **Rol:** API Designer
> **Traceability zorunlu: EVET** — §1 tamamlanmadan §3'e (endpoint envanteri) geçilmez.

---

## Başlık notu

> **Mimari biçim ve okunuş:** şablon ayrı bir JSON API'yi örnek alır. Proje sayfaları sunucuda üretiyorsa (ör. form gönderen sunucu tarafı sayfalar) bölümler yerinde kalır ve okunuşu burada yazılır: **uç** = adres + yöntem + işleyici (sayfa işleyicisi dahil); §2'nin listesinden uygulanmayanlar (yanıt zarfı, sürümleme) gerekçesiyle "uygulanmaz" yazılır; §4 müşteri tarafı ve makine uçları, §9 yönetim paneli uçlarıdır; §5 form ve sorgu modellerini taşır; §6 hata hâllerinin envanteridir; §7 yoksa gerekçesiyle "yoktur" yazılır.
>
> **Yazım konvansiyonları** (ayrıntıdan önce, yazım turunun ilk oturumunda): uç kimliği, satır kimliği, atıf biçimi (önsüz `§`'in hangi dokümanı gösterdiği). §2 "Konvansiyonlar" uçların kuralıdır; dokümanın nasıl yazıldığı buradadır.
>
> **Kimlikler:** uç bir kimlik taşır (ör. `UC-nn`) — matris adresler sabitlenmeden kurulduğu için matris ve envanter uca kimlikle bağlanır, adresle değil. Konvansiyonlar sıra numarasıyla; hata kodunun biçimi workshop'ta karara bağlanır. Kimlik aileleri repoda betikle taranarak seçilir.
>
> **Açık kararlar:** bu doküman açık karar bölümü taşımaz — açık detay `PRODUCT_DISCOVERY_STATUS.md` §4'te gözlemlenebilir bir kapıyla kalır; sonraki dokümana bırakılan talimat o dokümanın park bloğuna yazılır.
>
> **Önceki aşamalardan park edilen girdiler:** önceki aşamaların bu dokümana bıraktığı talimatlar, kaynak karar numaralarıyla (`checklists/document-stage.md` §3). Bir iş başka bir dokümanın park bloğunda bu dokümanın kararı diye bırakılmış olabilir — açılış hedefin adını bütün park bloklarında arar.
>
> | Kaynak kararlar | Talimat | Karşılandığı yer |
> |---|---|---|

---

## 1. Traceability Matrix (ÖNCE BU)

> **Ne yazılır:** `04` ekran aksiyonları + `03` akış adımları → endpoint eşlemesi.
> Ekrandaki her aksiyon ve her veri ihtiyacı bir endpoint'e eşlenmelidir. Eşlenmeyen aksiyon = **eksik endpoint**.
> **Matrisin aday listesi devir hâlidir:** yöntem, adres ve işleyici envanterden sonra belirlenir. Aday listenin başlıkları bu hâli taşıyorsa ("GET ya da POST", "adres sonra") bunu açıkça yazar; §3 sabitlenince hücreler uç kimliğine çevrilir.

### 1.1 İleri izlenebilirlik (ekran aksiyonu / akış adımı → endpoint)

| Kaynak ID | Kaynak özeti | Uç | Durum |
|---|---|---|---|

### 1.2 Geri izlenebilirlik (endpoint → kaynak)

| Uç | Beslendiği kaynak | Durum |
|---|---|---|

### 1.3 Boşluklar (GAP) ve kararlar

> **"#" sütunu** karar kaydının GAP ailesini sürdürür (`GAP-n`, önceki matrislerin kaldığı numaradan); matrisin aday kimliği karara bağlanınca bu aileye geçer.

| # | Boşluk | Karar | Nereye yansıdı |
|---|---|---|---|

#### Üst dokümanlara geri besleme

> **Ne yazılır:** GAP kararları dışında, workshop'ta ve yazımda alınıp üst dokümanlara (`02`–`06`, `10`) dönen kararlar. Düzeltme üst dokümana aynı PR'da sürüm artışıyla yazılır; terim taraması paragrafı tablonun altında durur.

| # | Karar | Üst doküman ve bölüm | Sürüm |
|---|---|---|---|

---

## 2. Konvansiyonlar (ENDPOINT'LERDEN ÖNCE)

> **Ne yazılır:** URL yapısı · yanıt zarfı veya standart hata formatı · kimlik doğrulama · yetkilendirme · sayfalama · filtreleme · sıralama · sürümleme · idempotency · hız sınırlama · tarih/sayı biçimi. Projenin mimari biçimine uymayan madde gerekçesiyle "uygulanmaz" yazılır (başlık notu).
>
> **Neden önce:** Konvansiyonlar baştan sabitlenip onaylandığında endpoint detayları hem hızlı hem tutarlı yazılır; her endpoint'te aynı tartışma tekrarlanmaz.

| # | Konvansiyon | Karar | Gerekçe |
|---|---|---|---|

## 3. Endpoint envanteri

| # (uç kimliği) | Method + Path | Amaç | Aktör / yetki | Kaynak ekran/akış |
|---|---|---|---|---|

## 4. Endpoint tanımları

> **Kapsam:** müşteri tarafı ve makine uçları (geri çağrım, zamanlanmış iş tetikleyicisi). Yönetim paneli uçları §9'da aynı kalıpla.

### <UC-nn> <METHOD> <path>

- **Amaç:** · **Yetki:** · **Hız sınırı:**
- **Request:** (parametreler, gövde, doğrulama kuralları)
- **Response (başarı):**
- **Response (hata):** (hata hâlleri — §6'daki kodlarla; kaynağı `02`'nin hata ve istisna senaryolarıdır. Veri modeli hata kodu taşımaz.)
- **Yan etkiler:** (durum geçişi, olay yayını, bildirim, denetim kaydı)
- **Idempotency:**

## 5. DTO envanteri

> **Kural:** Alan adları ve enum değerleri `06_DATA_MODEL.md` ile **birebir** eşleşir. Sayfaları sunucuda üreten projede form ve sorgu modelleri buradadır.

## 6. Hata kodları

> **Ne yazılır:** Hata hâllerinin envanteri. **"Kod" sütununun biçimi** workshop'ta karara bağlanır ve başlık notuna yazılır.

| Kod | HTTP | Anlamı | Nerede döner |
|---|---|---|---|

## 7. Gerçek zamanlı olaylar (varsa)

> **Ne yazılır:** Yoksa gerekçesiyle "yoktur".

## 8. İstemci karmaşıklığını azaltan kalıplar

> **Ne yazılır:** Durum × rol iş mantığının sunucuda tutulduğu yerler. Örneğin yanıta "şu an yapılabilecek aksiyonlar" listesi koymak, istemcinin bu mantığı kopyalamasını önler.

## 9. Yönetim (admin) endpoint'leri

> **Ne yazılır:** Yönetim paneli uçları — §4'ün kalıbıyla, aynı derinlikte.

## 10. Değişiklik kaydı

> **Ne yazılır:** `08` yazılırken bu dokümana **geriye dönük** eklenen endpoint'ler. Entegrasyon dokümanı doğası gereği yeni endpoint ihtiyacı doğurur; bu beklenen bir durumdur.

---

*<PROJE> — API Design v0.1*
