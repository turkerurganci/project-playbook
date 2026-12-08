# <PROJE> — UI Specifications

**Versiyon: v0.1** | **Bağımlılıklar:** `02_PRODUCT_REQUIREMENTS.md`, `03_USER_FLOWS.md`, `10_MVP_SCOPE.md` | **Son güncelleme:** YYYY-AA-GG

> **Aşama:** 3 — UI/UX Tasarım · **Rol:** Senior Product Designer / UX Architect
> **Traceability zorunlu: EVET** — §1 tamamlanmadan §4'e (ekran envanteri) geçilmez.
> **Düzey:** Wireframe — bilgi mimarisi ve etkileşim odaklı, pixel-perfect değil.

---

## Başlık notu

> **Yazım konvansiyonları** (ayrıntıdan önce, yazım turunun ilk oturumunda): ekran kimliğinin biçimi, satır kimliği, atıf biçimi (önsüz `§`'in hangi dokümanı gösterdiği), aktör ve rol listesi, metin dili ve hitap. **Ekran kimliği aşamaya özgüdür ve betikle taranır** — şablonun örneği (`E-nn`) üst dokümanlardaki bir kimlik ailesiyle (ör. durum geçişleri `S1…Sn`) çakışıyorsa başka bir önek seçilir (`checklists/document-stage.md` §1).
>
> **Açık kararlar:** bu doküman açık karar bölümü taşımaz — açık detay `PRODUCT_DISCOVERY_STATUS.md` §4'te gözlemlenebilir bir kapıyla kalır; sonraki dokümana bırakılan talimat o dokümanın park bloğuna yazılır.
>
> **Önceki aşamalardan park edilen girdiler:** önceki aşamaların bu dokümana bıraktığı talimatlar, kaynak karar numaralarıyla (`checklists/document-stage.md` §3).
>
> | Kaynak kararlar | Talimat | Karşılandığı yer |
> |---|---|---|
>
> **Üst dokümanlara geri besleme:** workshop'ta ve yazımda alınıp üst dokümanlara (`02`, `03`, `10`, `01`) dönen kararlar — matrisin GAP kararları §1.3'te, ötekiler burada. Düzeltme üst dokümana aynı PR'da sürüm artışıyla yazılır; terim taraması paragrafı tablonun altında durur.
>
> | # | Karar | Üst doküman ve bölüm | Sürüm |
> |---|---|---|---|

---

## 1. Traceability Matrix (ÖNCE BU)

> **Ne yazılır:** `02` gereksinimleri + `03` akış adımları → ekran eşlemesi. İleri ve geri izlenebilirlik.
> Eşlenmeyen kaynak madde = **GAP**. GAP'ler proje sahibine sunulur, karar alınır, **sonra** ekran tanımlarına geçilir.
> **Kaynak birimi** (satır, kural, alt bölüm) envanterden önce yazılır; envanter betikle çıkarılır ve komutları bu bölümün sonunda durur (`checklists/document-stage.md` §2). Matris çıktıdan önce kurulur; ekranlar yazıldıktan sonra özet hücreleri ekranlara karşı yeniden okunur.

### 1.1 İleri izlenebilirlik (kaynak → ekran)

| Kaynak ID | Kaynak özeti | Ekran | Durum |
|---|---|---|---|

### 1.2 Geri izlenebilirlik (ekran → kaynak)

| Ekran | Beslendiği kaynak(lar) | Durum |
|---|---|---|

### 1.3 Boşluklar (GAP) ve kararlar

> **"#" sütunu** karar kaydının GAP ailesini sürdürür (`GAP-n`, kaldığı numaradan); matrisin aday kimliği (ör. `GA-n`) karara bağlanınca bu aileye geçer.

| # | Boşluk | Proje sahibi kararı | Nereye yansıdı |
|---|---|---|---|

> **Vaka:** Bu matris bir referans projede 7 boşluk yakaladı — hiçbiri o ana kadar hiçbir dokümanda adreslenmemiş ama arayüzde cevap gerektiren sorulardı.

---

## 2. Ortak bileşen kütüphanesi

> **Ne yazılır:** Tekrar eden UI kalıpları — durum rozetleri, modal'lar, geri sayım göstergeleri, boş/yükleniyor/hata durumları.
> **Ekran tanımlarından ÖNCE gelir.** Sonradan çıkarılırsa ekranlar tutarsız yazılır.

### 2.1 Tasarım tabanı

> **Ne yazılır:** Bütün ekranların uyduğu taban — kırılma noktaları (ekran genişlikleri), renk kullanımı (anlam taşıyan renkler), tipografi ölçeği, erişilebilirlik tabanı (kontrast, odak, klavye ile kullanım), başarı ve hata bildirimlerinin ortak kalıbı.

### 2.2 Bileşenler

| Bileşen | Ne gösterir | Varyantlar | Kullanıldığı ekranlar |
|---|---|---|---|

## 3. Navigasyon haritası

> **Ne yazılır:** Ekranlar arası geçişler. **Ekran tanımlarından önce** konumlandırılır. Müşteri tarafı ve yönetim paneli ayrı haritalarda.

## 4. Ekran envanteri

> **Ne yazılır:** Bütün ekranlar — müşteri tarafı **ve** yönetim paneli; tanımı §5'te ya da §9'da olan her ekran burada bir satırdır.

| # | Ekran | Aktör(ler) | Amaç | Tanımı |
|---|---|---|---|---|

## 5. Ekran tanımları

> **Ne yazılır:** Müşteri tarafının (yönetim dışı aktörlerin) ekranları. Yönetim paneli ekranları aynı kalıpla §9'da yazılır. **Yazım sırası:** §5 → §9 → §6 (matris iki tarafın ekranları yazıldıktan sonra tamamlanır) → §7.

### E-<nn> — <Ekran adı>

- **Aktör:** ·  **Giriş noktası:** ·  **Çıkış noktaları:**
- **Kullanıcı buraya geldiğinde ilk ne görmeli:**
- **Bilgi hiyerarşisi:** (ne, nerede, hangi öncelikte)
- **Yerleşim:** (geniş, orta ve dar ekranda bölgelerin yeri — uygulama task'ı ekran görüntüsüyle buna karşı okunur)
- **Aksiyonlar:** (her aksiyon → hangi akış adımı, hangi doğrulama)
- **Validasyonlar:**
- **Durum × rol varyantları:** (bkz. §6)
- **Boş / yükleniyor / hata durumları:** (başarı ve hata metinleri dahil)
- **Responsive notları:**

## 6. Durum × Rol matrisi

> **Ne yazılır:** Her ekran için {ekran × rol × durum} kombinasyonları. Eksik kombinasyonlar burada yakalanır — bir referans projede tek bir detay ekranı 13 durum × 3 rol = ~52 varyant gerektirdi.

| Ekran | Rol | Durum | Ne gösterilir | Hangi aksiyonlar aktif |
|---|---|---|---|---|

## 7. Form ve validasyon envanteri

> **Ne yazılır:** Her form, alanları ve doğrulama kuralları — müşteri tarafı ve yönetim paneli aynı derinlikte. Alan kuralı `02`'deki kurala işaret eder.

## 8. Lokalizasyon etkileri

> **Ne yazılır:** Çoklu dil desteğinin **bilgi mimarisine** etkisi — metin uzunluk farkları, tarih/sayı biçimleri, yazı yönü. Bu yüzeysel bir konu değildir; layout ve bileşen boyutlarını etkiler.

## 9. Yönetim (admin) ekranları

> **Ne yazılır:** Yönetim paneli ekranlarının tanımları — §5'in kalıbıyla, aynı derinlikte. Envanterde (§4), navigasyonda (§3), matriste (§6) ve form envanterinde (§7) müşteri tarafıyla birlikte yer alırlar.
> **Not:** Yönetim ekranları ikincil endişe olarak ele alınmaz; referans projede ekranların yarısına yakını yönetim paneliydi.

---

*<PROJE> — UI Specifications v0.1*
