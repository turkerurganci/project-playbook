# <PROJE> — Integration Specifications

**Versiyon: v0.1** | **Bağımlılıklar:** `02`, `03`, `05`, `06`, `07` | **Son güncelleme:** YYYY-AA-GG

> **Aşama:** 7 — Entegrasyon Spesifikasyonları · **Rol:** Integration Engineer
> **Traceability zorunlu:** Hayır
> **Beklenti:** Bu doküman doğası gereği `07`'ye **geriye dönük endpoint** ekletir (geri çağrım/webhook uçları). Bu bir hata değil, beklenen sonuçtur.

---

## Başlık notu

> **Yazım konvansiyonları** (ayrıntıdan önce, yazım turunun ilk oturumunda): dokümanın nasıl yazıldığı — satır kimliği, atıf biçimi (önsüz `§`'in hangi dokümanı gösterdiği), terimler. §0 entegrasyonun **nasıl tanımlandığını** söyler; bu not dokümanın **nasıl yazıldığını**.
>
> **Kimlikler:** §1'in "#" sütunu servisin §2'deki alt bölüm numarasıdır (`2.x`); §4'ün dış varsayımları kendi ailesini taşır (ör. `DV-n`); §5'te geri yazılan uç `07`'nin uç kimliğiyle anılır. Kimlik aileleri repoda betikle taranarak seçilir.
>
> **Açık kararlar:** bu doküman açık karar bölümü taşımaz — açık detay `PRODUCT_DISCOVERY_STATUS.md` §4'te gözlemlenebilir bir kapıyla kalır; sonraki dokümana bırakılan talimat o dokümanın park bloğuna yazılır.
>
> **Önceki aşamalardan park edilen girdiler:** önceki aşamaların bu dokümana bıraktığı talimatlar, kaynak karar numaralarıyla (`checklists/document-stage.md` §3). E-posta ve bildirim metinleri çoğu zaman önceki aşamalardan buraya park edilir.
>
> | Kaynak kararlar | Talimat | Karşılandığı yer |
> |---|---|---|

---

## 0. Yazım kuralları

- **Her entegrasyon ayrı bölüm.** API limitleri, hata senaryoları, retry stratejisi, geri düşme planı.
- **Bağımlılık riski:** Her entegrasyon için *"bu servis çökerse ne olur?"* cevaplanır.
- **Alan eşlemesi yazarken `06` açık tutulur** ve her alan adı kontrol edilir. Bu aşama, veri modeliyle uyumsuz alan adlarının en sık yakalandığı yerdir.
- **"Ücretsiz seçenek yeter mi?" sorusu ÖNCE sorulur.** Ücretli bir sağlayıcı seçilip sonra ücretsizin yettiğini keşfetmek sık görülen bir israftır.
- **Dış çağrıyı yapıp yapmamayı belirleyen kural burada da görünür — ama kopyalanmaz.** Bir iş kuralı (ör. minimum eşik) dış servis çağrısının yapılıp yapılmayacağını belirliyorsa, her servisin **"Çağrının koşulları"** satırı kurala bölüm numarasıyla işaret eder ve çağrının hangi koşulda yapıldığını yazar; kuralın ayrıntısı evinde (`02`) kalır.
- **Kurulum işleri yayın kılavuzuna gider:** servisin gerektirdiği her izin, yetki, ayar ve saklanan değer `DEPLOY_RUNBOOK`'un ilgili bloğunda bir iş olarak yazılır; etki yansıtma kararın metnini runbook'taki işin metniyle yan yana okur.

---

## 1. Entegrasyon envanteri

| # | Servis | Ne için | Kritiklik | Ücretli mi | Kota / limit |
|---|---|---|---|---|---|

## 2. Entegrasyon tanımları

### 2.x <Servis adı>

- **Amaç:**
- **Çağrının koşulları:** (çağrının hangi koşulda yapıldığı — kuralın evine bölüm numarasıyla işaret)
- **Kimlik doğrulama:** (key türü, nerede saklanır, nasıl döndürülür)
- **Kullanılan uçlar:**
  - **Giden çağrılar:** (bizim servise yaptığımız çağrılar)
  - **Gelen bildirimler:** (servisin bize gönderdiği imzalı bildirimler — karşılayan `07` ucu, imza doğrulama **zorunlu**, tekrar gönderim davranışı)
  - **Tarayıcı yönlendirmeleri:** (kullanıcının servise gidip döndüğü adresler — dönüş ucu ve dönüşte neye güvenilmediği)
- **Alan eşlemesi:** (dış alan → iç entity.alan — `06` ile kontrol edilmiş)

| Dış alan | İç alan | Dönüşüm | `06` doğrulandı |
|---|---|---|---|

- **Hız limitleri ve kota:**
- **Hata senaryoları ve kodları:**
- **Retry stratejisi:** (kaç deneme, hangi gecikme, hangi hatalarda)
- **Idempotency / tekilleştirme anahtarı:**
- **Servis çökerse:** (geri düşme, kullanıcıya ne gösterilir, süreler donar mı)
- **Test / sandbox imkânı:**
- **Runbook:** [`INTEGRATION_RUNBOOKS/<SERVIS>.md`](INTEGRATION_RUNBOOKS/)

### 2.y E-posta ve bildirim metinleri

> **Ne yazılır:** E-posta servisi tanımının altında, ürünün gönderdiği her e-postanın ve bildirimin metni — ortak kalıp (gönderen adı, imza, alt bilgi, dil ve hitap), ardından bildirim haritasındaki (`03 §7`) her bildirim için konu, gövde, değişkenler ve tetikleyici. Bildirim kimlikleri ürün dokümanındakilerle birebirdir; hesap ve yönetim e-postaları da dahil.

| Bildirim | Konu | Gövde özeti | Değişkenler | Tetikleyici |
|---|---|---|---|---|

## 3. Ortak hata yönetimi

## 4. Dış varsayımlar

> **Ne yazılır:** Bu dokümanın dayandığı her dış varsayım ve **doğrulama kanıtı**. Task'ların ön-uçuş kontrolü (00 §F.3) bu tabloyu başlangıç noktası alır.

| # | Varsayım | Kanıt | Doğrulama tarihi |
|---|---|---|---|

## 5. Üst dokümanlara geri yansıtılanlar

> **Ne yazılır:** `07`'ye eklenen uçlar ve workshop'ta ya da yazımda alınıp öteki üst dokümanlara (`02`, `03`, `05`, `06`) dönen kararlar. Düzeltme üst dokümana aynı PR'da sürüm artışıyla yazılır; terim taraması paragrafı tablonun altında durur.

### 5.1 `07`'ye geri yansıtılanlar

| # | Yeni ihtiyaç | `07`'de eklenen (uç kimliği) |
|---|---|---|

### 5.2 Üst dokümanlara geri besleme

| # | Karar | Üst doküman ve bölüm | Sürüm |
|---|---|---|---|

---

*<PROJE> — Integration Specifications v0.1*
