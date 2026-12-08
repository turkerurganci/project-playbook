# Doküman Üretim Aşaması — İşletim Checklist'i

**Katman:** L4 (checklist) | **Playbook:** v2.0.0 | **Son güncelleme:** 2026-12-08

> **Bu neden skill değil?**
> Doküman üretimi projeden projeye en çok değişen dönemdir ve bu adımlar bir referans projede
> **fiilen böyle işletildi** — ama hiç skill'e dönüştürülmedi. Yaşanmamış bir soyutlamayı skill
> olarak dondurmak yerine, yaşananı birebir checklist olarak koyuyoruz. (Karar: yeni skill icat edilmez.)
>
> **Skill'e dönüştürme ölçütü.** `00 §C.7`'nin "bir kez gerçek projede işletildikten sonra" cümlesi iki
> okumaya açıktır (herhangi bir aşamada bir kez mi, dönemin tamamında mı). Bu not onu iki koşulla daraltır:
> (1) checklist izlenebilirlik matrisi zorunlu bir aşamada da işletilmiş olmalı (§2); (2) bir aşama
> kapanışında yapısal değişiklik — yeni adım ya da yeni madde — almamış olmalı (var olan maddenin
> genişlemesi yapısal değişiklik sayılmaz). İki koşul karşılandığında dönüşüm proje sahibine **öneri**
> olarak sunulur (§7, 5. adım); karar proje sahibinindir. Referans projede iki koşul dört aşama üst üste
> karşılandı ve proje sahibi her seferinde dönüştürmemeyi seçti — checklist liste olarak kaldı, ardından
> sorunun her aşama sonunda yeniden sorulmamasına karar verdi. Ölçüt bu notta (L4) yaşar; `00 §C.7`'ye
> taşınması önerildi, proje sahibi onaylamadı. Yeni projede: koşullar karşılandığında öneri bir kez
> sunulur; reddedilirse sonraki aşamalarda yeniden sorulmaz, proje sahibi isterse açar.

---

## Her aşamada, sırayla

### 1. Aşama açılışı

- [ ] `Docs/00_PROJECT_METHODOLOGY.md` §C.1'den bu aşamanın **rolünü** al ve o role gir
- [ ] Aşamanın **girdi dokümanlarını** tam olarak oku (00 §C.6 katman tablosu). Girdiler tek bağlama sığmıyorsa açılış onları konu planının gerektirdiği derinlikte okur ve **neyi tam, neyi tarayarak okuduğunu planın girdiler notuna yazar**; matris zorunlu aşamada satır satır okuma matrisin betikli envanteriyle karşılanır (§2)
- [ ] **Devirleri konu planına betikle eşle** — matris zorunlu olmayan aşamada tamlığın karşılığı budur: önceki kararların etki sütunundaki devirler, bütün dokümanların park satırları, önceki aşamaların gövdesindeki devir cümleleri ve devir dizinleri, devir notunun maddeleri ve açık süreç maddeleri konu planına **betikle** eşlenir; eşlenmeyen satır konu planına ★ konu olarak girer. Kurallar:
      - **Eşleme kaynağı etki sütununun betikle taranmasıdır, devir dizini değil** — dizin kapanışın anlık görüntüsüdür; eşleme etki sütununu taradıktan sonra dizinle karşılaştırır ve farkı girdiler notuna yazar
      - **Hedefin adı bütün dokümanların park bloklarında aranır** — bir karar işi hedef dokümana "bu aşamanın kararı" diye başka bir dokümanın bloğunda bırakmış olabilir
      - Yalnız doküman numarası taşıyan atfın satırı gerekçe hücresiyle birlikte okunur ve **işin adı** eşleme tablosuna yazılır
      - **Gövde cümlelerinin sayımı bugünkü metinden alınır**, dizinden değil; matris hücresinde yüzlerce kez tekrar eden tek bir değer (ör. "ekran dışı — e-posta") gövde anmalarından ayrı bir kalem sayılır
      - **Açılışın her betik sayımı onu üreten komutla birlikte** girdiler notunda durur — komutsuz sayı sonraki oturumda yeniden üretilemez

      **Neden:** devredilen iş çoğu zaman yalnız elenen bir seçeneğin gerekçesinde ya da başka bir dokümanın park satırında yaşar; dizinden ya da hedefin kendi bloklarından sayan açılış onu görmez. Eşleme §4'ün devir taramasının ilk koşumudur; workshop kapanışında devirlerin kapanışını arayarak yeniden koşar (§3)
- [ ] Aşamanın **çıktısını** ve beklenen kapsamını proje sahibiyle netleştir
- [ ] Bu aşamada **konuşulmayacak** konuları hatırla (aşama disiplini — GUARDRAILS §1)
- [ ] **Çalışma modları yeniden sorulmaz** — proje sahibinin açtığı modlar (toplu onay, ⚠ öneriyle kayıt, `docs:` PR'larında CI yeşilse merge yetkisi, yönetici yardımcı düzeni — `INSTRUCTIONS.md` §2 ve §9): projenin kalanı için açılan modlar kapatılana kadar kalıcıdır, yalnız bir aşama için açılan mod o aşamayla kapanır; açılış açık modları açık sayar ve sıradaki adıma geçer. Proje sahibi bir modu kapatmışsa (karar satırı) o mod kapalıdır
- [ ] **Devir notunu kurala karşı oku** — önceki aşamanın devir notu bir aşama kaydıdır, şablonun üstünde değildir. (1) Taşıdığı her soru proje sahibine gitmeden önce L1–L5'e karşı taranır (`INSTRUCTIONS.md` §2, "Soru açmadan önce kural katmanlarını tara"); sorunun **öncülü** de taranır — kuralda olmayan bir süreç varsayımı soru olarak sorulmaz. Cevap şablondaysa soru sorulmaz; katmanlar arasındaki ayrılık hizalama hatası olarak düzeltilir. (2) Kapısı açık her maddesi — öneri, bekletilen öğrenim, gözden geçirilecek liste — yeni aşamanın açık süreç listesine satır olarak girer; kapısı doküman döneminin ötesindeyse `Docs/DEFERRED_BACKLOG.md`'ye. **Neden:** devir notunun "seçilecek" dediği bir soru şablon taranmadan soruldu ve cevabı şablonda yazılıydı; iki maddesi yeni listeye geçmedi ve ancak çakışma taramasında bulundu
- [ ] **Şablonu tara** — çıktı dokümanının şablonu açık kararların yerini, yazım konvansiyonlarının yerini, üst dokümanlara geri besleme tablosunu ve kendi içinde istediği bölümleri ("ayrı bölümde yazılır" gibi) taşıyor mu; projenin mimari biçimine (ör. sunucuda sayfa üreten uygulama, gelen bildirim alan entegrasyon) uyuyor mu? Eksik, konu planına **plan önerisi** olarak girer — şablonun bölüm numaraları değiştirilmez (GUARDRAILS §3) — ve playbook geri bildirim kaydına satır olarak yazılır (§7, 5. adım). **Açık kararlar için hazır çözüm:** şablonun başlık notu yer gösterir — açık detay `PRODUCT_DISCOVERY_STATUS.md` §4'te kalır, sonraki dokümana talimat o dokümanın park bloğuna girer (blok yoksa açılır); açılış bunu yeniden gerekçelendirmez
- [ ] **Konu kimliği aşamaya özgü bir önek taşır** — karar kaydı dönem boyu tek dosyadır; aşamanın konu kimliği (ör. Aşama 1 `Bn-mm`, Aşama 2 `AKn-mm`, Aşama 3 `UIn-mm`) önceki aşamaların kimlikleriyle ve dokümanlardaki kimlik aileleriyle çakışmaz — aday önek repoda **betikle** taranır. Tarama şablonun getirdiği kimlikleri de kapsar (ekran, bileşen, form kimliği): şablonun önerdiği biçim var olan bir aileyle çakışıyorsa çıktı dokümanı aşamaya özgü, betikle taranmış bir kimlik alır. **Neden:** aşamaya özgü önek yoksa sonraki aşamanın planı öncekinin blok kimlikleriyle, şablonun ekran kimliği de ürün dokümanının bir geçiş ailesiyle çakışabilir

### 2. Traceability matrisi (zorunluysa)

00 §C.1 tablosunda "Traceability zorunlu: **Evet**" ise, **çıktı üretilmeden önce**:

- [ ] Kaynak dokümanlardan öğe envanteri çıkar (numaralandırılmış). **Kaynak birimi** (satır, kural ya da alt bölüm düzeyi; hangi kaynak ailesi hangi düzeyde) envanterden önce kayda geçer; envanter **betikle** çıkarılır, komutları matrisin yanında durur ve kapsama betikle denetlenir — beklenen kümeyle karşılaştırmada eksik, fazla ve yinelenen sıfır. Matris birden çok oturuma bölünüyorsa ilk oturum alt bölüm haritasını sabitler (§4)
      - **Birim kalıp dışı içeriği de sayar** — kalın numaralı paragraf, kimliksiz tablo, liste maddesi; tek kalıpla sayılan birimi her oturum genişletmek zorunda kalır. Kaynağın kendi tamlık kuralı da envantere girer (ör. sözlük gövdedeki kapalı listeleri saymalıdır)
      - **Kuralı üst dokümana yazılmış devir satırları** dokümanın kural ailesiyle karşılanır; betik kimliklerin dokümanlarda geçtiğini doğrular, geçmeyen satır tek tek girer
- [ ] **İleri izlenebilirlik:** her kaynak madde → hangi çıktıya eşlenecek?
- [ ] **Okuma derinliği** — kaynak satırı eşlenirken **satırın tamamıyla** okunur; hücre başına kesilerek okuyan oturum bunu ve okumadığını kayda yazar, sonraki oturum kesilmiş satırları örneklemle doğrular: ayrışma oranı %10'u aşarsa doğrulama bütün kümeye genişler. **Neden:** kesilmiş okuma hücrenin kesilen kısmındaki ikinci hedefi görmez; referans projede örneklemin %11'i ayrıştı
- [ ] **Geri izlenebilirlik:** her planlanan çıktı → hangi kaynaktan besleniyor?
- [ ] Eşlenmeyen kaynak madde = **GAP** → listele. GAP adayı, dayandığı kaynak bölümü **tam okunmadan** GAP diye yazılmaz; cevabı kaynakta yazılı olan aday boşluk değil hizalama hatasıdır
- [ ] Kaynağı olmayan çıktı = **gerekçesiz ekleme** → listele
- [ ] GAP'leri proje sahibine sun, **karar al**, kararları kaydet — **kararın üst dokümana yazdığı birim matrisin kümesini değiştirir:** geri besleme PR'ı kapsama betiklerini yeniden koşar ve önceki kümeyle farkın yalnız kararın yazdığı birimler olduğunu gösterir (`cmp` / `diff`); kural workshop ve yazım turunun geri beslemelerinde de geçerlidir
- [ ] Ancak bundan sonra çıktı üretimine başla — **matris çıktıdan önce kurulur, çıktı yazıldıktan sonra ona karşı okunur:** özet hücreler ("Entity", "Alan", "Ekran") workshop planına göre yazılır ve çıktının ayrıntısı geldikçe eskir; yazım turundan sonra matris çıktıya karşı bir kez yeniden okunur (§4) ve kalite döngüsünün audit'i matrisin özet hücrelerini ayrıntıya karşı okuyan bir mercek koşar (`audit` skill'i, "Koşum biçimi"). **Neden:** referans projede cross-review ve checkpoint bulgularının çoğu eskimiş matris hücrelerindendi

### 3. Workshop döngüsü (her konu için)

- [ ] Konuyu tanıt: neden bu konuyu şimdi konuşuyoruz
- [ ] **Tamlık taraması** liste hazırlanırken: konunun alanında plan tablosunda karşılığı olmayan parça var mı? Bulgular listeye girer; bloğun son konusunda tarama bloğun tamamına genişler (`INSTRUCTIONS.md` §2). **Öneri listesi önceki kararların elediği seçeneklere karşı da okunur:** konunun kaynak kararlarının gerekçe hücrelerindeki elenen seçenekler betikle toplanır; önceki bir kararın elediği seçeneği seçen madde önceki karardan ayrılan öneridir ve ⚠ ile işaretlenir
- [ ] Seçenekleri artı-eksileriyle sun — sade dille, somut sonuç üzerinden; dokümanlar ve aşamalar numarayla değil **adıyla** anılır (`INSTRUCTIONS.md` §2)
- [ ] **Kendi önerini** gerekçesiyle belirt
- [ ] Proje sahibinden karar al (onay veya farklı yön). **Sunum biçimi konu başına tek mesajdır:** alt kararlar **ayrı numaralanır**, tek soruda paketlenmez; bütün kararlar numaralı öneri listesi olarak sunulur ve proje sahibine sorulmaya devam eden gruplar ⚠ ile işaretlenir. Öneriyle kayıt yetkisi açıksa kritik olmayan soruda öneri kaydedilir, işaretlenir ve sonda tek listede bildirilir (`INSTRUCTIONS.md` §2). Birden çok öneriye verilen **tek "evet" hepsine okunmaz**; belirsiz cevap kaydedilmeden teyit edilir
- [ ] **Edge case kontrolü:** *"bu kararın yaratacağı risk veya boşluk var mı?"* Gerekçe başka bir kuralın durumuna dayanan **olgusal bir öncül** taşıyorsa ("bu sürede veri toplayan girişler kapalıdır") öncül o kuralın evinde okunur — kapı hangi koşula bağlı, her sırada tutuyor mu. Öncülün iki türü ayrıca okunur: **ürünün işlem envanteri** (teknik doküman bir aktörün bir işlemini anıyorsa işlemin varlığı akış ve ekran dokümanlarında okunur) ve **öncülün tarihi** (öncül cümle, aynı kurala sonradan dokunan kararlarla eskimiş olabilir). **Neden:** audit ve cross-review kararı görür, öncülü görmez; öncül hataları referans projede ancak çakışma taramasında bulundu
- [ ] Kararı **anında** `Docs/PRODUCT_DISCOVERY_STATUS.md`'ye yaz. **Satır biçimi:** konu · alınan karar · gerekçe · tarih · etkilediği dokümanlar (şablonun §2 notu). Gerekçe elenen **en az bir** seçeneği ve eleme gerekçesini taşır; etki sütunu hedef dokümanı **bölüm numarasıyla** yazar; hedef doküman henüz yazılmamışsa bölüm numarası yerine parantez içinde **işin adı** yazılır — `06 (iade reddi kaydının alanı)`; çıplak doküman numarası ("06 · 12") devir taramasında okunamaz. Yalnız **detay** açık kalabilir; açık detay §4'e gözlemlenebilir bir kapıyla yazılır — tarih, "sonra", "ihtiyaç olursa" kapı değildir
- [ ] **Tablo hücresinde `|` her zaman `\|` yazılır** — kod aralığında da; kaçışsız çubuk satırı böler ve etki sütununu görüntüden siler. Sütun sayısı ve kimlik tekilliği betikleri `\|`'yi sayıdan çıkarır ve sütunu sırasına göre değil **sayısına göre** okur; `$7` gibi sabit sütun numarasıyla okuyan betik bu satırlarda kayar (`scripts/doc-scans/decision_log_lint.py`)
- [ ] **Karar numarası tekildir** — numara `origin/main`'deki kaydın son numarasından devam eder. Aynı anda iki `docs:` dalı karar yazıyorsa numara aralıkları baştan ayrılır; merge'den önce çift numara taraması boş döner (`scripts/doc-scans/decision_log_lint.py`)
- [ ] **Devir yazılırken işin adı yazılır** — karar bir işi sonraki bir konuya, dokümana ya da yol haritasına bırakıyorsa işin türünü değil adını yazar ("otomasyon" değil "kimlik sağlayıcı entegrasyonu ve fatura eşleştirmesi"); adsız devri aday listesi bir kalem olarak görmez
- [ ] **Sonraki aşamaya talimat bırakan karar park edilir** — talimat doğduğu anda hedef dokümanın başındaki "Önceki aşamalardan park edilen girdiler" bloğuna kaynak karar numarasıyla yazılır; aşama içi ileri referans etki sütununda `(downstream)` olarak kalır. Park satırı talimat yazar, karar yazmaz (GUARDRAILS §1). Kurallar:
      - **Etiket ve etki sütunu iki yönlü eşleşir:** park satırının etiketi aralık değil karar listesidir ve etiketteki her kararın etki sütunu hedef dokümanı taşır; sonraki bir dokümana iş bırakan her kararın park satırı vardır ya da satır "park gerekmez" der — karşılaştırma betikle, iki yönde; betik karar hücresinde sonraki dokümanı anan kolu da çıkarır
      - **"Park gerekmez"in öncülü sınanır:** gerekçe bir kurala ya da başka bir park satırına dayanıyorsa o kural ya da satır okunur — betik sözü görünce çifti kapatmaz
      - **Satırı güncelleyen karar bütün kollarını taşır:** kararın her numaralı kolu — kalite döngüsünün düzeltmeleri dahil — satırın hedef dokümanına dokunup dokunmadığıyla tek tek okunur; "park satırı güncellendi" işareti kolların hepsini kapsamaz
- [ ] **Önceki bir kuralı daraltan ya da değiştiren karar geri işaret bırakır** — önceki satırın etki sütununa yeni karar numarası ve ilişki tipi eklenir (karar kaydında satır silinmez ve değiştirilmez; geri işaret tek istisnadır). Kurallar:
      - **Kaynak kararın park satırları da sayılır** ve hedef dokümanın park bloğunda aynı PR'da güncellenir; park satırları kaynak karar numarasıyla **bütün aşamaların bloklarında** aranır, yalnız aşamanın kendi bloklarında değil — kalite döngüsünün kararları dahil
      - **Denetim adım sonu betiğine girer:** adaylar `scripts/doc-scans/back_reference_scan.py` ile bulunur (aday çift çıkarır; her aday okunur, yanlış pozitif elenir). Hükmedilmiş çiftler bir hüküm dosyasında tutulur, betik onları yeniden aday saymaz; yeni karar satırı eski bir kararı anıyorsa betik kayıt anında koşulur
      - **Çakışma taraması ikinci geçişi `--all` ile koşar** — ilişki sözcüğü penceresi "X'in lafzını daraltır / tamamlar" kalıplarını kaçırır; `--all` eski karara yapılan her anmayı aday sayar

      **Neden:** iz taşımayan eski satır sonraki yazımda yanlış okunur; kural yazılıyken elle uygulandığında atlandı ve çakışma taraması onlarca eksik geri işaret buldu
- [ ] **Önceki aşamanın dokümanına dokunan karar o dokümana aynı PR'da geri beslenir** — workshop'ta ya da yazımda bulunan boşluğun kararı bir karar satırıdır; karar üst dokümana aynı PR'da **sürüm artışıyla** yazılır ve çıktı dokümanının geri besleme tablosuna satır girer. Üst dokümanın ✓ durumu korunur, onayı ve kalite döngüsü yeniden açılmaz; çıktı dokümanının etki yansıtması (cross-review Faz 5) üst dokümanı yeniden tarar. **Okunuş geri beslemesi kayıt anında yazılır:** üst dokümanın iki okumaya açık bir cümlesinin okunuşunu kaydeden karar satırı aynı anda geri beslemeyi ya da "gerekmez" gerekçesini taşır. Geri besleme PR'ı iki betik koşar:
      - **(1) Kuralın bütün yüzleri** — kararın genişlettiği ya da daralttığı kuralın anahtar terimleri üst dokümanlarda aranır (`scripts/doc-scans/term_scan.py`), her eşleşme ya güncellenir ya gerekçesiyle elenir. Terim listesi kuralın **adını** değil **nesnesini ve işlemini** de taşır ("kalemi seçer", "onay bölümü"); ses değişimine uğrayan gövdeleri iki biçimiyle (kayıt / kayd-), fiilleri çekimli biçimleriyle taşır ve terimleri değişen kuralın bölümündeki kapalı liste ve sayım cümlelerinden de türetir. Terimle bulunsun bulunmasın ayrıca okunur: kuralın başka bir işlemdeki eşi, sözlük terimleri, zaman satırları, bildirim içerik listeleri, izlenebilirlik matrisinin özet hücreleri ve geri beslenen satırların Kaynak hücrelerindeki üst doküman atıfları (kuralın evi). Karar bir kaydın sınıfını değiştiriyorsa o sınıfı ölçüt alan kapalı listeler sınıfın adıyla aranır; bir kapalı liste "değişmedi" diye elenmeden önce kararın listesiyle öğe öğe karşılaştırılır. Her geri besleme adımı taramasının paragrafını — terimler, eşleşme sayısı, elenenler ve gerekçesi — geri besleme tablosunun yanına yazar
      - **(2) Kaynak satırları** — gövdede anılan her karar numarası bulunduğu bölümün Kaynak satırıyla karşılaştırılır (`scripts/doc-scans/source_line_check.py`; cross-review Faz 5 madde 4); doküman kararlarının özet tablosunu taşıyorsa maddeyi değiştiren her karar özet satırının gerekçe hücresinde de aranır

      **Neden:** kural tek yerde değişip öteki yüzlerinde eski hâlinde kalır; referans projede cross-review TEMİZ döndükten sonra checkpoint her aşamada onlarca yansıma kaçağı buldu — terim kuralın adını aradı nesnesini aramadı, ünsüz değişimi eşleşmeyi kaçırdı, kuralın evi güncellenmedi
- [ ] **Müşteriye (işletmeye, operatöre) elle yapılacak yeni bir iş yükleyen karar** onun bütçe ve zaman kısıtıyla birlikte okunur — ürün dokümanında bir elle iş bütçesi varsa karar ona karşı sayılır, tavanı aşacaksa bütçe kararıyla birlikte yeniden açılır. Kural sonraki aşamaların workshop ve yazımında doğan her "şunu da elle işaretlesin" önerisine uygulanır
- [ ] Kararın etki sütunu **taslağı yazılmış** bir doküman bölümünü taşıyorsa satıra `(taslak güncellenecek)` işaretini koy — işaret satırın taşıdığı taslağı yazılmış **her** bölümü kapsar. Güncelleme küçükse aynı bloğun `docs:` PR'ında yapılır; inkremental düzeltmeyi aşan hacim yazım turuna kalır (§4). Güncellenince işaret `(taslak güncellendi — vX.Y)` olur
- [ ] **Bloğun son konusu kapanırken** bloğun bütün karar satırlarını taslağı yazılmış bölümlerle karşılaştır: etki sütunu böyle bir bölümü taşıyıp işaret taşımayan her satır — ya da işareti o bölümü kapsamayan satır — bir **işaret kaçağıdır** ve blok kaçak kapanmadan ✓ olmaz. İşaretli satırı arayan kapanış hiç işaretlenmemiş satırı görmez
- [ ] **Blok kapanışında devirler kapatılır** — önceki kararların bu bloğun konularına bıraktığı her iş bu blokta karara bağlandı mı? Devralan konu yalnız biçimi kurup değeri yazmadıysa devir **açıktır**. Kapanış taraması devrin varlığını değil **kapanışını** arar
- [ ] **Blok planının "Hedef doküman" sütunu** blok kapanışında bloğun etki sütunlarının birleşimine **betikle** hizalanır — sütun sonraki blokların taslak kapısını belirler ve hizasız sütun yazımı yanlış zamanda başlatır. **Plan yazılırken** değer ya da kural üreten konunun hedefi kuralın evini (üst doküman) da sayar ve **geri besleme beklenen konu işaretlenir** — kapalı listenin değerleri ürün dokümanının gövdesinde yaşar; hedefi yalnız çıktı dokümanını sayan konu geri beslemeyi ve matrisin kümesinin değişmesini planlamaz
- [ ] Sonraki konuya geç (cevapsız soru bırakma)
- [ ] Oturum `docs:` PR'ıyla kapanır; PR'ın içeriğine Güncel Durum bloğu, karar kaydının sürüm başlığı ve blok durum tablosu girer (`INSTRUCTIONS.md` §7). Güncel Durum güncellenirken önceki adımın paragrafı hafıza arşivine taşınır — blok şişmez

### 4. Doküman yazımı

- [ ] **Ayrı oturum, kayıt girdisi** — yazım workshop'tan ayrı bir oturumda yapılır; girdi karar kaydı, doküman şablonu, 00 §C.6'nın ilgili katmanı ve varsa üst dokümandır, workshop'un sohbet geçmişi değil. Yazım kaydın yeterlilik testidir: kayıtta olmayan bir şey gerekiyorsa uydurulmaz, boşluk olarak tek mesajlık öneri listesiyle karara bağlanır (`INSTRUCTIONS.md` §2). **Kararın özeti karar değildir:** konu planının, değer kümesinin ya da bir kararın kendi envanterinin özeti alan yazılırken kaynağın ve sonraki kararların istisnalarına karşı okunur; özetin kaynaktan geniş ya da dar yazıldığı yer bir karar satırıyla hizalanır
- [ ] **Ne zaman ve hangi sırayla** — bir bölümü besleyen blokların tamamı kapandığında o bölümün taslağı yazılabilir; aşamanın bütün blokları kapandıktan sonra **tek bir yazım turu** koşar: önceki taslakların bekleyen işaret güncellemeleri ve yazılmamış bölümlerin ilk yazımı birlikte. Sıra sabittir: **yazım turu → özet ↔ ayrıntı taraması → kalite döngüsü → kapanış adımları** (§7). Kalite döngüsü taslakta koşmaz — yarım belgeyi incelemek bulguları boşa harcar
- [ ] **Tek bağlamda yaz** — yazım oturumunda çok ajanlı geniş tarama açılmaz; mekanik kontroller betikle yapılır (karar atıfları kayıtta var mı, etki sütunundaki her bölüm atfı karşılık buluyor mu, belirsiz ifade var mı). Çok mercekli denetim kalite döngüsünün işidir (`audit` skill'i, "Koşum biçimi"). **Neden:** yazım oturumunda açılan çok ajanlı bir tarama oturum limitini doldurdu ve karşı doğrulama hiç koşamadı
- [ ] **Anlamsal tarama** — taslağı yazılmış bölümler kaydın **tamamına** karşı okunur, yalnız etki sütunu o bölümü gösteren satırlara değil; etki sütununa yazılmamış dokunuşları mekanik tarama göremez. Bulunan kararın etki sütununa `XX §N (taslak güncellendi — vX.Y)` eklenir
- [ ] **Devir taraması** — kayıtta bu dokümana ya da bölüme devredilmiş her işin (`(downstream)` parçaları, "…'nın işidir" cümleleri, park satırları) burada karşılık bulduğu kontrol edilir; devralınan iş adsızsa adı karara bağlanır (§3). Tarama önceki dokümanların **gövdesinde** bu dokümanı anan cümleleri de okur — bugünkü metinden betikle çıkarır, devir dizini yalnız karşılaştırma için okunur. Matris zorunlu olmayan aşamada taramanın ilk koşumu açılışın eşlemesidir (§1)
- [ ] **Kural ayrıntısı evinde kalır** — bir doküman başka bir dokümanın kuralına dayandığında ayrıntıyı kopyalamaz, kurala bölüm numarasıyla işaret eder. Özellikle vizyon ve kapsam dokümanları kuralı taşımaz, işaret eder. **Neden:** vizyon dokümanına kopyalanan kural ayrıntısı cross-review'un sonraki turlarındaki bulguların çoğunu doğurdu; ayrıntı evine bırakılınca yüzey küçüldü
- [ ] Header'ı doldur: **Versiyon** + **Bağımlılıklar** + **Son güncelleme** — bağımlılıklar `00 §C.1`'in o aşama için yazdığı girdilerle tutarlıdır
- [ ] Konvansiyonları/ortak kararları **önce** yaz, detayları sonra — satır kimliği, atıf biçimi (önsüz `§`'in okunuşu) ve aktör listesi dahil; şablonun başlık notundaki "Yazım konvansiyonları" yeri bunun içindir
      *(Ortak konvansiyonlar baştan sabitlenirse detaylar hem hızlı hem tutarlı yazılır.)*
- [ ] **Yazım birden çok oturuma bölünüyorsa** ilk oturum **alt bölüm haritasını** sabitler; henüz yazılmamış bir bölüme bağlanan hücre geçici olarak hedef alt bölümü taşır ve o bölümü yazan oturum hücreyi aynı PR'da satır numarasına çevirir. Haritayı değiştirmek zorunda kalan oturum tabloyu ve ona atıf yapan satırları aynı PR'da günceller.
      - **Oturum tahmini gözlenen yükten kurulur:** planın tahmini dokümanın birim sayısına (entity, ekran, alt bölüm) ve önceki oturumların gözlenen yüküne göre yazılır, bölüm gruplamasına göre değil; ilk oturumun haritası bir oturumu ağır gösteriyorsa yönetici onu **limitte düşmeden önce** böler ve bölünme karar satırıyla haritaya işlenir. Yük birimi doküman türüne bağlıdır (tablo ağırlıklı dokümanda oturum başına daha az bayt sığar); sabit bir bayt eşiği ikisini birlikte ölçmez
      - **Limitte düşen oturum aynı kapsamla yeniden koşulmaz:** oturum bölünür, bölünme haritaya işlenir ve yarım kalan denemenin çalışma ağacı yeni denemeye taşınmadan önce okunur
      - **Yazım ortasında doğan çok kritik soru**, bugünkü kural yazılabiliyorsa adımı durdurmaz: soru kayda geçer, adım kapanır, soru proje sahibine görünür yoldan sorulur (`INSTRUCTIONS.md` §2)
- [ ] Özet tabloları ile detay bölümlerini **eşzamanlı** güncelle — kalite döngüsünün ve kapanış adımlarının düzeltmeleri dahil: bir maddeyi değiştiren her düzeltme, o maddeyi ve ekran ya da bölüm kimliğini anan özet yerleri (genel kural, kapalı liste, geçiş satırı, matris hâli, "tek fark" cümlesi) **betikle bulur** ve aynı PR'da okur. Düzeltmenin andığı hedefler de (iç atıfın gösterdiği satır, sürüm damgası) aynı ölçüyle denetlenir. **Sürüm notunun ve dipnotun bölüm listesi** değişen bölümlerden (`git diff`) betikle üretilir ya da onunla karşılaştırılır. **Kapalı liste ve sayı taşıyan cümle her oturumun bitişinde yeniden sayılır** ("on üç yer", "n uç") — sonraki oturumların kararları listeye yer ekler ve listeyi güncelleyen mekanik adım yoktur
- [ ] **Yazım turunun son oturumu bitince, kalite döngüsünden önce özet ↔ ayrıntı taraması koşar** — betik dokümandaki her özet yerini bulur (matris hücreleri, envanter tabloları, kapalı listeler, başlık notu, ölçüt ve kıyas tablolarının sonuç cümleleri); orta model bir ajan her birini ayrıntısına karşı okur; izlenebilirlik matrisi ya da başka bir kaynak eşleme tablosu varsa çıktıya karşı bir kez yeniden okunur; farklar aynı PR'da düzeltilir ve kalite döngüsünün audit'i bu PR merge edilmeden başlamaz. **Neden:** referans projede bu tarama denetimden önce onlarca fark buldu; kıyas tablosunun sonuç cümlesi uygulama bölümünün sonradan değişen kararıyla çelişiyordu ve audit, deep review ve beş cross-review turu görmedi
- [ ] Belirsiz ifade kullanma ("muhtemelen", "gereksinime göre belirlenecek")
- [ ] Ölü placeholder bırakma — "sonra doldurulacak" satırı bir kapıya bağlı değilse yazma

### 5. Doküman Tamamlama Protokolü (00 §C.4)

`✓ Tamamlandı` işaretinden **önce**:

- [ ] **Çapraz referans doğrulaması** — başka dokümandan alınan her enum/sayı/kural/terim kaynakla birebir mi? Kaynak referansı yazıldı mı?
- [ ] **İç tutarlılık** — özet tablolar ile detay bölümler çelişiyor mu?
- [ ] **Bağımlılık taraması** — header'daki her bağımlılık dokümanı hedefli tarandı mı? Orada tanımlı olup burada farklı/eksik kalan kural var mı?

### 6. Kalite döngüsü (00 §C.5)

- [ ] **Birim ve sıra** — birim dokümandır, bölüm değil. Aşamanın birden çok çıktısı varsa döngü üst dokümandan başlayarak doküman başına **bir kez** koşar; bir doküman TEMİZ olmadan sonrakine geçilmez — üst dokümanın etki yansıtması alt dokümana dokunabilir
- [ ] **Koşum biçimi** — audit ve deep review dokümanı yazan bağlamda koşmaz; mercekler paralel, bulgular karşı-doğrulamalı (`audit` skill'i, "Koşum biçimi"). Cross-review'ın girdisi yalnız doküman ve şablonudur (`cross-review` skill'i, Faz 1)
- [ ] `/audit XX` — envanter bazlı sistematik denetim; sayılar tutuyor mu?
- [ ] Audit bulgularını uygula
- [ ] `/deep-review XX` — 8 katman
- [ ] Deep review bulgularını uygula
- [ ] `/cross-review Docs/XX_....md` — TEMİZ olana kadar tur tekrarla; döngü yakınsamıyorsa ciddiyet ölçüsü ve çıkış kuralı (`cross-review` skill'i)
- [ ] **Etki yansıtma** (cross-review Faz 5) — downstream + upstream + yeni alan taraması. Ek kurallar:
      - **Gövde cümleleri karar numarasından bağımsız taranır** — kalite döngüsünün düzeltmesi gövdeye karar satırı olmadan kural ve devir yazabilir; sonraki dokümana iş bırakan her cümle ("…işidir", "…devri") için bir karar satırı ve hedefte bir park satırı aranır
      - **Park etiketi ↔ etki sütunu betiği iki yönlüdür ve metni okur:** doküman numarası etki hücresinde parça başı kalıbıyla aranır, "10, 11, 12" gibi madde listeleri dışlanır
      - **Yayın/kurulum kılavuzunu (`DEPLOY_RUNBOOK`) gösteren kararın her kurulum işi** — izin, yetki, ayar, saklanan değer — runbook'un aşama bloğundaki işin **metniyle** yan yana okunur; betik kararın bloğun etiketinde anılmasına değil işin metnine bakar
      - Anahtar terim taraması terimleri değişen kuralın bölümündeki kapalı liste ve sayım cümlelerinden de türetir (§3)
- [ ] `/checkpoint` — aşama geçiş taraması; doküman başına değil, aşama kapanışında çakışma taramasından sonra koşar (§7, 4. adım)

### 7. Aşama kapanışı

Kapanış altı adımla ve **bu sırayla** yürür; hiçbir adım atlanmaz, her adımın girdisi bir öncekinin çıktısıdır. Her adım kendi `docs:` PR'ıyla kapanır.

- [ ] **1. Yazım turu** (§4)
- [ ] **2. Kalite döngüsü** (§6)
- [ ] **3. Çakışma taraması** — karar kaydının açık detayları (§4) dokümanların açık kalem listeleriyle **betikle** karşılaştırılır: aynı açık iki yerde durmaz; her açık satır gözlemlenebilir bir kapı taşır; vadesi geçmiş açık adıyla listelenir. Dokümanın şablonunda açık kararlar bölümü yoksa açık kalem karar kaydının §4'ünde kalır ve devir notuna yazılır. Kapısı olmayan süreç maddesi de (ör. gözden geçirilecek ⚠ listesi) burada kapı alır.
      - **Park satırları da taranır:** önceki aşamaların park satırları, kaynak kararlarını sonradan değiştiren kararlara karşı okunur — tarama ilişki sözcüğüne değil kaynak karar numarasının sonraki satırlarda geçmesine dayanır (`back_reference_scan.py --all`) ve her eşleşme okunur
      - **Karar kaydının bölümü de denetlenir:** aşamanın kalite döngüsü ve kapanış maddeleri karar kaydında aşamanın kendi bölümüne yazılmış olmalıdır — kopyalayarak çalışan ajan maddeyi önceki aşamanın bölümüne yazar (`decision_log_lint.py --section-check`)

      Rapor: `Docs/CHECKPOINT_REPORTS/PHASE<N>_CONFLICT_SCAN.md`
- [ ] **4. Checkpoint** — `/checkpoint`; rapor `Docs/CHECKPOINT_REPORTS/CP<NN>_….md`
- [ ] **5. Öğrenim terfisi** (00 §K) — bu adım atlanamaz. Aşama boyunca kayda düşen adaylar ve hafızadaki süreç kuralları tek dizinde toplanır; her biri için sonuç yazılır:
      - Tek seferlik gözlem → raporda kalır
      - Tekrarlanacak desen → `00_PROJECT_METHODOLOGY.md` §N **önerisi** — `00` proje sahibinin onayıyla değişir; onaylanmayan desen aşamanın öğrenim terfisi raporunda kalır
      - İhlali önleyen kural → **terfi et** (L1–L5, hedef dosya belirtilerek); L3–L5 hedefliler aynı PR'da uygulanır, `00`, `CLAUDE.md` ve `SETUP.md` hedefliler önerilen metinleriyle proje sahibinin onayına sunulur (GUARDRAILS §2). Öneri raporda tam metniyle durur ve proje sahibine **ayrıca sade dille** yazılır: teknik terim ve karar numarası taşımadan, "sorun ne / ne değişir" bir-iki cümle. Birden çok öneri varsa **her biri ayrı numaralı soru** olur ve seçeneklerin yönü açık yazılır; tek bir "evet" birden çok öneriye okunmaz (`INSTRUCTIONS.md` §2)
      - **Karar kaydında yaşayan süreç kararları** da aday sayılır: aşamanın kayıtları kapanınca otoriterliği biter; kural L1–L5'te değilse sonraki aşama onu bilmez
      - **Bu checklist'in skill'e dönüşmesi** bu adımda değerlendirilir — ölçüt dosyanın başındaki nottadır

      **Playbook'a geri akış:** sonucu playbook'tan gelen bir dosyaya dokunan — ya da dokunması gereken — her öğrenim, uygulansın uygulanmasın, projenin playbook geri bildirim kaydına (`Docs/PLAYBOOK_FEEDBACK.md`) satır olarak da girer; proje sahibinin reddettiği öneri de kararıyla birlikte girer. Kayıt proje tamamlandıktan sonra proje sahibince gönderilir (`00 §K`).
      Rapor: `Docs/CHECKPOINT_REPORTS/PHASE<N>_LEARNING_PROMOTION.md`
- [ ] **6. Arşiv işareti ve devir** — sorulmadan kaydedilmiş ⚠ kararların listesi proje sahibine bu adımdan **önce** tek listede gösterilir (`INSTRUCTIONS.md` §2); **liste elle tutulmaz, konu hücresi ⚠ taşıyan karar satırlarıyla betikle eşitlenir** (`decision_log_lint.py --warn-list`) — her adımın kapanışı eşitlemeyi koşar ve fark yazılır. Süreç kararları (ölçü, tur sayısı, koşum biçimi) listede "süreç" başlığıyla ayrı gösterilir. Ardından doküman durumu tablosunda `✓ Tamamlandı`, versiyon ve "son güncelleme" alanları, karar kaydında **aşamanın kayıtlarının** salt okunur işareti ve bir sonraki aşamanın girdi bağımlılıklarının kontrolü; devir dizini (`## Aşama N+1'e devir`) yazılır.
      - **Karar kaydı dosyası dönem boyu tektir** (`00 §B`, §G.1): sonraki aşama aynı dosyada numarayı sürdürür; dosyanın tamamı yalnız doküman döneminin **son aşamasının kapanışında** arşivlenir
      - **Dönem geçişinde** (son aşamanın kapanışı) `Docs/IMPLEMENTATION_STATUS.md` boş şablondan, `11`'in faz ve task listesiyle doldurulur; task sayısı elle değil betikle sayılır ve `11` ile eşlenir. Bundan sonra durum sorusunun kaynağı o dosyadır (`00 §G.1`)
- [ ] `/handoff` ile oturumu kapat — doküman döneminde kapanışın taşıyıcısı adımın `docs:` PR'ıdır (`handoff` skill'i)

---

## Aşama-spesifik hatırlatmalar

| Aşama | Sık kaçan nokta |
|---|---|
| Product Discovery | "MVP'de yok" kararları da **gerekçesiyle** kaydedilir; kapsam dışı bırakma bilinçli bir karardır; vizyon dokümanı kurala işaret eder, kuralın ayrıntısını taşımaz (§4) |
| Kullanıcı akışları | Durum makinesi (state) tanımları **arayüz tasarımından önce** netleşmeli; bildirim haritası akışlardan ayrı bir tabloda özetlenmeli; hata akışları happy path kadar detaylı |
| UI/UX | Ortak bileşen kütüphanesi **erken** tanımlanmalı; ekran navigasyon haritası ekran tanımlarından **önce**; {ekran × rol × durum} matrisi eksik varyantları yakalar; yönetim ekranları ikincil endişe sayılmaz — envanterde, navigasyonda, matriste ve form envanterinde müşteri tarafıyla aynı derinlikte yazılır (referans projede ekranların yarısına yakını yönetim paneliydi) |
| Teknik mimari | "MVP olarak düşünme, sonrası için de düşün" — sonradan düzeltilmesi çok pahalı kararları (olay kaybı, denetim izi) baştan doğru kur. **Kısıt soruları** (maliyet tavanı, barındırma biçimi, kurulumu ve arızayı üstlenecek kişinin yetkinliği, yığın) açılışta belirlenir ve workshop'un ilk konusundan **önce** çok kritik soru olarak sorulur, öncülleri kural katmanlarına karşı taranarak; cevaplar şablonun kısıtlar tablosuna yazılır. **Güvence cümlesi** ("kaybolmaz", "tek işlenir", "silinemez", "en geç bir dakika") onu sağlayan mekanizmayla — bileşen, ayar, sıra, arıza hâli — birlikte yazılır, sağlanmayan kısmı kalan risk olarak adıyla; kalite döngüsünde güvence merceği dokümanın tamamında bir kez koşar (`audit` skill'i, "Koşum biçimi") |
| Veri modeli | Enum'lar kaynak dokümandan **birebir**, şablondan kopyalanmaz — kapalı listeler ürün dokümanının gövdesinde, teknik listeler mimari dokümanında da yaşayabilir; silme/saklama stratejisi erken; eşzamanlılık kontrolü baştan; denormalizasyon kararı "nerede güncellenir, tutarsızlık riski ne?" ile birlikte alınır |
| API tasarımı | Konvansiyonlar (URL, zarf, auth, sayfalama, hata) endpoint'lerden **önce** sabitlenir; durum × rol iş mantığını sunucuda tutup istemciye "yapılabilir aksiyonlar" göndermek istemci karmaşıklığını azaltır; proje sayfaları sunucuda üretiyorsa şablonun okunuşu başlık notunda yazılır |
| Entegrasyon spec | Alan eşlemesi yazılırken veri modeli **açık tutulur**, her alan adı kontrol edilir; "ücretsiz seçenek MVP'ye yeter mi?" sorusu **önce** sorulur; bu doküman doğası gereği yeni endpoint ihtiyacı doğurur — API dokümanına geri yazım beklenir; e-posta ve bildirim metinleri bu dokümanın işidir |
| Kodlama kılavuzu | En çok tur alan dokümandır (hem çok dokümanla tutarlılık hem implementasyon-düzeyi detay); burada eklenen her yeni alan **veri modelinde** tanımlı mı diye kontrol edilmeli |
| Implementation planı | Her task'ta **test beklentisi** alanı olmalı; ara task ihtiyacında `TXXa`/`TXXb` ile faz aralığı bozulmaz; henüz yazılmamış dokümana verilen referans **forward pointer** olarak açıkça işaretlenir (eksik bağımlılık değildir) |
| Doğrulama protokolü | Kapsam MVP kapsamıyla **birebir** hizalı olmalı; MVP'de olmayan özellik doğrulama kriteri olamaz, MVP'de olan çıkarılamaz |
