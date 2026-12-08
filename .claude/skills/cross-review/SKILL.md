---
name: cross-review
description: "Bir dokümanı bağımsız ikinci bir AI'ya okutup bulguları yansıtır; audit ve deep review'dan sonra çalışır. Kullan: 'cross-review', 'ikinci görüş', /cross-review Docs/XX_....md."
user-invocable: true
---

# Cross Review — Bağımsız İkinci AI Review Döngüsü

> **Ne zaman:** Bir dokümanın audit'i ve deep review'ı tamamlandıktan sonra.
> **Tetikleme:** "cross-review", "ikinci görüş" veya `/cross-review Docs/XX_....md`.
>
> **Temel fark:** Audit ve deep review **aynı ajanın iç denetimi**dir. Cross review, dokümanı **farklı bir modele** okutarak birinci ajanın kaçırdığını yakalar. Farklı model hem avantajdır (taze göz) hem dezavantaj (proje bağlamını bilmez).

## Parametreler

| Parametre | Zorunlu | Açıklama |
|---|---|---|
| `hedef` | Evet | Review edilecek doküman yolu |
| `round` | Hayır | Kaçıncı tur (varsayılan 1) |

---

## Faz 1 — İkinci modele gönder

1. Dokümanı ikinci modele gönder — **SETUP'ta tanımlanan birincil yöntemle** (tek bir koşum betiği ya da komutu); yedek yöntem yalnız birincil kullanılamadığında. Kurallar:
   - **Yedek, yalnız kısa sağlık çağrısını geçerse** kullanılır: boş bir klasörde rastgele bir belirteç okutulur; belirteç dönmezse ya da çıktıda "unavailable" / "usage limit" geçerse yedek kullanılamaz. İkisi de kullanılamazsa ilk açılan beklenir.
   - **Model ve effort her çağrıda açıkça verilir; `auto` yasaktır** — hangi modelin koştuğu bilinmeyen tur yeniden üretilemez.
   - **Tur bölünmez:** sınır tur ortasında dolarsa o turun **bütün** çağrıları diğer yöntemle baştan koşulur; kısmi çıktılar kullanılmaz — yarısı bir modelle yarısı ötekiyle koşan tur iki modelin birleşimidir, bir tur değildir.
   - **Çıkış koduna güvenilmez, çıktı içeriği denetlenir** — araç çıkış kodu 0 ile boş bir inceleme döndürebilir (ör. yedek araç dosyayı okuyamadığında).
   - **Ana modelin ailesinden bir model ikinci model olamaz** (API üzerinden çağrılsa bile) — bağımsız ikinci görüş vermez.
   - Raporun başlığı turun hangi model ve effort ile koştuğunu, bekleme ve yeniden koşumu yazar; büyük dokümanda turun belirteç yükü (iki koşum, madde 9) önceden hesaba katılır.
2. **Girdi yalnız doküman ve şablonudur.** Karar kaydı, sohbet geçmişi ve önceki turların değerlendirmesi verilmez — cross-review dokümanın **kendi başına** yeterli olup olmadığını sınar; kaydı gören denetçi dokümanda olmayanı kayıttan tamamlar.
3. **Yedi kriter** istenir: tutarlılık · eksiklik · belirsizlik · teknik doğruluk · edge case · güvenlik · kullanıcı deneyimi.
4. **Talimat şu cümleyi taşır** (her turda, değiştirilmeden): *"Dokümanda açıkça bilinçli karar, elenen seçenek ya da kabul edilmiş risk olarak yazılmış bir seçimi, yalnız seçime katılmadığın için bulgu yapma. Böyle bir karar dokümanın kendi içinde çelişki, olgusal ya da hukuki hata doğuruyorsa yaz."* **Neden:** bu cümle olmadan aynı kararlar turdan tura geri döndü; eklendikten sonra tekrarlar kesildi ve döngü yakınsadı.
5. **Ciddiyet ölçüsü** (gerektiğinde — aşağıdaki "Ciddiyet ölçüsü" bölümü): talimat yalnız ciddi sorunları ister.
6. Çıktı yapılandırılmış olmalı: `BULGU-N: …` veya `SONUÇ: TEMİZ`.
7. Ham çıktı `Docs/CROSS_REVIEW_REPORTS/XX_CROSS_REVIEW[_RN].md` dosyasına yazılır.
8. **Çıktıyı tam oku** — her bulguyu not al.
9. **Büyük doküman — iki koşum.** Doküman (şablon hariç) **400 KB'ı** aşıyorsa her tur iki koşumla yürür ve turun sonucu ikisinin birleşimidir:
   - **(a) tek parça çağrı** — doküman ve şablon tek metinde; parçalar arası çelişkiyi yalnız bu görür;
   - **(b) parçalı kontrol koşumu** — aynı istem, bölüm sınırında parçalar, her parçada dokümanın başlık notu (sürüm notları, park blokları, yazım konvansiyonları) ve şablon; isteme tek bir parça notu eklenir: verilmeyen bölüme yapılan atıf ve orada yaşayan içeriğin görünmemesi bulgu değildir.

   Parça sınırları 1. turda kayda geçer ve sonraki turlarda değişmez; parçanın göremediği bölüme dayanan iddia Faz 2'de o bölüme karşı okunur. Ölçü, girdi kuralı (madde 2) ve bilinçli karar cümlesi (madde 4) iki koşumda aynıdır. Bağlam sınırı hatası alınmaması parçalamamak için gerekçe değildir — tek çağrı hata vermeden dikkat sınırına takılır.
   - **Eşiğin altında 1. tur ölçer:** doküman 400 KB'ın altındaysa 1. tur yine iki koşumla yürür; parçalı koşum tek parça çağrının görmediği bir bulguyu kabul ettirirse iki koşum sonraki turlarda da sürer, ettirmezse 2. turdan itibaren tek parça çağrı yeter — ölçüm ve karar karar kaydına yazılır.
   - **Tek parça girdi aracın girdi uzunluğu sınırını aşarsa** (modelin bağlam sınırı değil; hata hemen döner) (a)'nın yerine sınıra sığan **en büyük birleşimler** koşar: her parça çifti en az bir çağrıda buluşacak biçimde seçilir, seçim ve buluşmayan çiftler karar kaydına yazılır; dokümanı tek parçaya sığdırmak için kısaltmak girdi kuralını bozar.

   **Neden:** çok büyük bir doküman tek parça çağrıda saniyeler içinde `SONUÇ: TEMİZ` döndü, aynı istemle parçalar gerçek metin farkları getirdi; orta boy bir dokümanda da parçalar tek parçanın görmediği bulgular getirdi ve tek parça da parçaların göremediği bir bulguyu iki bölümü birlikte okuyarak buldu.

### Ciddiyet ölçüsü — döngü yakınsamadığında

Ölçüsüz talimat ikinci modele her turda yeni bir kenar durum buldurur; kabul edilen her kenar durum dokümana yeni bir yüzey ekler ve döngü yakınsamaz. Ciddiyet ölçüsü talimatı dört sınıfla sınırlar: **(1)** yürürlükteki mevzuata aykırılık · **(2)** kullanıcıya ya da işletmeye para kaybı veya hak kaybı doğuran kural boşluğu · **(3)** kullanıcının takılıp kaldığı, çıkışı olmayan bir akış · **(4)** dokümanın iki yerinin birbiriyle çelişmesi. Nadir kenar durumları, iyileştirme önerileri, savunmada derinlik önerileri, üslup ve ifade tercihleri bulgu yapılmaz. Yedi kriter, bulgu biçimi, girdi kuralı (madde 2) ve bilinçli karar cümlesi (madde 4) değişmez; Faz 2'nin değerlendirmesi ve hukuki kontrol aynen sürer.

**Ne zaman uygulanır:**
- **Döngü yakınsamıyorsa** — art arda iki turda kabul edilen bulgular dar kenar durumlara inmişse ve doküman kabul edilen bulgularla büyüyorsa, sonraki turdan itibaren. **Neden:** referans projede ürün gereksinimleri dokümanı ölçüsüz yirmi beş turda TEMİZ dönmedi ve üçte bir büyüdü; ölçüyle koşulan ilk tur TEMİZ döndü.
- **İlk turdan itibaren, şu dokümanlarda:** MVP Kapsamı, Kullanıcı Akışları, Arayüz Tanımları, Teknik Mimari, Veri Modeli, API Tasarımı, Entegrasyon Spesifikasyonları, Kodlama Kılavuzu, Implementation Planı ve Doğrulama Protokolü — ayrıntısı başka bir dokümanda yaşayan, kuralı başka dokümana bırakan ya da kuralı devralıp yalnız kendi mekanizma kararlarını koyan dokümanlar; onlarda kenar durum açmak iki dokümanı birlikte büyütür.
- **Mekanizma kararı koyan dokümanda okuma paragrafı:** istem tek bir okuma paragrafı ekler, sınıflar değişmez — yazılan bir mekanizmanın (bir alanın, kısıtın, silme davranışının, saklama kuralının) dokümanın kendi koyduğu bir güvenceyi sağlamaması (4)'tür; veri, para ya da kişisel verinin kaybına ya da yetkisiz kişiye açılmasına yol açması (1) ya da (2)'dir; ek koruma katmanı, ek izleme, daha güçlü araç önerisi savunmada derinliktir ve bulgu değildir.
- **Listede adı geçmeyen bir dokümanda** (ör. Proje Vizyonu, Ürün Gereksinimleri) yönetici ölçüyü kendisi açmaz; 1. turdan önce proje sahibine tek soruyla sorar.

Ölçünün hangi turdan itibaren uygulandığı **rapor başlığına** ve **karar kaydına** (gerekçesiyle) yazılır. Ölçü bir aşamanın içinde açılır ve o aşamanın dokümanlarıyla sınırlıdır; sonraki aşamada yeniden değerlendirilir. Ölçü, tur sayısı ve koşum biçimi gibi **süreç kararları** öneriyle kaydedildiyse ⚠ listesinde "süreç" başlığıyla ayrı gösterilir (`.claude/checklists/document-stage.md` §7, 6. adım).

---

## Faz 2 — Bağımsız değerlendirme

> **KRİTİK KURAL:** Her bulguya otomatik "katılıyorum" deme. **Rubber stamp yasaktır.**

Her bulgu için:

1. **Dokümanı bizzat kontrol et** — işaret edilen bölümü oku.
2. **Proje bağlamını değerlendir** — ilgili diğer dokümanları kontrol et. İkinci modelin bunlara erişimi olmadığı için bağlam kaçırmış olabilir.
3. **Karar ver:**
   - ✅ **KABUL** — haklı, düzeltme gerekli; düzeltme önerisi sun
   - ❌ **RET** — yanlış veya bağlamı kaçırıyor; **somut gerekçe zorunlu** (doküman bölümü, proje kararı — "ben böyle düşünüyorum" yetersiz)
   - ⚠️ **KISMİ** — sorun gerçek ama önerilen çözüm uygun değil; alternatif sun
4. **Kaçırdıklarını da raporla** — ikinci modelin listesiyle sınırlı kalma; okurken fark ettiklerini "Ek Bulgular" olarak ekle.
5. **Hukuki kontrol — bulgunun kaynağı.** Yasal dayanak taşıyan her bulgu resmî metnin güncel hâline karşı okunur (resmî mevzuat yayını, düzenleyici kurumun sitesi). İkinci model web araması yapabilir — koşum kalıbı aramayı kapatmaz; derleme ya da yorum sitesine dayanan iddia resmî metinle doğrulanmadan KABUL edilmez ve raporun başlığı turda hangi çağrının web araması yaptığını, bulgunun hangi kaynağa bağlandığını yazar. Kamuya açık mevzuat ve araç belgesi proje bilgisi değildir — girdi kuralını (Faz 1 madde 2) bozmaz.

**Objektivite kuralları:**
- **%100 KABUL şüphelidir.** Her zaman kendi analizini yap.
- **%100 RET de şüphelidir.** Savunmacılık, rubber stamp'in aynadaki hâlidir.
- RET gerekçesi somut referans olmalıdır.

**Alt ajanla koşarsa:** bulguyu güncel metne karşı kontrol eden doğrulayıcı güçlü modelle (`high`) açılır; yüksek bulgu başına bir, orta aynı bölümden 2–4'lü, düşük aynı bölümden 5–8'li bulgu tek doğrulayıcıya verilir; doğrulayıcı önce kendi dilim dosyasını okur, karar kaydı ona bütünüyle okutulmaz ve düzeltme birebir şartname olarak yazılıp betikle uygulanır (`audit` skill'i, "Koşum biçimi" 1. ve 2. madde).

---

## Faz 3 — Sunum

1. Rapor dosyasındaki "Bağımsız Değerlendirme" tablosunu doldur.
2. Kullanıcıya özet sun: kaç bulgu geldi, kaçı kabul/ret/kısmi, her biri için kısa açıklama ve karar.
3. Ek bulguları da sun.
4. **Hangi düzeltmelerin uygulanacağına kullanıcı karar verir.** Proje sahibinin açtığı bir mod varsa (öneriyle kayıt, toplu onay ya da ⚠ öneriyle kayıt — `INSTRUCTIONS.md` §2) bulgu kararları o modun işaretiyle kaydedilir ve tur sonunda tek listede bildirilir; sahip onayı adımı açık modlarla hizalanır, mod açıkken tur onay için durmaz.

---

## Faz 4 — Düzeltme ve tekrar

1. Onaylanan düzeltmeleri uygula, doküman versiyonunu yükselt.
2. `--round N+1` ile tekrar gönder.
3. Faz 1'den itibaren tekrarla.
4. **Çıkış koşulu:** İkinci model `SONUÇ: TEMİZ` döndüğünde döngü biter. Ciddiyet ölçüsü uygulanıyorsa TEMİZ o ölçüdedir ve rapor bunu yazar.
5. **İki koşumda çıkış (Faz 1 madde 9).** Bütün çağrıların aynı anda TEMİZ dönmesi beklenir; büyük dokümanda bu her turda başka bir yerde bulunan düşük şiddetli bir metin farkıyla engellenebilir. İki kural:
   - **Tekrar eden RET** — önceki turlarda en az iki kez gerekçeyle reddedilmiş bir bulgu aynı yer ve aynı iddiayla dönerse "tekrar eden RET" diye kaydedilir ve **turun sonucunu belirlemez**.
   - **Beşinci turdan itibaren** kabul edilen bulguların (KABUL ya da KISMİ) hepsi düşük şiddette iki yerin metin farkıysa — mevzuata aykırılık, para ya da hak kaybı, çıkışsız akış değilse — bulgular uygulanır, aynı kalıp dokümanın tamamında taranır ve **döngü o turda kapanır**; sonuç "TEMİZ — çıkış kuralıyla, N tur" diye yazılır. Bu sınıfın kalan riski aşamanın checkpoint'ine devredilir: karar kaydının açık süreç maddesine sınıfın adı ve turların örnekleriyle yazılır, checkpoint'in iç tutarlılık merceği onu dokümanın tamamında arar (`checkpoint` skill'i). Kabul edilen bulgulardan biri orta ya da yüksek şiddetteyse döngü sürer.

   **Neden:** büyük dokümanlarda kabuller turdan tura yalnız metin farkına indi ve aynı reddedilmiş iddia birkaç turda döndü; çıkış kuralı döngüyü kapattı, devredilen sınıf checkpoint'te onlarca yerde bulunup kapandı — risk gerçekti, devri zorunlu kılan budur.
6. **Orta bulgular bir sınıfta toplanıyorsa hedefli mercek.** Art arda iki turda kabul edilen orta bulgular aynı sınıftaysa (ör. güvence cümlesi ile mekanizmanın farkı) sonraki tur koşmadan önce sınıf **dokümanın tamamında** hedefli bir mercekle taranır (`audit` skill'i, "Koşum biçimi" — güvence merceği); mercek yalnız bulguların çıktığı bölgede koşarsa ikinci model sınıfı taranmayan bölgede bulmaya devam eder.

---

## Faz 5 — Etki yansıtma (ATLANAMAZ)

> İkinci model her dokümanı **izole** okur; cross-document uyumsuzlukları yakalamaz. Bu adım o boşluğu kapatır.

TEMİZ sonrası:

1. **Downstream tarama** — bu dokümanı bağımlılık olarak listeleyen dokümanlar: yapılan düzeltmeler oralarda karşılığını buldu mu?
2. **Upstream tarama** — bu dokümanın bağımlılıkları: cross-review sırasında alınan yeni kararlar kaynak dokümanları etkiliyor mu? Kalite döngüsünün bütün geri beslemeleri (audit, deep review, cross-review turları) kümeler hâlinde yeniden taranır ve kuralı değiştiren her karar **bütün aşamaların park bloklarında** karar numarasıyla aranır (`.claude/checklists/document-stage.md` §3, geri besleme ve geri işaret maddeleri; `scripts/doc-scans/term_scan.py`, `back_reference_scan.py`).
3. **Yeni alan/kural taraması** — cross-review sırasında eklenen her yeni alan, enum değeri, parametre, iş kuralı ilgili dokümanda tanımlı mı?
4. **Kaynak satırları taraması (mekanik)** — doküman bölüm sonlarında Kaynak satırı taşıyorsa: gövdede anılan her karar numarası, bulunduğu bölümün Kaynak satırında da var mı? Betikle karşılaştırılır, gözle değil (`scripts/doc-scans/source_line_check.py`). **Kapsam:** aşamanın kendi dokümanında **bütün** kararlar — önceki aşamaların kararları dahil; geri beslenen dokümanlarda bu aşamanın ve önceki aşamanın kararları; aralıklar (`K-a…K-b`) açılır. Doküman kararlarının özet tablosunu taşıyorsa (ör. mimari kararlar tablosu) maddeyi değiştiren her karar özet satırının gerekçe hücresinde de aranır — kayıt arşivlenince gerekçenin evi o hücredir.
5. **Raporlarda taşınan açık notlar** — turların "önceki turlardan açık kalanlar" listesindeki her not ya bir karar satırının etki sütununa bağlanır ya da kapanışıyla yazılır; raporda kalan not kaybolur.
6. Uyumsuzlukları hedefli düzeltmelerle kapat; her düzeltme kaydedilir.

> **Vaka:** Bir kodlama kılavuzunun cross-review'ında eklenen üç yeni alan, veri modeli dokümanında tanımlı değildi. Ne audit ne cross-review yakaladı — **etki yansıtmanın ardından çalıştırılan checkpoint** yakaladı. Kalite döngüsünün tamamı gerekli.

---

## Rapor dosya yapısı

```
Docs/CROSS_REVIEW_REPORTS/
├── XX_CROSS_REVIEW.md      # Tur 1
├── XX_CROSS_REVIEW_R2.md   # Tur 2
└── …
```

Her rapor: başlık (model ve effort, koşum biçimi — tek parça / parçalı, ölçü uygulanıyorsa hangi turdan beri, web araması yapan çağrılar, bekleme ve yeniden koşum) · ham bulgular · bağımsız değerlendirme tablosu (KABUL/RET/KISMİ/tekrar eden RET + gerekçe) · ek bulgular · kullanıcı onay checklist'i · (son turda) etki yansıtma sonucu.
