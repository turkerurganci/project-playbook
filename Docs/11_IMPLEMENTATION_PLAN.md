# <PROJE> — Implementation Plan

**Versiyon: v0.1** | **Bağımlılıklar:** `02`–`10` | **Son güncelleme:** YYYY-AA-GG

> **Aşama:** 9 — Implementation Planı · **Rol:** Delivery Lead
> **Traceability zorunlu: EVET** — §7 tamamlanmadan §5'e (task listesi) geçilmez.
> **Not:** Bu doküman **tüketici**dir — `02`–`10`'u tüketir, onlara geriye etki yaratmaz. Buradaki düzeltmeler yalnız bu dokümanı hizalar.

> **Başlık notu — yazımda doldurulur:**
> - **Yazım konvansiyonları:** yazım sırası (matris önce), dil, kimlikler (konu, task `TXX`, matris kaynak kimliği ailesi), atıf biçimi (başka doküman numarasıyla), tüketici ilkesi (kaynakla çelişkide kaynak kazanır; kaynak yanlışsa §8'e boşluk olarak girer), kural ayrıntısı evinde kalır (task bloğu kopyalamaz, kimlikle işaret eder).
> - **Açık kararlar:** bu şablonda bölüm yoktur; açık kalem karar kaydındadır, sonraki dokümana (`12`) talimat onun park bloğundadır.
> - **Okuma tablosu ve boyut hedefi:** task listesi ve matris bu dokümanı 100 KB'ın çok üstüne çıkarır; `task`, `validate` ve `gate-check` skill'leri hedef task'ı bu tablonun komutlarıyla okur. En az şunlar yazılır: bölüm başlıkları (`grep -n '^## ' <dosya>`), faz başlığı ve yürütme sırası, **tek task bloğu** (bir sonraki başlıkta duran bir `awk` aralığı), task'ın aday tablo ve geri yön satırı (`grep -n '^| T123 |' <dosya>`), task'ın ileri yön kaynak satırları, fazın ek kontrol satırı (`grep -n '^| F3 |' <dosya>`). **Boyut hedefi:** dosya, task bloğu (ör. en çok 2,5 KB) ve matris satırı için üst sınır; aşım task'ı bölmenin işaretidir, doküman bölünmez. Blok boyutu, alan eksiksizliği ve matris kapsamı betikle denetlenir.

---

## 1. Amaç ve kapsam

> **Ne yazılır:** Tüm işi küçük, bağımsız, sıralı task'lara bölmek. Her task'ın ne olduğu, neye bağımlı olduğu, hangi dokümanlarla yapılacağı ve nasıl kabul edileceği.

## 2. Kaynak envanteri özeti

> **Ne yazılır:** Her kaynak dokümandan çıkarılan öğe sayısı. Traceability matrisinin denetlenebilirliği bu sayılara dayanır.

| Doküman | Öğe sayısı | Kapsam |
|---|---|---|

## 3. Faz tanımları

> **Ne yazılır:** Fazlar ve task aralıkları. Faz sayısı projeye göre değişir; **şekil sabittir**: iskelet → veri → çekirdek servisler → iş mantığı → entegrasyonlar → arayüz → uçtan uca doğrulama.

| Faz | Ad | Kapsam | Task aralığı |
|---|---|---|---|
| F0 | Proje iskeleti | | |
| F1 | Veri katmanı | | |
| F2 | Çekirdek servisler | | |
| F3 | İş mantığı | | |
| F4 | Entegrasyonlar | | |
| F5 | Kullanıcı arayüzü | | |
| F6 | Uçtan uca doğrulama | | |

### 3.1 Faz bağımlılıkları

> **Ne yazılır:** Zincir ve varsa kontrollü paralellik istisnaları. Faz içinde bağımlılıkları bitmiş task'lar paralel yürüyebilir; **ortak bir dosyaya ekleyen task'lar** (ortak stil dosyası, ortak kayıt tablosu) zincirlenir ya da sırayla birleştirilir — paralel birleştirmede her merge ötekileri çakıştırır. Kalıcı çözüm önerisi (denenmedi): bileşen başına ayrı stil dosyası ya da bölümü.

## 4. Hata sınıflandırması ve çözüm akışı

| Seviye | Tanım | Tespit |
|---|---|---|
| **S1 — Sapma** | Task tamamlandı ama dokümanla uyumsuz | Task doğrulama |
| **S2 — Kırılma** | Bir task başka bir task'ın çıktısını bozuyor | Regresyon (gate check) |
| **S3 — Eksik** | Eşlenmiş öğe implement edilmemiş | Boşluk taraması (gate check) |

**Kritik kural:** Düzeltme task'ı bir sonraki faza ertelenmez — hatanın oluştuğu fazda çözülür.

**Düzeltme task'ının numarası.** (a) Task'ın PR'ı merge edilmeden bulunan S1 aynı PR'da düzeltilir; yeni numara açılmaz. (b) Merge'den sonra bulunan S1, S2 ve S3'ün düzeltmesi `TXXa`, `TXXb` numarasını alır (`XX` düzeltmenin dayandığı task); blok §5'te o fazın altına eklenir ve §7'ye satır olur. (c) Aynı task'ın devam turu `TXX.1`'dir. (d) Kapsamı bir kaynak öğenin hiçbir task'a bağlı olmamasından çıkan S3 yeni bir `TXXa`, matris satırı ve kapsama betiği koşusudur. Uçtan uca demonun bulguları (`skills/gate-check` Adım 0) faza yeni task olarak eklenir.

## 5. Task listesi

### Task yapısı

```
Task TXX: [Task adı]
  Bağımlılık:              [Önceden tamamlanmış olması gereken task'lar]
  Dokümanlar:              [Ajana verilecek dosyalar ve bölümler]
  Kabul kriterleri:        [Ne olduğunda "tamam"]
  Test beklentisi:         [Unit / Integration / Contract / E2E / Yok]
  Doğrulama kontrol listesi: [Validator'ın neye bakacağı]
```

**Konvansiyonlar (yazımda projeye göre doldurulur; aşağıdakiler dolu başlar):**

1. **Dokümanlar.** `09` için çekirdek bölümler her task'ta okunur; ek bölümler `09` başlık notunun okuma tablosundan alınır ve alanda yazılır. Öteki girdiler kaynak kimliğiyle ve yalnız task'ın kaynak birimleri için yazılır.
2. **Kabul kriterleri.** Sınırlı sayıda numaralı madde; her madde tek bir gözlenebilir sonuçtur ve kaynağa kimlikle işaret eder (kural kopyalanmaz). Böylece `12` madde başına bir doğrulama satırı çıkarır. Kapsamı bir sınıf listesiyle tanımlayan madde ("hata hâlleri ve boş durumlar") listenin her sınıfını adıyla sayar.
3. **Doğrulama kontrol listesi.** Kabul kriteri başına bir madde (`KK1`, `KK2`, …), ardından `09` "Review checklist"in task'a düşen satırları ve güvenlik taraması.
4. **Ertelenmiş kalemler ve üreticiler.** Bir kabul kriteri başka bir task'ın üreteceği şeye dayanıyorsa o task bağımlılık olur; "sonraki task'lar" gibi belirsiz hedef yazılmaz. Ertelenen her kaydın hedef task'ı plan yazılırken **somut task'a** bağlanır.
5. **Sahip girdisine bağlı task (`OWNER_INPUT`, `00 §D.8`).** Bütün kabul kriterleri proje sahibinin sağlayacağı dış girdiye (hesap, test ortamı, yazılı teyit) bağlı task blokta işaretlenir; girdi gelene kadar işçi açılmaz, faz kapısı ölçütün gözlem payını açık risk olarak yazar.
6. **Belge–kod eşitlik task'ı.** Kabul kriteri farkın kapanmasıdır: "bilinen fark" listesi yoktur, belgede olup kodda olmayan her ad denetimi kırar; belgeye eklenen satır kaynak belgeden yazılır.
7. **Matris–task metni hizası.** §7'de task'a bağlanan her kaynak öğe task bloğunun kabul kriterlerinde ya da `Dokümanlar` alanında anılır; hiza plan yazımında betikle denetlenir — anmayan blokta kapıdaki kanıt zayıf kalır.

> **Numaralandırma:** Araya task gerektiğinde `TXXa`/`TXXb` (faz aralığını bozmadan). Aynı task'ın devam turu `TXX.1`. Konvansiyonların tamamı: `00_PROJECT_METHODOLOGY.md` §J.
> **Forward pointer:** Henüz yazılmamış bir dokümana verilen referans **açıkça** öyle işaretlenir — bu bir eksik bağımlılık değildir.

### F0 — <Faz adı>

#### T01: <Task adı>
- **Bağımlılık:**
- **Dokümanlar:**
- **Kabul kriterleri:**
- **Test beklentisi:**
- **Doğrulama kontrol listesi:**

## 6. Faz geçiş kapıları

### 6.1 Genel gate check (tüm fazlarda)

> Detaylı prosedür: `.claude/skills/gate-check/SKILL.md`. Burada faz-spesifik ek kontroller listelenir.

Her fazda koşanlar (dolu başlar; prosedürün ayrıntısı skill'dedir):

1. **Uçtan uca demo kapıdan önce:** boş kurulumdan, gerçek tarayıcıda, gerçek kullanıcı gibi; adım kaydı olmadan kapı kapanmaz, bulgular faza yeni task olur (skill Adım 0).
2. Skill'in ön kontrolü ve adımları: regresyon, build ve ortam, göç provası (veri fazından itibaren), izlenebilirlik ve boşluk taraması, faz satırları, güvenlik özeti, verdict, öğrenim terfisi, backlog hijyeni; sonra PASS ritüeli ve `phase/FX-pass` etiketi.
3. §7.1'in "Implement edildi" ve "Kanıt" sütunları gate'te dolar; kapsama betiği kapıyı geçmiş fazların listesini tutar (o fazlara bağlı satırda hücreler dolu, ötekilerde boş).
4. Status'un `Commit` hücreleri gate'te squash SHA'ya çevrilir ve raporların "Post-merge run'lar" satırı doldurulur.

### 6.2 Faz-spesifik kontroller

> **Ne yazılır:** Faz başına ek ölçütler. Bir ölçüt araç gerektiriyorsa (tarayıcı gözlemi, erişilebilirlik taraması) **aracı kuran task** o fazın planında bulunur ve bu tabloda adıyla anılır; kapıda araç kurulmaz. Ölçütün `12` satırları hiçbir task doğrulamasına düşmüyorsa durum sahibi gate-check'tir (`12 §6.2`).

| Faz | Ek kontrol |
|---|---|

## 7. Traceability Matrix (ÖNCE BU)

> **Ne yazılır:** Matris **çift yönlüdür** (00 §C.3). Tek yön yeterli değildir — ileri yön eksik işi, geri yön gereksiz işi yakalar.

### 7.1 İleri izlenebilirlik (kaynak öğe → task)

Tüm önceki doküman çıktıları (entity, endpoint, ekran, entegrasyon, iş kuralı) → task eşlemesi.
**Eşlenmeyen çıktı = eksik task.**

Alt bölümler: **7.1.1** Veri modeli → task · **7.1.2** API → task · **7.1.3** Entegrasyon → task · **7.1.4** Arayüz → task · **7.1.5** İş kuralı → task

> **Bütün girdiler karşılanır.** Girdi dokümanları `02`–`10`'dur; beş alt bölümün dışında kalanlar — teknik mimari kararları (`05`), kodlama kılavuzunun kod gerektiren kuralları (`09`) ve devir satırları (park maddeleri, ertelenmiş işler) — 7.1.5'in altında **kalın etiketli gruplar** olarak yazılır; yeni bölüm numarası açılmaz. Matris birimi envanterden betikle çıkarılır, matris task listesinden önce kurulur.
> **Kaynak kimliğinin biçimi** ailesine göre yazılır (ör. `02 §3.8.3`, `07 UC-12`, `05 MK-12`) ve tabloda tanımlanır.

| Kaynak öğe | Task | Implement edildi | Kanıt |
|---|---|---|---|

### 7.2 Geri izlenebilirlik (task → kaynak öğe)

Her task → hangi kaynak öğeden besleniyor?
**Kaynağı olmayan task = gerekçesiz iş / sessiz kapsam genişlemesi.**

| Task | Beslendiği kaynak öğe(ler) | Durum |
|---|---|---|

> **Neden geri yön de gerekli:** İleri yön yalnız **eksik** task'ı yakalar (S3). Planın kendisine sızmış, hiçbir gereksinime dayanmayan işi ise yalnız geri yön yakalar — ve o iş bir kez plana girdiğinde faz boyunca "planda var" gerekçesiyle sorgulanmadan yapılır.

> **Gate check kullanımı:** "Implement edildi" kolonu her faz sonunda kontrol edilir; eşlenip implement edilmeyen öğe **S3 Eksik** bulgusudur. Kaynağı olmayan task gate'te **kapsam bulgusu** olarak raporlanır.

## 8. Boşluk raporu

> **"#" sütunu:** boşluk kimliği karar kaydının boşluk (GAP) ailesini sürdürür — önceki dokümanların boşluk numaralarından devam eder; yeniden 1'den başlarsa iki aynı kimlik doğar.

| # | Boşluk | Durum | Kapatan task |
|---|---|---|---|

## 9. Post-MVP parkı

> **Ne yazılır:** Plan yazılırken ortaya çıkan ama MVP'ye girmeyen işler. Ertelenen işlerden farklıdır — bunlar hiç başlanmamış, bilinçli olarak kapsam dışı bırakılmış kalemlerdir.

---

*<PROJE> — Implementation Plan v0.1*
