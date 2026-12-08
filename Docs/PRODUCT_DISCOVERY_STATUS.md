# <PROJE> — Product Discovery Status

**Versiyon: v0.1** | **Son güncelleme:** YYYY-AA-GG

> **Doküman üretim döneminin (Aşama 1–10) karar kaydıdır** (`00 §B`, §G.1). Her karar **alındığı anda** buraya yazılır — hiçbir karar kaybolmaz. Dosya dönem boyu **tektir**: her aşama kararlarını aynı §2'ye, numarayı sürdürerek yazar.
>
> **Aşama kapanışı:** bir aşama kapanınca (`checklists/document-stage.md` §7, 6. adım) o aşamanın kayıtları — §2'deki karar satırları, §3 ve §4'teki satırları, aşama bölümü ve devir dizini — **salt okunur** sayılır: satır eklenmez, satır değiştirilmez; tek istisna, sonraki bir kararın eski satırın etki sütununa bıraktığı **geri işarettir**. Kapanış bu nota bir paragraf ekler: kapanan aşama, salt okunur aralık, kararlarının otoriter kaynağı olan dokümanlar, devir dizininin yeri. Kayıtla doküman ayrışırsa doküman kazanır.
>
> **Dönem sonu:** dosyanın tamamı yalnız doküman döneminin **son aşamasının** kapanışında arşivlenir — aşama sonunda değil. Dosya yerinde kalır, karar numaraları çözülmeye devam eder; alınan kararların nihai hâli dokümanlarda yaşar. Bundan sonra durumun tek otoriter kaynağı `Docs/IMPLEMENTATION_STATUS.md`'dir (`00 §G.1`).

---

## 1. Doküman durumu

| No | Doküman | Durum | Versiyon | Audit | Deep review | Cross-review | Checkpoint |
|---|---|---|---|---|---|---|---|
| 01 | Project Vision | ⬚ | — | ⬚ | ⬚ | ⬚ | ⬚ |
| 02 | Product Requirements | ⬚ | — | ⬚ | ⬚ | ⬚ | ⬚ |
| 03 | User Flows | ⬚ | — | ⬚ | ⬚ | ⬚ | ⬚ |
| 04 | UI Specs | ⬚ | — | ⬚ | ⬚ | ⬚ | ⬚ |
| 05 | Technical Architecture | ⬚ | — | ⬚ | ⬚ | ⬚ | ⬚ |
| 06 | Data Model | ⬚ | — | ⬚ | ⬚ | ⬚ | ⬚ |
| 07 | API Design | ⬚ | — | ⬚ | ⬚ | ⬚ | ⬚ |
| 08 | Integration Spec | ⬚ | — | ⬚ | ⬚ | ⬚ | ⬚ |
| 09 | Coding Guidelines | ⬚ | — | ⬚ | ⬚ | ⬚ | ⬚ |
| 10 | MVP Scope | ⬚ | — | ⬚ | ⬚ | ⬚ | ⬚ |
| 11 | Implementation Plan | ⬚ | — | ⬚ | ⬚ | ⬚ | ⬚ |
| 12 | Validation Protocol | ⬚ | — | ⬚ | ⬚ | ⬚ | ⬚ |

**Lejant:** ⬚ Başlanmadı · ⏳ Devam ediyor · ✓ Tamamlandı

> **Versiyon hücresi:** ✓ olmuş bir dokümana sonraki bir aşamadan geri besleme yazılınca sürüm artar ve hücreye kısa notuyla eklenir ("vX.Y (Aşama N geri beslemesi: K-nn — §a.b); ✓ korunur"); onay ve kalite döngüsü yeniden açılmaz (`checklists/document-stage.md` §3).

---

## 2. Karar kaydı

> **Satır biçimi:** konu · **alınan karar** · gerekçe · tarih · etkilediği dokümanlar — altı sütun.
> - **Kimlik** `K-nn`'dir, tekildir ve dönem boyu sürer; paralel dallar baştan ayrı aralık alır, çift numara betikle taranır (`scripts/doc-scans/decision_log_lint.py`).
> - **Elenen seçenekler ayrı sütun değildir, gerekçe hücresinin zorunlu parçasıdır:** her satır elenen en az bir seçeneği ve eleme gerekçesini taşır.
> - **Etki sütunu** hedefi bölüm numarasıyla yazar; hedef henüz yazılmamışsa parantez içinde işin adıyla — `06 (iade reddi kaydının alanı)`. Taslağı yazılmış bölüm için `(taslak güncellenecek)` / `(taslak güncellendi — vX.Y)` işareti; aşama içi ileri referans için `(downstream)`; önceki kuralı daraltan sonraki karar için geri işaret (`K-nn ile daraltıldı`).
> - **Konu hücresi** sorulmadan öneriyle kaydedilen kararda ⚠ taşır; ⚠ listesi bu hücrelerle betikle eşitlenir.
> - **Hücre içinde `|` her zaman `\|` yazılır** — kaçışsız çubuk satırı böler.

| # | Tarih | Konu | Karar | Gerekçe | Etkilediği dokümanlar |
|---|---|---|---|---|---|

---

## 3. Traceability boşlukları (GAP) ve kararları

> `04`, `06`, `07`, `11` matrislerinden çıkan boşluklar ve verilen kararlar. **GAP kimliği dönem boyu tek ailedir:** her matris numarayı kaldığı yerden sürdürür (`GAP-1`'den yeniden başlamaz); matrisin kendi aday kimliği (ör. `GA-n`) karara bağlanınca bu aileye geçer.

| # | Kaynak matris | Boşluk | Karar | Nereye yansıdı |
|---|---|---|---|---|

---

## 4. Açık kararlar (detaylandırılacak konular)

> **Kural:** Burada yalnız **detay** açık kalabilir. "Olacak mı olmayacak mı" kararı asla açık bırakılmaz.
> **Vade kuralı:** "Ne zaman karara bağlanacak" sütunu **gözlemlenebilir bir kapı** yazar — bir doküman bölümünün yazım anı, bir aşama kapanışı veya bir faz gate'i. Tarih yazılmaz; "sonra", "ilerde", "ihtiyaç olursa" yazılmaz.
> Doküman şablonlarında açık kararlar bölümü yoksa açık detay **burada** kalır; sonraki dokümana bırakılan talimat o dokümanın park bloğuna yazılır. Aynı açık iki yerde durmaz (aşama kapanışının çakışma taraması).

| # | Konu | Ne belirsiz | Ne zaman karara bağlanacak | Durum |
|---|---|---|---|---|

---

## 5. Checkpoint log

| # | Tarih | Aşama | Genel durum | Aksiyon maddeleri | Rapor |
|---|---|---|---|---|---|

---

## 6. Aşama 1 — Product Discovery: plan ve sonraki adımlar

> Her aşama bu dosyaya kendi bölümünü açar (§6, §8, §10 …) ve kapanışta bir **devir dizini** bölümü yazar (§7, §9 …). Aşamanın konu kimliği aşamaya özgü bir önek taşır (ör. Aşama 1 `Bn-mm`, Aşama 2 `AKn-mm`) ve repoda betikle taranarak seçilir (`checklists/document-stage.md` §1).

### 6.1 Açık süreç maddeleri

> Aşamanın süreç maddeleri — devir notundan gelen maddeler, öneriler, gözden geçirilecek ⚠ listesi; her biri gözlemlenebilir bir kapı taşır. Aşamanın kalite döngüsü ve kapanış maddeleri **bu bölüme** yazılır, önceki aşamanın bölümüne değil.

- [ ] …

### 6.2 Konu planı

> **Girdiler:** neyin tam, neyin tarayarak okunduğu; açılışın betik sayımları komutlarıyla; devirlerin eşleme tablosu (`checklists/document-stage.md` §1).

| Blok | Konular | Hedef doküman | Durum |
|---|---|---|---|

### 6.3 Blok içerikleri

**Blok 1 — <ad>**
`B1-01` … · `B1-02` …

---

## 7. Aşama 2'ye devir

> Sonraki aşamanın açılışı bu bölümü okuyarak başlar. Bölüm bir **dizindir**: devrin evi her satırın gösterdiği yerdir (karar satırı, park satırı, açık süreç maddesi), içerik burada ikinci kez kaydedilmez. Dizin kapanışın anlık görüntüsüdür; açılış eşlemeyi etki sütunundan betikle yapar ve dizinle karşılaştırır.

- **Sıradaki aşama (`00 §C.1`):** …
- **Devredilen işler:** …
- **Açık süreç maddeleri:** …
