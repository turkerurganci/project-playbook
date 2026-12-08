# <PROJE> — Data Model

**Versiyon: v0.1** | **Bağımlılıklar:** `02`, `03`, `05`, `10_MVP_SCOPE.md` | **Son güncelleme:** YYYY-AA-GG

> **Aşama:** 5 — Veri Modeli · **Rol:** Data / Domain Modeler
> **Traceability zorunlu: EVET** — §1 tamamlanmadan §3'e (entity envanteri) geçilmez.
> **Bağımlılıklar** `00 §C.1`'in Aşama 5 girdileridir; Kodlama Kılavuzu (`09`) bu aşamadan sonra yazılır ve bağımlılık değildir.

---

## Başlık notu

> **Yazım konvansiyonları** (ayrıntıdan önce, yazım turunun ilk oturumunda): entity ve alan adlandırması (kod adı), satır kimliği, atıf biçimi (önsüz `§`'in hangi dokümanı gösterdiği), tip ve ölçek yazımı. **Okuma düzeni:** doküman entity sayısıyla büyür; büyükse başlık notu her kodlama görevinin okuyacağı çekirdek bölümleri ve konu bölümlerini bir tabloda gösterir.
>
> **Açık kararlar:** bu doküman açık karar bölümü taşımaz — açık detay `PRODUCT_DISCOVERY_STATUS.md` §4'te gözlemlenebilir bir kapıyla kalır; sonraki dokümana bırakılan talimat o dokümanın park bloğuna yazılır.
>
> **Önceki aşamalardan park edilen girdiler:** önceki aşamaların bu dokümana bıraktığı talimatlar, kaynak karar numaralarıyla (`checklists/document-stage.md` §3).
>
> | Kaynak kararlar | Talimat | Karşılandığı yer |
> |---|---|---|

---

## 1. Traceability Matrix (ÖNCE BU)

> **Ne yazılır:** `02` gereksinimleri + `03` akış adımları → entity/alan eşlemesi.
> Gereksinimlerdeki her *"X bilgisi saklanır"* ifadesi bir alana dönüşmelidir. Eşlenmeyen gereksinim = **eksik entity veya alan**.

### 1.1 İleri izlenebilirlik (gereksinim/akış → entity.alan)

| Kaynak ID | Kaynak özeti | Entity | Alan | Durum |
|---|---|---|---|---|

### 1.2 Geri izlenebilirlik (entity/alan → kaynak)

| Entity.alan | Beslendiği kaynak | Durum |
|---|---|---|

### 1.3 Boşluklar (GAP) ve kararlar

> **"#" sütunu** karar kaydının GAP ailesini sürdürür (`GAP-n`, önceki matrislerin kaldığı numaradan; yeniden başlarsa iki `GAP-1` doğar); matrisin aday kimliği karara bağlanınca bu aileye geçer. Entity kod adıyla anılır.
> **Kaynak birimi** envanterden önce yazılır; envanter betikle çıkarılır ve komutları bu bölümün sonunda durur (`checklists/document-stage.md` §2).

| # | Boşluk | Karar | Nereye yansıdı |
|---|---|---|---|

#### Üst dokümanlara geri besleme

> **Ne yazılır:** GAP kararları dışında, workshop'ta ve yazımda alınıp üst dokümanlara (`02`, `03`, `04`, `05`, `10`) dönen kararlar. Düzeltme üst dokümana aynı PR'da sürüm artışıyla yazılır; terim taraması paragrafı tablonun altında durur. Bir karar matrisin kümesini değiştirirse kapsama betikleri yeniden koşar.

| # | Karar | Üst doküman ve bölüm | Sürüm |
|---|---|---|---|

---

## 2. Modelleme kuralları

> **Ne yazılır (bu bölüm dolu başlar — hepsi geç öğrenilen dersler):**

- **Enum'lar kaynak dokümandan birebir alınır**, şablondan kopyalanmaz. Genel bir şablondan gelen değerler bu projede uygulanamaz çıkar; kaynak §5'in notundadır.
- **Silme stratejisi erken tanımlanır.** Her entity bir silme sınıfına girer ve sınıf entity başına **baştan** kararlaştırılır. Başlangıç listesi (projeye göre daraltılır ya da genişletilir): **silinmez** (denetim, yasal saklama) · **bir işlemle hemen silinir** · **yumuşak silinir** (kayıt kalır, görünmez) · **süre dolunca silinir** · **süre dolunca kişisel alanları boşaltılır** (kayıt kalır, kişiyi tanıtan alanlar temizlenir) · **periyodik temizlenir** (geçici kayıtlar). Kalıcı/yumuşak/asla üçlüsü kişisel verinin boşaltılmasını ve süreye bağlı imhayı karşılamaz.
- **Eşzamanlılık kontrolü baştan eklenir.** Durum makinesi + eşzamanlı geri çağrım ihtimali varsa iyimser eşzamanlılık (satır sürümü) MVP'de bile zorunludur; sonradan eklemek risklidir.
- **Denormalizasyon bilinçli bir karardır.** Her denormalize alan için *"nerede güncellenir, tutarsızlık riski nedir?"* cevaplanır.
- **Yumuşak silme + bileşik birincil anahtar birlikte kullanılmaz.** Silinen kaydın aynı kombinasyonla yeniden oluşturulması anahtar ihlali verir. Çözüm: vekil anahtar + filtreli tekil indeks.
- **Sayısal alanların ölçeği tek yerde tanımlanır** (oran mı yüzde mi, kaç ondalık). İki doküman iki farklı ölçek kullanırsa hata sessizdir.

---

## 3. Entity envanteri

> **"#" sütunu** sıra numarasıdır; entity her yerde kod adıyla anılır. "Silme sınıfı" §2'nin listesinden bir değer alır.

| # | Entity | Sorumluluk | Silme sınıfı |
|---|---|---|---|

## 4. Entity tanımları

### 4.x <EntityAdı>

| Alan | Tip | Zorunlu | Varsayılan | Açıklama | Kaynak |
|---|---|---|---|---|---|

- **İlişkiler:**
- **Kısıtlar:**
- **İndeksler:**
- **Silme davranışı:**

## 5. Enum tanımları

> **Kaynak:** durum enum'ları için `02 §5` ve `03 §1`; ürün dokümanının gövdesindeki **kapalı listeler** (ör. bir türün sayılı değerleri) ve mimari dokümanındaki teknik kavramların listeleri de enum kaynağıdır — park satırları bunları gösterebilir. Değerler kaynakla **birebir** aynı olmalıdır ve kaynak referansı satırda yazılır.

| Enum | Değerler | Kaynak referansı |
|---|---|---|

## 6. İlişki diyagramı

## 7. İndeks ve kısıt özeti

## 8. Seed / başlangıç verisi

> **Ne yazılır:** Sistem açılışında gerekli kayıtlar. **Hangilerinin yokluğunda sistem açılmamalı** (fail-fast) açıkça belirtilir — bu liste `DEPLOY_RUNBOOK.md §A`'yı besler.

**Üç sınıf ayrılır:**

| Sınıf | Tanım | Nerede yaşar |
|---|---|---|
| **Seed** | Her kurulumda aynı olan referans verisi (durum kodları, varsayılan parametreler) | Migration / seed dosyası |
| **Fail-fast zorunlu** | Kodda varsayılanı **olmaması gereken** iş-kritik değerler — yoksa sistem açılmaz | `DEPLOY_RUNBOOK §A` |
| **Kuruluma özgü (seed edilemez)** | İlk yönetici, operatör/servis hesabı — kimin olacağı kuruluma bağlıdır, kodda varsayılanı olamaz | `DEPLOY_RUNBOOK §H` + izlenen bootstrap script'i |

> Üçüncü sınıf en sık atlanandır ve ilk deploy'da elle veritabanı komutu yazılmasına yol açar — izlenmez, tekrarlanamaz, ikinci ortamda baştan keşfedilir.

## 9. Saklama ve arşivleme

---

*<PROJE> — Data Model v0.1*
