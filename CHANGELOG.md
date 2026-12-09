# Playbook Changelog

Bu template kendi sürümünü taşır. Yeni projelerdeki öğrenimler buraya geri akar (00 §K).

**Sürümleme:**
- **Major** — süreç şeklinin değişmesi (aşama ekleme/çıkarma, kapı kaldırma)
- **Minor** — yeni kural, yeni savunma katmanı, yeni skill
- **Patch** — düzeltme, netleştirme, şablon iyileştirmesi

---

## v2.0.1 — 2026-12-09

- **Light sürüme işaret** (`00 §A.2`, README): daha az duraklı akış bu template'in bir modu değil, ayrı bir repodur — Project Playbook Light v1.0.0, bu template'in v2.0.0'ından çıkarıldı. Hangisinin kullanılacağı proje sahibinin tercihidir; bu template'te "hafif mod" yine yoktur.
- `actions/checkout` v4 → v7 (Dependabot, #6).

---

## v2.0.0 — 2026-12-08

**Kaynak: Shopfolio referans projesi.** Playbook v1.1.0'dan kurulan proje doküman döneminin on aşamasını ve implementation fazlarını bu template'le yürüttü; `PLAYBOOK_FEEDBACK.md` kaydında 280 satır birikti; yönetici düzeninin aday listesindeki maddeler de eklendi. Satırlar 142 derse birleştirildi, proje sahibi her derse karar verdi ve karar listesi altı tur bağımsız doğrulamadan geçti. **139 ders** bu sürüme işlendi, on bir temada. Üç ders gitmedi: biri eskidi (sahibin açtığı mod ve yetkilerin yalnız o aşamada geçerli olması; sonraki bir kararla modlar kalıcı oldu), ikisini proje sahibi göndermemeyi seçti (yük altında tam entegrasyon koşusunu işçiden çıkarma; arka planda anormal durum bildiren bekçi). Ölçülmeden kalan iki deneme (devam işçisine hazır ön paket; biçim denetimini yalnız değişen dosyada koşma) de gitmedi. Proje adı, kişi adı, karar ve task numaraları, makine yolları ve tarihli anlatılar şablona girmedi; "neden" bilgisi genel gerekçe cümlesiyle yazıldı. Kaynak izi yalnız bu girdidedir.

**Öne çıkanlar, tema tema:**
1. **Doküman aşamaları, workshop ve kararlar (24 ders):** alt kararlar ayrı numaralanır, kritik olmayan sorular önerilerle kaydedilir ve ⚠ listesi sonda tek seferde gösterilir; soru açmadan önce kural katmanları taranır. Taslağı etkileyen karar işaret taşır, daraltan karar eski satıra geri işaret bırakır; devir adıyla yazılır, kapanışı aranır. Güncel Durum her adım PR'ında güncellenir, eski paragraf hafıza arşivine (`MEMORY_ARCHIVE.md`) taşınır. Aşama dersleri metodolojiye desen olarak terfi eder (`00 §N.0`).
2. **Doküman şablonları (13):** şablonlara yazım konvansiyonları, geri besleme tablosu, kimlik biçimleri, okuma düzeni ve boyut hedefi; sunucuda sayfa üreten mimari ve eksik bölümler (yönetim ekranları, bildirim metinleri) için yer.
3. **İnceleme ve tarama betikleri (9):** cross-review'da ciddiyet ölçüsü ve çıkış koşulu, ikinci modelin sırası (birincil, sağlık çağrısını geçen yedek; tur bölünmez), büyük dokümanda iki koşum; mercekler dar dilim ve dalgalarla. Yeni `scripts/doc-scans/`: karar kaydı denetimi, geri işaret, Kaynak satırı ve Türkçe harf katlamalı terim taraması.
4. **Task yapımı, öz denetim ve faz kapısı (14):** bitiş kapısına **öz denetim** maddesi (yapımcı kendi farkını kabul kriterleri ve kontrol listesiyle denetler); dış girdiye bağlı task bekler, kapıyı bloklamaz; belge–kod eşitlik task'ında fark ertelenmez; büyük faz kapısı parçalara bölünür.
5. **Doğrulama (10):** sabit hüküm biçimi ve bulgu dosyası; doğrulayıcı kaynak kararı yeniden açmaz; efor task türüne göre; kriter **uygulamada denenir** (`12` P9). Task doğrulamasındaki "repo hafızası" kapısı kalktı: hafızayı faz kapısı kaydı günceller (bkz. aşağıda).
6. **Paralel task, yönetici düzeni ve alt ajanlar (20):** opsiyonel **yönetici yardımcı düzeni** — ana oturum aracıdır, yöneticilik ayrı bir alt ajandadır; bağımlılığı bitmiş task'lar ayrı worktree'lerde birlikte başlar; numara aralıkları, bekleme işareti, durma kaydı, alt ajan modeli ve efor kuralı, bağlam sınırı ve devir.
7. **Git, PR ve CI (10):** PR hedefi her zaman ana dal; sessizlik yeşil değildir; CI kırmızısı önce dış kesinti mi diye sınıflanır; bağımlılıklar sabitlenir (yeni `scripts/ci/`, imaj sabitleme denetimi, `dependabot.yml`); task PR'ları ortak satırlara yazmaz, olaylar `STATUS_CHANGELOG.d/` ve `DEFERRED_BACKLOG.d/` parçalarına gider.
8. **Hook ve bekçiler (9):** git bekçisi ortam değişkeni, hook yolu ya da bayrakla atlatılamaz; pre-push kırmızı dalda düzeltme push'una izin verir; sır bekçisi düz metni sır sanmaz ve yığına özgü istisnaları adıyla açılır (`PB_STACK_CARVEOUTS`); bekçi sınamaları (`test-pre-commit.sh`, `test-pre-push.sh`).
9. **Test, tarayıcı testi ve demo (17):** her faz kapısından önce boş kurulumdan **uçtan uca demo** (kaydı `DEMO_E2E_FX.md`); **ana akışın tarayıcı testi CI'da bloklayıcıdır** (yeni `e2e-main` işi, `E2E_MAIN_CMD`; katman kurulana kadar yalnız bu anahtar için `PENDING` — CI uyarır, faz kapısı açık risk yazar, son fazın kapısında FAIL); boş formdan ve "ikinci kez" senaryoları; görünüş ve metin denetimi, ekran görüntüsü karşılaştırması, Enter davranışı.
10. **Ortam ve Windows (8):** işçi kendi kaynaklarını temizler, worktree ölçütle kaldırılır, geçici klasörde yalnız kendi açtığı silinir; konteyner kaynak sınırı, port seçimi, uzun komutların bölünmesi, BOM'suz durum dosyaları.
11. **Tamlık ağından eklenenler (5):** sır bekçisinin dar istisnaları yazılı; doğrulama ve faz kapısı skill'leri Doğrulama Protokolü'yle hizalandı; doğrulama skill'indeki iki komut hatası düzeltildi; kurulum belgesinde sahte sır örneği onay kutusundan çıktı.

**Kullanıcı düzeyi kit (`user-kit/`).** Referans projenin engelleyici ajan bekçileri depoda değil makinede, `~/.claude` altında yaşıyordu: alt ajan model ve efor bekçisi, kabukta heredoc ve satır içi betik yasağı, büyük dosya ve bağlam sınırı, git bekçisini atlatma girişimi, merge denetimi, yönetici düzeninin bekçileri. Bunlar bu sürümde kit olarak gelir — bekçiler, kitaplıklar, araçlar, testler, staging → test → yayın betiği, ayar dosyası, genel kural parçası (`user-kit/CLAUDE.md`), bağımsız doğrulama skill'i ve yönetici düzeninin şablonları (`user-kit/helper/`); kurulum `node user-kit/install.js`. **Neden kullanıcı düzeyi:** bekçiler ajanın araç çağrısını keser ve aynı makinedeki her projede aynı kurala ihtiyaç vardır; proje düzeyinde kopyalansalar her depoda ayrı sürüklenirler. Proje listeleri boş başlar; bir proje yalnız kullandığı düzenin listesine eklenir (SETUP §5). Kit bekçileri `exit 2` ile durdurur; katman modelinde L5'in makinedeki kolu sayılır, depodaki opsiyonel oturum hook'ları (L4) yine bloklamaz (`00 §A.4`, §F.2). Referans makinedeki kişiye ve öteki projelere özgü bekçiler (canlı ortam ön kontrolü, beklenti kilidi, adlandırma bekçisi, yanıt tarzı) kite girmedi. Kitin dosya adları, ayar anahtarları ve yorumları İngilizceye çevrildi; durum dizini sözleşmesi (dosya adları, JSON anahtarları) da İngilizcedir; ajana gösterilen iletiler ve etiket adları Türkçe kaldı.

**Proje sahibinin reddettiği öneri (ders 24).** Referans projede `00 §C.7`'nin "checklist bir kez gerçek bir projede işletildikten sonra skill'e dönüşür" cümlesinin iki okumaya açık olduğu görüldü ve somut bir ölçüt önerildi: checklist (1) izlenebilirlik matrisi zorunlu bir aşamada işletilmiş ve (2) bir aşama kapanışında yapısal değişiklik almamış olmalı. İki koşul birkaç aşama üst üste karşılandı; proje sahibi her seferinde dönüştürmemeyi seçti ve sonunda checklist'in liste olarak kalmasına, sorunun her aşama sonunda yeniden sorulmamasına karar verdi; dönüşümü isterse kendisi açar. `00 §C.7`'ye ölçüt eklenmesi önerisi onaylanmadı. Bu sürümde öneri ve karar birlikte yazılıdır: ölçüt checklist'in başlık notunda, karar `00 §C.7`'de.

**Hafıza güncellemesinin yeri değişti.** Task ve doğrulama commit'leri repo hafızasının "Güncel Durum" bloğuna artık dokunmaz; validator `MEMORY.md`'de TXX satırı aramaz (eski Adım 0b) ve bitiş kapısının 9. maddesi "ortak kayıt satırlarına ve hafızaya dokunulmadı" oldu. Hafızayı Implementation döneminde faz kapısı kayıt PR'ı, doküman döneminde her adımın `docs:` PR'ı günceller (`00 §G.4`). **Neden:** paralel ya da art arda merge edilen task PR'ları aynı bloğa yazınca her merge'te çakışıyordu. Doğrulamanın repo hafızası kapısı (eski Adım 0b, HARD STOP) **kaldırıldı**: denetlediği yükümlülük — task PR'ının hafızaya satır yazması — kalktığı için kapı konusuz kaldı. Hafızanın güncel olduğunu ayrıca denetleyen yeni bir kapı eklenmedi; güncelleme faz kapısının PASS ritüelindedir.

**Ayrıca:** `Docs/PLAYBOOK_FEEDBACK.md` şablonu eklendi (kayıt kuralları, tamlık ağı, durum sözlüğü, boş tablo); `BYPASS_LOG.md` şablonundaki playbook deposuna ait kurulum satırı silindi; CI runner imajı sabit sürüme alındı; `.gitignore`'a örnek sır desenleri ve dil önbellekleri eklendi. SETUP'taki ikinci model birincil/yedek satırları: referans projede bu ayrım ilk önerildiğinde proje sahibi dosyanın olduğu gibi kalmasını seçmişti; ikinci model kuralı (sıra, sağlık çağrısı, tur bölünmezliği) yazılınca satırlar kurulum belgesine girdi.

**Major sürüm:** bir kapı kaldırıldı — doğrulamanın repo hafızası kapısı (Adım 0b). Kapı, denetlediği yükümlülük (task PR'ının hafıza satırı) kalktığı için kaldırıldı; sürümleme kuralına göre kapı kaldırma Major'dır. Aşama eklenmedi ya da kaldırılmadı. Öteki değişiklikler yeni kural, yeni savunma katmanı (bloklayıcı ana akış tarayıcı testi, kapıdan önce demo, öz denetim maddesi), yeni betikler ve isteğe bağlı kullanıcı düzeyi kittir; bunlar tek başına Minor sayılırdı.

---

## v1.1.0 — 2026-08-01

**Skill'ler gerçekten çağrılabilir hâle geldi.** README ve `INSTRUCTIONS §10` `/task`, `/validate`, `/gate-check` gibi slash command'ler vaat ediyordu; oysa `.claude/skills/*.md` düz markdown dosyalarıydı — frontmatter yok, `<ad>/SKILL.md` yapısı yok, `.claude/commands/` yok. Ajan bunları yalnızca `CLAUDE.md`'yi okuyup dosyaya gittiği için işletiyordu: **konvansiyon olarak** çalışıyor, **mekanizma olarak** çalışmıyordu. Vaat edilen kapı, ajan `CLAUDE.md`'yi atladığı anda yok oluyordu.

Sekiz skill `<ad>/SKILL.md` yapısına taşındı (`git mv` ile geçmiş korunarak) ve `name` / `description` / `user-invocable: true` frontmatter'ı eklendi. Açıklamalar çift tırnaklı — tırnaksız hâli de ayrıştırılıyor, ama bu ayrıştırıcı hoşgörüsüne bağımlılıktır ve açıklamalar `:` içeriyor.

Minor sürüm: yeni kural veya skill eklenmedi, ama L4 katmanının çalışma mekanizması değişti.

**Ayrıca:**
- README ilk cümlesi "13 doküman aşaması" diyordu; `00 §C.1` tablosunda **10** aşama var, 13 ise *doküman* sayısı (00–12). Yeni gelenin okuduğu ilk esaslı cümleydi.
- `SETUP §8`'in (kurulum sonrası doğrulama) ne zaman işletileceği hiç yazmıyordu. §4 Aşama 4'e ertelenebildiği için §8 de otomatik erteleniyordu, ama bu çıkarım okuyucuya bırakılmıştı — şablonun kendi kuralına göre (GUARDRAILS §5) her adım bir kapıya bağlı olmalı. Tetikleyici tanımlandı: `SETUP_COMPLETE=true` günü, ilk implementation task'ından önce.
- Skill dosya yoluna verilen beş referans yeni yapıya güncellendi.

---

## v1.0.3 — 2026-08-01

**Bypass kaydı yanlış commit'i yazıyordu.** `pre-push` `log_bypass()` fonksiyonu `git rev-parse --short HEAD` kullanıyordu; oysa kaydedilmesi gereken **push edilen ref'in tepesi**. Üzerinde durmadığınız bir dalı push etmek olağandır — topic dalındayken `git push origin main`, ya da yeni bir remote'a bootstrap push'u. O durumda kayıt, kapıyı hiç atlamamış bir commit'i işaret ediyordu.

Bir bypass kaydının tek işi **hangi commit'in kapıyı atladığını** söylemektir; yanlış hash o kaydı işlevsiz bırakır. Döngü zaten stdin'den push edilen OID'i okuyordu (`_local_oid`), yalnız kullanılmıyordu — kullanılır hâle getirildi.

Fonksiyonel olarak doğrulandı (izole bare remote, üç senaryo): topic dalındayken `main` push'u artık `main`'in tepesini kaydediyor · üzerinde durduğunuz dalı push etmek regresyona uğramadı · Layer 3 `bundled-pr` yolunda hem hash doğru hem yabancı TXX notu korunuyor.

Bu defektin kendisi v1.0.2'nin yayın push'unda canlı olarak gözlendi.

---

## v1.0.2 — 2026-08-01

Şablonun kendi üzerinde çalıştırılan doğrulama turu sonrası düzeltme.

**Ulaşılamaz kapı kapatıldı:**
- `SETUP §8` Kontrol 7'nin PASS koşulu (`grep` boş dönmeli) yapısal olarak sağlanamıyordu: taranan 36 satırın 27'si tasarım gereği kalıcıydı — desenin *kendisini tarif eden* SETUP satırları, Dönem 3'te dolan `DEBT_CLOSURE_PLAN`, her task'ta dolan `MEMORY.md`, biçim örnekleri. 0. günde boş dönemeyen bir kapı, esnetilmekten başka bir şey yapamaz (00 §A.2). Muafiyet **dosya bazlı** eklendi ve her muaf dosya bir kapıya bağlandı (GUARDRAILS §5); desen jenerik kaldı — muaf olmayan bir dosyaya eklenen yeni yer tutucu ağa takılmaya devam eder.
- `09_CODING_GUIDELINES` §1'deki düz-yazı örneği yer tutucu biçimindeydi ve taramada yanlış pozitif üretiyordu; kaynağında düzeltildi — dosyayı muaf listesine almak, o dosyanın aşama 8'de dolan **gerçek** yer tutucularını da kör ederdi.

**Damga sürüklenmesi:**
- v1.0.1'de içeriği değişen üç dosyanın sürüm/tarih damgası hareket etmemişti: `00` (+51 satır, hâlâ `v1.0` / `2026-07-27`, footer dahil), `SETUP.md` (`v1.0`, README `v1.0.1` derken), `.claude/CONTEXT.md` (`2026-07-27`). Damganın yalan söylemesi INSTRUCTIONS §7'nin yasakladığı şeyin aynası ve 00 §K'nın öğrenim izini dayandırdığı veri.

**Mekanik katman:**
- `.gitattributes` "executable surface" bloğu `pre-commit`'i kapsamıyordu — hook v1.0.1'de eklendi, `.gitattributes` aynı commit'te düzenlendi ama yalnız bir yorum satırı değişti. `git check-attr` kanıtı: `text: auto` (diğer iki hook `text: set`). Pratik risk dardı (`* text=auto eol=lf` yine normalize eder), beyan edilen savunma üç hook'un birinde uygulanmıyordu.

---

## v1.0.1 — 2026-07-30

Bağımsız doğrulama + ikinci tur adversarial inceleme sonrası düzeltme turu.

**Kapatılan kayıp kurallar:**
- Doğrulama matrisine **Durum** sütunu (`BEKLEMEDE / PASS / FAIL / KABUL EDİLMİŞ RİSK`) ve *"ön koşulu sağlanmayan madde BEKLEMEDE kalır"* giriş kuralı — `BEKLEMEDE` bir sonuç olarak kullanılıyor ama tanımlı değildi, dolayısıyla final gate'in *"hiçbir madde beklemede olamaz"* şartı mekanik olarak cevaplanamıyordu
- Matrise **Kanıt ortamı** (mock / sandbox / gerçek) alanı — mock'la ilgili iki sonuç kuralı vardı, ikisinin de dayandığı veriyi üreten kural yoktu
- `.gitignore` sır varsayılanları (`.env` / `.env.*` / `!.env.example`) ve ajan runtime artifact'ı
- Implementation planı traceability matrisine **geri izlenebilirlik** (task → kaynak öğe): kaynağı olmayan task = gerekçesiz iş

**Yeni savunma katmanları:**
- **`pre-commit` sır guard'ı** — staged içerikte sır dosyası yolu, private key bloğu veya bilinen anahtara gerçek değer ataması. Bilinçli olarak jenerik; projeye özgü desenler `hooks.config`'te
- **`core.hooksPath` oturum kapısı** — hook'lar kurulu değilse mekanik katmanın tamamı sessizce yoktur; artık her yapım ve doğrulama oturumunun Adım -1'inde kontrol edilir
- **Gerçek konfigürasyonla boot provası** — faz gate'i "servisleri ayağa kaldır" der ama test konfigürasyonuyla tatmin edilebilir; kapanış ritüelinde gerçek dağıtım konfigürasyonu zorunlu (`00 §L.1`)

**Güçlendirmeler:** ön-uçuş kontrolüne tetikleyici tarama listesi + 5 dk zaman kutusu · secret dağıtım yarıçapı (blast radius) + rotation · süreç baseline valfi · seed edilemeyen kayıt sınıfı ve bootstrap script'i · deep-review güvenlik katmanına OWASP çapası · re-validation sonuç kuralları · `.claude/settings.json` + opsiyonel oturum hook'u katmanı.

**Hijyen:** 7 hedefsiz bölüm/yol referansı kapatıldı · `SETUP` doğrulaması jenerik yer-tutucu desenine çevrildi · `SETUP`'a repo-config ve ikinci-AI atama adımları eklendi.

---

## v1.0 — 2026-07-27

İlk sürüm. Gerçek bir projede fikirden MVP'ye kadar fiilen uygulanan yöntemin konsolide edilmiş hâli.

Lisans: MIT.

**İçerik:**
- **L1** Konsolide metodoloji: doküman üretimi (10 aşama) + implementation + **MVP borç kapatma aşaması** + **ertelenmiş işler disiplini** + kapanış ritüeli + numaralandırma konvansiyonları + **öğrenim terfisi**
- **L2** 12 doküman iskeleti + 8 süreç dosyası + rapor şablonları
- **L3** Çalışma talimatları, guardrail'ler, klasör düzeyi bağlam haritası
- **L4** 8 skill (task · validate · gate-check · audit · deep-review · cross-review · checkpoint · handoff) + doküman aşaması checklist'i + hafıza katmanı
- **L5** Üç katmanlı git hook'ları + CI iskeleti + eksik komut kapısı + PR şablonu

**Kaynak yöntemden düzeltilerek taşınanlar:**
- Ölü prompt kütüphanesi placeholder'ı **taşınmadı**
- Dosya-bazlı bağlam envanteri → **klasör düzeyi harita** (dosya envanteri kaçınılmaz olarak donar)
- Doküman üretim aşamaları için yeni skill icat edilmedi → **checklist** (skill'e dönüştürme ilk gerçek kullanımdan sonra)
- Öğrenim → kural terfisi elle ve tesadüfi olmaktan çıkarıldı → **gate maddesi**

**Kaynak yöntemde geç doğup burada gün 0'da bulunanlar:**
Başlangıç kapıları (working tree / ana dal CI / hafıza drift) · üç katmanlı bundled-PR önlemesi · pre-push CI guard · bypass log · server-side guard job · dış varsayım ön-uçuş kontrolü · 8 maddelik bitiş kapısı · post-merge çok-workflow izleme · CI izleme sorumluluğunun ajanda olması · status/changelog ayrımı · ertelenmiş işler backlog'u · MVP borç kapatma aşaması · runbook katmanı · validator merge yetkisi.
