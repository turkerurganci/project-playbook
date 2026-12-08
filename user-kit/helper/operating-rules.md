# Yönetici yardımcı düzeni — işletim kuralları

**Katman:** kullanıcı düzeyi kit | **Sürüm:** v2.0.0 | **Son güncelleme:** 2026-12-08

> Bu dosya düzenin **nasıl işletileceğini** yazar; yardımcı ve ana oturum okur. Düzenin proje tarafı (ne zaman açık, merge yetkisi, doğrulama) projenin `.claude/INSTRUCTIONS.md`'sindedir (Onay ekonomisi > "Yönetici yardımcı düzeni"). Yer tutucular ve durum dosyaları: [`README.md`](README.md).

## 1. Roller

- **Ana oturum yalnız aracıdır.** Yardımcıyı tek satırlık görev metniyle açar (ortak talimatın ve görev dosyasının yolu), yardımcı dönünce durma kaydını okur, bekçi uyarılarını ve anormallikleri kullanıcıya bildirir. Merge, işçi açma ve kayıt güncelleme yardımcıdadır; ana oturum bunları yapmaz.
- **Yardımcı `question` ile durunca** ana oturum soruyu **aynı chat'te** kullanıcıya sorar, cevabı görev dosyasına yazar ve sonraki yardımcıyı **aynı chat'ten** açar. Kullanıcı istemedikçe yeni chat'e geçilmez; "yeni chat'e şunu yapıştır" mesajı verilmez.
- **Düzen kalıcıdır:** bir kez açıldıktan sonra açılışta yeniden sorulmaz. Adım bitince sıradaki adım sorulmadan başlar; ne yardımcı ne ana oturum "istersen başlatırım" diye bitirir.
- **Alt ajan arka plan ajanı açamaz:** yardımcının açtığı ajanlar (istense de) ön planda koşar; yardımcı açtığı grubun tamamı dönene kadar başka iş yapamaz. Bu yüzden grup kuralları (§4) vardır.

**Neden:** Soru ile yeni chat açmak bağlamı ve kullanıcının dikkatini böler; aynı chat'te sürünce cevap doğrudan görev dosyasına geçer. Ana oturum yardımcının işini yaparsa iki taraf aynı kaydı yazar ve kim neyi yaptı belirsizleşir.

## 2. Durulacak yerler

Yönetici düzeninde **yalnız iki yerde durulur:**

1. Kullanıcıdan cevap beklenen üç şey: **çok kritik soru**, **gösterilmemiş ⚠ kararların listesi** ve **metodoloji ya da kurulum belgesi (`00`, `CLAUDE.md`, `SETUP.md`) önerisi** — sonuncusu sade dille, "sorun ne / ne değişir" diye.
2. **Geri alınamaz işlem** (force-push, dal silme, veri kaybı, dış sisteme gönderim).

Bunların dışındaki planlar ve listeler bilgidir, soru değildir: geri alınabilir kararlar öneriyle kaydedilir ve iş durmadan sürer.

- **Yazımın ortasında doğan çok kritik soru adımı durdurmak zorunda değildir.** İşçi konunun bugünkü kuralını yazabiliyorsa yazar, soruyu ve kapısını kayda geçirir, adımı kapatır ve soruyu dönüşünde yöneticiye iletir. Bugünkü kural yazılamıyorsa — karar gerekiyorsa — işçi karar vermez: dalı push'lar, PR açmaz, soruyu dönüşüne yazar. Kayıt sorunun kapsamını aşmaz: kullanıcının kararı yalnız ona sorulan kapsamdır.
- **Cevap bekleyen soru kaybolmaz:** soru pencereyle ya da yardımcının durma kaydında/kapanış mesajında **tam metniyle** sorulur, ara metinde bırakılmaz. "Cevaba kadar varsayılan geçerli" cümlesi beklemeden devam izni değildir; varsayılanla sürmek ayrıca kayda yazılmış bir karardır.
- **Limitte düşen görev aynı kapsamla yeniden verilmez:** yardımcı işi böler (ör. bölümlere ya da parçalara) ve her parçayı ayrı işçiye verir.

**Neden:** Her plan maddesini soru yapan yönetici kullanıcıyı gereksiz yere bekletir; öte yandan ara metne bırakılan soru okunmaz ve iş varsayılanla, kimsenin onaylamadığı bir kararla ilerler.

## 3. Kullanıcı yerine karar

Kullanıcı "soru bekleme, benim yerime karar ver" dediği dönemde (görev dosyasında yazılı olmalı):

- Yardımcı soruları **kurala en uygun ve en güvenli** seçenekle karara bağlar, gerekçesini öneriyle kaydedilen kararlar dosyasına ("kullanıcı yerine karar" etiketiyle) ve günlüğe yazar, devam eder. Eskalasyon, plan düzeltmesi, geri dönüşü zor seçim, metodoloji/kurulum belgesi önerisi ve ⚠ listesi dahil.
- **Kural dışı yol seçilmez:** bekçi atlaması, doğrulamasız merge, kapsamı daraltılmış yeniden doğrulama hiçbir gerekçeyle seçenek değildir.
- **Yalnız kullanıcının fiziksel olarak verebileceği girdi** (sunucu erişimi, hesap, sır/anahtar, alan adı, sözleşme, para harcayan işlem) task'ı "kullanıcı girdisi bekliyor" (`BLOCKED (OWNER_INPUT)`) diye işaretler; bağımlı olmayan task'larla ve sonraki fazlarla devam edilir. Bütün yollar yalnız böyle bir girdiye takılırsa `question` ile durulur; `question` alanında yalnız istenen girdilerin listesi bulunur.

**Neden:** Kullanıcının yerine karar verme yetkisi, kuralın izin verdiği seçenekler arasında seçim yetkisidir; kuralı değiştirme yetkisi değildir.

## 4. Paralel task ve ajan grupları (Implementation)

- **Hazır task'lar birlikte başlar.** Bağımlılıklarının hepsi bitmiş (ana daldaki tracker'da ✓), başlamamış task'ların hepsi aynı anda, **her biri ayrı worktree'de** (`isolation: "worktree"`) başlar. Hazır listeyi yardımcı yorumlamaz, **kitin hazır task aracından** alır (kaynak ana daldaki plan ve tracker). Aracın "şimdi aynı mesajda başlat" dediği task'ların hepsi aynı mesajda açılır; her işçinin açıklamasında **tek task kimliği** bulunur (bekçi sayacı task başına tutar).
- **Boş yer ve hazır task varken** yardımcı doğrulama açmaz; önce hazır task'ları başlatır (bekçi zorlar). Merge bu sıradan muaftır.
- **Açık task sınırı makine kaynağına göre seçilir** (çekirdek, bellek; her işçinin derleme + test + veritabanı konteyneri) ve kitin ayar dosyasına yazılır. Sınır ile o an gerçekten çalışan ajan sayısı aynı şey değildir: grup beklemesi yüzünden sınırın ancak bir kısmı aktiftir; gerçek aktif ajan sayısı günlükten ölçülür ve sınır ölçüme göre ayarlanır.
- **Tek mesaj, bütün ajanlar.** O an açılabilecek bütün ajanlar — yeni işçiler, düzeltme işçileri, CI'ı yeşil PR'ların doğrulayıcıları, birleştirme işçileri — **tek mesajda** birlikte açılır. Tek bir işçi yalnız başına bir mesajda açılmaz; CI'ı yeşil PR işçiler dönene kadar doğrulamasız bekletilmez.
- **Tur sırası:** her turun başında önce hızlı kapanışlar yapılır (PASS + CI yeşil PR'ların merge'ü, çakışmasız dalların güncellenmesi — tek komutluk işler), **sonra** bütün ajanlar tek mesajda açılır. Aynı mesajda yeni task çağrıları doğrulayıcılardan **önce** yazılır: bekçi çağrıları sırayla değerlendirir ve boş yer + hazır task varken doğrulayıcıyı reddeder.
- **Bekleyen task yer tutmaz.** Başka bir PR'ın merge'ünü bekleyen task'ın başlatma işareti (`parallel/<list_id>/<task>.json`) kaldırılır, yerine bekçinin bekleme işareti (`<task>.waiting`) yazılır (içinde beklenen PR); bekçi o task'ı hazır saymaz ve yer tutmuş saymaz. Beklenen task bitince işaret kendiliğinden düşer; işçi yeniden başlatılır.
- **Numara aralıkları baştan verilir.** Paralel işçiler aynı ertelenen iş kaydı numarasını alabilir; yardımcı her işçiye ayrı bir numara aralığı verir (`@BACKLOG_ID_RANGE@`).
- **Paralel izleme bekçisi** yardımcının ajan turu dönünce seyrek aralıkla (ayar dosyasında; dakikalar mertebesinde) bakar: boşta bekleyen PR, ana dalla çakışma, PR baş commit'inin dal ucunu göstermemesi, iş kaydı numarası çakışması, ana dal CI kırmızısı, boş yer + hazır task. Sorun yoksa sessizdir ve belirteç harcamaz; yardımcı kendisi tarama betiği koşmaz. Geri bildirim gelirse satırlarının **hepsi aynı turda** giderilir (boştaki PR'a doğrulayıcı/düzeltme/birleştirme işçisi, boş yere hazır task, numara çakışmasına yeni aralık, eski baş commit'e PR'ı kapatıp yeniden açma). Yeni bir sorun türü görülürse görev dosyasına kural eklenir.
- **Aynı kaynağı farklı kullanan iki task:** iki paralel task aynı kaynağı (tablo, kayıt türü, dosya) farklı yollarla kullanıyorsa, ikincisinin doğrulama talimatına "dalı açınca ana dalı birleştir, birleşik ağaçta doğrula; 'kaynak kullanımda mı' kuralı öteki task'ın yeni kayıt türlerini de sayıyor mu bak" satırı eklenir. Metin çakışmasının olmaması davranış uyumu demek değildir.

**Neden:** Grup beklemesinde tek uzun işçi bütün merge'leri ve yeni başlangıçları bekletir; ölçümde tek işçi ayrı mesajda açılınca yeşil PR'lar yarım saatten fazla bekledi. Yalnız talimatta kalan paralellik kuralı atlanabilir; bu yüzden bekçiye bağlıdır.

## 5. İşçi süresi ve bölünme

- **Süre bütçesi.** Yardımcı grubun tamamını beklediği için grubun süresi en uzun işçininkidir. Yapım ve devam işçilerine süre bütçesi verilir (`@TIME_BUDGET_MIN@`; şablonlarda): bütçe dolunca işçi commit + push + devir notu yazar ve "BÖLÜNDÜ (süre)" döner.
- **Süreyle bölünen işçi aynı ajana mesajla sürdürülür** (SendMessage: "kaldığın yerden devam et, bütçe yeniden başlar"); yeni ajan bağlamı baştan okur ve maliyeti katlar. Mesajdan **önce** ajanın geçmiş dosyasının boyutu ölçülür; kitin ayar dosyasındaki eşiği aşıyorsa mesaj denenmez (bekçi engeller), devir notuyla yeni devam işçisi açılır.
- **Bağlamla bölünen işçi** ("BÖLÜNDÜ") her zaman yeni devam işçisiyle sürer (`templates/continue-worker.md`).
- **Devam işçisi eski worktree yolunu almaz.** Worktree'de yalıtılmış ajan başka worktree'ye erişemez. Devam ya da düzeltme işçisi kendi worktree'sinde dalı uzaktan alır ve aynı uzak dala push'lar; bölünen işçi her zaman push'lar (push'lanmamış iş kaybolur).
- **Aynı uzak dalda çalışan işçiler yerel dal adını paylaşmaz:** worktree'ler yerel dal ref'lerini paylaştığı için bir işçinin commit'i ötekinin HEAD'ini kaydırır ve öteki işçinin sonraki commit'i ilkinin değişikliklerini sessizce geri alır. Her işçi kendi yerel dalını açar (`git switch -C <dal>-<rol> origin/<dal>`) ve `git push origin HEAD:<dal>` ile push'lar.

**Neden:** Bölünen işçiyi baştan yeni ajanla sürdürmek aynı belgeleri yeniden okutur; büyük geçmişli ajana mesaj ise sınırda boşa gider. Paylaşılan yerel dal adı fark edilmeden iş kaybettirir.

## 6. Merge, birleştirme kuyruğu ve kapanış işleri

- **Merge kuyruğu.** Birden çok PASS PR birikince her merge için ayrı birleştirme işçisi açılmaz: tek bir `[kapanis]` işçisine **sıralı liste** verilir (`templates/merge-queue.md`): sıradaki dala ana dalı birleştir → yalnız kayıt belgesi çakışmasını çöz → kod çakışmasında o dalı atla → push. Yardımcı CI'ı yeşil olanı hemen merge eder.
- **Çakışmasız dal işçisiz güncellenir:** ana dal koruması "dal güncel olmalı" istiyorsa çakışmasız PR `gh pr update-branch` ile güncellenir (sunucu birleştirir, CI yeniden koşar). Yalnız çakışan dallar birleştirme işçisine gider.
- **Birleştirme sürücüsü (union) sınırlıdır:** yalnız yerel `git merge`'te etkilidir, barındırma servisinin çakışma denetimini çözmez; yalnız satır eklenen belgelere verilir, tablo hücresi ya da sayaç yerinde değişen belgelere verilmez (`.gitattributes` kuralı projededir).
- **Ortak dosyanın sonuna ekleyen PR'lar sırayla birleştirilir.** Aynı stil ya da betik dosyasının sonuna ekleyen PASS PR'lar her merge'te birbirini çakıştırır; bunların kod birleştirme işçileri paralel değil sırayla açılır (merge → sıradaki). Paralel izleme "birleştirme işçisi yok" derse sıra gerekçesi günlüğe yazılır. *Denenmemiş öneri:* stiller bileşen başına ayrı dosyada ya da ayrı bölümde tutulursa bu çakışma doğmayabilir; bu öneri uygulanıp ölçülmedi.
- **Kod çakışması olan PASS dalı** kod birleştirme işçisine gider (`templates/code-merge.md`). Çözüm yalnız ekleme ise (iki tarafın üyeleri birlikte korunur, davranış değişmez) yeniden doğrulamasız merge edilir; değilse TAM yeniden doğrulama yapılır.
- **Karar gerektirmeyen kapanış işleri betiğe verilebilir.** Doğrulanmış ve CI'ı yeşil PR'ı birleştirmek, geride kalan dalı güncellemek ve dış kesintiyle düşen koşuyu bir kez yeniden koşturmak karar gerektirmez; bu üç iş kuralı birebir uygulayan bir betiğe verilebilir. Betik **yalnız doğrulamanın onayladığı commit'i** (ya da onun üstüne yalnız barındırma servisinin temiz "ana dalı birleştir" commit'leri) birleştirir; her eylemini günlüğe yazar. FAIL, kod kırmızısı, kod çakışması ve yeniden doğrulama yardımcıda kalır. Böyle bir betik kitin parçası değildir; proje kurarsa betiği ana oturum çalıştırır ve kurulum kullanıcıya sorulur (yeni sürekli çalışan betik eklemek kullanıcı kararıdır).
- **PASS raporu yazma sırası:** böyle bir betik PASS raporunu görünce merge ettiği için doğrulayıcı PASS raporunu önce taslak adıyla yazar, kayıt commit'ini push'lar, rapora o commit'i ekler, sonra raporu asıl adına taşır (`templates/validation.md`).
- **Dış kesinti kod hatası sayılmaz:** CI kırmızısının nedeni dış servis (5xx, zaman aşımı, DNS, oran sınırı) ise kod düzeltme işçisi açılmaz; kesinti geçince yalnız düşen işler yeniden koşturulur. Koşu "failure" ama bütün işler yeşil ve kapı işi hiç oluşmamışsa ve yeniden koşturma reddediliyorsa PR kapatılıp yeniden açılır.

**Neden:** Her merge ortak kayıt belgelerini değiştirir ve biriken PR'ları yeniden çakıştırır; paralel birleştirme işçileri birbirinin çözümünü eskitir. Karar gerektirmeyen işi yardımcının grup beklemesine bağlamak yeşil PR'ları gereksiz bekletir.

## 7. Worktree ve kaynak temizliği

- **İşçi kendi açtığını siler:** her işçi ve doğrulayıcı dönüşten hemen önce kendi worktree'sindeki derleme çıktısı klasörlerini (önce link denetimi: `find <klasör> -type l` boş olmalı) ve açtığı konteynerleri adıyla siler. Toplu temizlik komutu (`prune`) yasaktır.
- **Yalnız kendi açtığını sil.** Paralel işçiler aynı makinenin geçici klasörünü paylaşır; "yalnız kendi açtığın, kendi adlı kaynakları sil; başkasının dosyasına dokunma" kuralı yapım, devam, doğrulama ve birleştirme şablonlarının **hepsinde** genel kural olarak durur. Tek bir talimatta kalan yasak sonraki işçilere geçmez.
- **Merge sonrası worktree kaldırma.** İşçi kendi worktree'sini silemez (içindedir) ve harness commit'li worktree'yi bırakır; birikenler diski doldurur. Bir task'ın PR'ı merge edilince yardımcı **aynı turda** o task'ın bütün ajan worktree'lerini kaldırır. Bu bir disk ölçümü ya da toplu tarama değil, merge adımının parçasıdır. Ölçüt — üçü de tutmalı:
  - (a) worktree içinde link yok (`find <wt> -type l` boş) — link varsa özyinelemeli silme link hedefini boşaltabilir;
  - (b) HEAD commit'i uzakta (`git branch -r --contains HEAD` boş değil ya da ana dalda);
  - (c) izlenen dosyada değişiklik yok (`git -C <wt> status --porcelain --untracked-files=no` boş; izlenmeyen derleme çıktısı ve raporlar engel değildir). **Ya da** çalışma dosyaları dizinle aynı (`git diff --quiet`) ve dizin ağacı (`git write-tree`) uzaktaki bir commit'in ağacına eşit — ajan worktree'sinin dizini eski, push'lanmış bir commit'te kalmış olabilir ve status bunu değişiklik gösterir.
  
  Tutuyorsa `git worktree remove --force --force <wt>` ve yerel dalı silinir; tutmuyorsa dokunulmaz, günlüğe bir satır yazılır. Birikmiş eski worktree'ler bir kez aynı ölçütle ucuz bir `[mekanik]` ajana temizletilir; son yarım saatte açılan worktree atlanır.
- **Yedekle kaldır.** (b) ya da (c) tutmayan worktree'nin task'ı bitmişse (PR merge edilmiş) ve worktree yeterince eskiyse (ör. 24 saat), (a) yine şarttır: önce `git status --porcelain` ve `git diff --binary HEAD` çıktıları bir yedek yama dosyasına yazılır (ilk satırda HEAD SHA ve dal adı); yedek boş değilse ve yazıldıysa worktree kaldırılır, günlüğe yedek yoluyla bir satır yazılır. Task'ı bitmemiş worktree'ye uygulanmaz.
- **Konteyner yükü.** Aynı makinede bir demo ya da deneme ortamı çalışırken işçi ve doğrulayıcı konteynerleri CPU ve bellek sınırıyla açılır (`@CONTAINER_LIMITS@`); ağır derleme ve uygulama imajı derlemesi konteynerde yapılmaz. Ortama komut göndermemek yetmez: ortak sanal makineye binen yük de ortamı düşürebilir.

**Neden:** "Dokunma" kuralı tek başına worktree'leri sonsuza dek biriktirir; ölçütsüz silme ise push'lanmamış işi ya da link hedefini yok eder. Yedek yama ikisinin arasını kapatır.

## 8. Düşme, devir ve durma kaydı

- **Kullanım sınırı ya da hesap değişikliği çalışan bütün ajanları düşürür.** Hesap değişikliği yardımcı durduktan sonra yapılır. Yardımcı oturum/servis hatasında ajanı bir kez yeniden açar; yine düşerse kaydını yazıp durur.
- **Düşme sonrası kurtarma:** sınırla düşen grubun worktree'leri kaldırılmadan önce, ölçüt (c) ile atlanan yapım worktree'sinde commit'lenmemiş iş varsa yardımcı onu geçici (WIP) commit'le o dala push'lar ve devam talimatına yeni head'i ve "derlenmemiş yarım iş" notunu yazar. Bölünmüş doğrulayıcının devir notu, tur yeniden açılırken doğrulama talimatına eklenir.
- **Durma kaydı:** yardımcı bitmeden önce durma kaydını yazar (neden, son merge, yarım işler, sıradaki adım); bekçi yazılmadan bitmeyi engeller. Yeni yardımcı kaldığı yeri barındırma servisinin durumundan bulur: açık PR = yarım task, yeniden yapılmaz. İş listesinde adım ancak PR merge edilince biter.
- **Yardımcı bağlam eşiğinde** yeni işçi açmaz; koşanları bitirir, kayıtları günceller, durur.
- **İşçi devir eşiği sert sınırdan bir tam iş adımı aşağıdadır** (`@HANDOVER_LIMIT@`): sınırda bekçi silme komutlarını engeller; eşik sert sınıra yakınsa işçi temizlik yapamadan düşer ve artığını yardımcı elle siler. Şablonlar temizliği commit + push'un hemen ardından yaptırır.

**Neden:** Düşen ajanın yarım işi yalnız çalışma ağacındaysa bir sonraki temizlikte kaybolur; durma kaydı ve barındırma servisi birlikte, yeni yardımcının hiçbir işi iki kez yapmamasını sağlar.

## 9. Talimat üretimi

- **Yer tutucu taraması:** şablondan üretilen her talimat dosyası yazıldıktan sonra, ajan açılmadan önce doldurulmamış yer tutucu için taranır — büyük/küçük harf farkı dahil (`grep -niE "@[A-Za-z_]+@" <dosya>` boş dönmeli). Boş değilse ajan açılmadan düzeltilir.
- **Metin değiştirmeyle üretimde sıra:** talimatı önceki task'ın talimatından metin değiştirerek üretirken önce uzun ve özgül değerler (commit SHA, dal adı) değiştirilir, kısa sayılar (PR numarası) sınırla (`\b`) en son değiştirilir; aksi hâlde kısa sayı değişimi aynı rakamları taşıyan SHA'yı da bozar. Üretimden sonra talimattaki SHA uzaktaki dalla karşılaştırılır.
- **Zorunlu ifade iki yerde:** bekçinin işçi görev metninde aradığı zorunlu ifade (`@REQUIRED_PHRASE@`) yalnız talimat dosyasında değil, ajana verilen **kısa görev metninde de** bulunur ("… talimatı oku ve uygula; @REQUIRED_PHRASE@ adımı dahil"). Yoksa çağrı reddedilir ve aynı mesajdaki öteki ajanlar bir tur kaybeder.
- **Açıklamadaki task adı bekçiyi yanıltmasın:** yapım işçisinin açıklamasına yazılan task adında bekçinin doğrulama işi saydığı bir sözcük geçiyorsa çağrı yanlış sınıflanır ve reddedilir; böyle task'larda açıklamaya o sözcüğü taşımayan kısa bir ad yazılır. Bu bir dolanma değildir: etiket ve model yine işin gerçek türüne uyar.
- **Sabit satırlar:** her işçi talimatı heredoc yasağı satırını, git bekçisini atlama yasağını, "yalnız kendi açtığını sil" kuralını, port kuralını ve sır bekçisinin bilinen yanlış pozitiflerini taşır (şablonlarda hazır).
- **Doğrulama talimatı bağımsızdır:** yalnız task tanımı, kabul kriterleri, ilgili kontrol listesi, referans doküman yolları (bölüm + satır aralığıyla), dal + PR, CI sonucu ve rapor yolu girer; yapım raporu, işçinin dönüş metni ve yardımcının yorumu girmez (`SubAgentIndependentValidation` skill'i, §0).

**Neden:** Doldurulmamış bir yer tutucu ya da bozulmuş bir SHA işçiyi yanlış dala, yanlış konteynere götürür ve bütün bir turu boşa harcar; bekçi reddi ise aynı mesajdaki bütün ajanları bekletir.

## 10. Ortam

- **Port:** işçiler portu task numarasından **türetmez** (türetilen portlar ayrılmış aralığa düşer); port seçmeden önce işletim sisteminin dışladığı aralıklara bakılır (Windows: `netsh int ipv4 show excludedportrange protocol=tcp`; aralıklar açılıştan açılışa değişir) ve seçilen portun hem bu aralıkların hem de `@RESERVED_PORTS@`'un dışında olduğu doğrulanır; port açılmazsa başka port denenir. Kural yapım, devam, doğrulama ve birleştirme şablonlarının hepsindedir.
- **Komut süresi:** kabuk aracının varsayılan süre sınırını aşan komutu harness arka plana alır ve ön plan beklemesi bozulur. Şablonlar derleme, test, konteyner ve git birleştirme komutlarında süre parametresini açıkça yükseltir ve uzun işleri parçalar (her parça ayrı çağrı, zincirleme yok). Yeni worktree'de ilk (soğuk) derleme uzundur; restore, build ve test ayrı komutlarla koşulur.
- **Entegrasyon testi:** entegrasyon sınıf koşusu her seferinde şablon veritabanını kurduğu için kısa komut süre sınırı onu boşa düşürür ("hiç test koşmadı"); şablonlarda entegrasyon sınıf koşusuna ayrı, uzun bir süre sınırı verilir (`@INTEGRATION_TIMEOUT_SEC@`). Pahalı bir ön derleme (ör. test fikstürünün migration paketi) yavaş makinede fikstürün kendi süre sınırını aşıyorsa her koşuda tekrarlanmaz: önbellek anahtarıyla bir kez kurulur (`@PREBUILD_CACHE_STEP@`) ve önbellek girdisi silinmez. Kalıcı çözüm fikstür süresinin yapılandırılabilir olmasıdır (projenin test altyapısında).
