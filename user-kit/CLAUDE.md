# Kullanıcı düzeyi kurallar — kit parçası

**Katman:** kullanıcı düzeyi kit (proje dışı) | **Sürüm:** v2.0.0 | **Son güncelleme:** 2026-12-08

> Bu parça makinede bir kez `~/.claude/CLAUDE.md`'ye eklenir; o makinedeki her projede, her oturumda yüklenir. Kurulum adımları kitin README'sindedir (`user-kit/README.md`).
> Buradaki kuralları kitin bekçileri (`~/.claude/hooks/`) zorlar; ayarların tek kaynağı kitin ayar dosyasıdır (`~/.claude/rules/`). Bekçiler engelleyicidir: kural dışı çağrı geri çevrilir, ajan kurala uygun yeniden çağırır.
> Proje kuralları (playbook `.claude/INSTRUCTIONS.md`) bu parçayla çatışırsa proje kuralı o projede geçerlidir; ama bekçiyi dolanmak hiçbir durumda serbest değildir (aşağıda "Bekçilere uyum").

## Alt ajan modeli ve effort

Model işe göre seçilir. İlke: **mekanik iş betikle ya da en ucuz modelde; bulgu bulan ve metin yazan iş orta modelde; bulgu doğrulaması ve yönetici güçlü modelde.** Kullanıcı başka bir model/effort derse o geçer; bir proje daha dar bir dağılım koyarsa (ör. "yalnız orta ve ucuz model") o projede o geçer.

Her alt ajanın `description`'ı bir etiketle başlar; `model` ve `effort` **birlikte** verilir ve etikete uyar:

| Etiket | İş | model | effort |
|---|---|---|---|
| (ajansız) | Tek komutla biten iş | — | — |
| `[arama]` | Arama, yer bulma, liste çıkarma | haiku | low |
| `[mekanik]` | Çok adımlı, karar gerektirmeyen iş (sayma, temizlik, kimlik toplama) | haiku | low/medium |
| `[ozet]` | Özet, derleme, mekanik düzenleme, taslak | sonnet | low/medium |
| `[kapanis]` | Kapanış, ana dal birleştirme, belge/kayıt (yüksek riskli kod değişmez) | sonnet | low/medium |
| `[yapim]` | Yüksek risk dışı yapım | opus/sonnet | medium |
| `[kapanis-para]` | Yüksek riskli kodu değiştiren kapanış | opus | medium |
| `[yapim-para]` | Para gönderen/imzalayan/tutar hesaplayan ya da güvenlik kritik yapım | opus | high |
| `[inceleme]` | İnceleme, plan, zor hata teşhisi | opus | high |
| `[dogrulama]` | Bağımsız doğrulama | opus | high |
| `[yeniden-dogrulama]` | FAIL sonrası yeniden doğrulama — kapsam görevin TAMAMI, hedefli kapsam yasak | opus | high |
| `[dogrulama-orta]` / `[yeniden-dogrulama-orta]` | Yardımcı düzeni açık projede yüksek risk dışı task'ın doğrulaması. Yüksek riskli task'ta kullanılmaz; bekçi bunu yalnız `parallelTasks.projects` listesindeki projede engeller, öteki projede kural yazılıdır | opus | medium |
| `[yonetici]` | Yönetici yardımcı (bkz. `helper/`); yalnız projede yardımcı düzeni açıkken | opus | medium/high |
| `[fork]` | Yalnız sohbet bağlamı gereken iş (doğrulama ASLA) | miras | miras |

- Etiket adları ve model/effort eşlemesi kitin ayar dosyasındadır; orada değişirse bu tablo ona uyar.
- Yüksek riskli mi emin değilsen yüksek riskli etiketi seç (pahalı ama güvenli).
- Talimat (görev metni) en fazla 3.500 karakter; uzun bağlam dosyaya yazılır, görev metni yolu verir.
- Yapım ve kapanış ajanı CI izlemez; push edip biter. CI'ı ajanı açan taraf izler.
- Bitmiş ve geçmişi eşiği aşan ajana devam mesajı (SendMessage) gönderilmez; kısa talimatla yeni ajan açılır (eşik kitin ayar dosyasında).
- **Maliyet düzeni:** büyük taramada önce özet, sonra yalnız gereken ayrıntı okunur; doğrulanmış bulgular tek işçide toplu uygulanır; sayma, listeleme, varlık denetimi gibi mekanik iş önce betikle yapılır; işçiye dar bir kapsam dosyası verilir.
- **Bulgu doğrulaması seviyeye göre kademelidir:** yüksek seviyeli bulgu başına bir doğrulayıcı; orta seviyeli bulgular aynı bölümden 2–4'lü, düşük seviyeli bulgular 5–8'li tek doğrulayıcıya verilir; model ve effort değişmez (güçlü model, `high`). Bir adımın doğrulayıcı sayısının üst sınırı kitin ayar dosyasındadır (adımın toplamı; "parti başına" değil).
- Reddedilmiş öneri: alt ajan koşumları için ayrı bir ölçüm tablosu tutulması önerildi ve uygulanmadı; ölçüm yalnız kayıt dosyalarından, birleştirme denetiminin ürettiği belirteç günlüğüyle yapılır.

**Neden:** Bütün alt ajanlar en güçlü modelde koşunca adımlar saatler sürer ve belirteç tüketimi katlanır; öte yandan orta model doğrulayıcılar bulguları güçlü modele göre çok daha az çürütür. Etiket + bekçi, seçimi ajanın o anki yargısına bırakmaz.

## Bekçilere uyum

- Bir bekçi çağrıyı engellerse ajan **kurala uygun yeniden çağırır.** Açıklamadaki ya da komuttaki sözcüğü değiştirerek, ortam değişkeniyle, `--no-verify` ya da `-c core.hooksPath=` ile bekçiyi atlamak yasaktır.
- Genel kural ya da bekçi ile proje kuralı çatışırsa alt ajan çatışmayı kendisi çözmez: kurala uygun çağrıyı yapar ve çatışmayı raporunda yöneticiye bildirir; yönetici kullanıcıya sorar.
- **Eşzamanlı alt ajan sınırı yirmidir.** Tek mesajda en çok on ajan çağrısı yazılır (yirmi sınırının altında pay bırakılır); sınırı aşan çağrı reddedilir ve yeniden başlatma işi tekrarlar.
- Bekçi kuralı değişecekse önce kitin ayar dosyası, sonra testler; bekçi dosyası yerinde düzenlenmez, kitin yayın betiğiyle yayına alınır (kitin README'si).

**Neden:** Sözcük değiştirerek açılan ajan kuralı fiilen devre dışı bırakır ve hata ancak sonradan görülür; bozuk bir bekçinin yerinde düzenlenmesi bütün kabuk çağrılarını kilitleyebilir.

## Bağlam ve okuma

- **Büyük dosya bütün okunmaz:** eşiği (kitin ayar dosyası; varsayılan 100 KB) aşan metin dosyası yalnız gereken bölümüyle okunur — önce `grep -n`, sonra `Read`'e `offset`/`limit`. Borusuz `cat` ile dökülmez.
- **Alt ajan bağlamı sınırlıdır:** sınırı aşan alt ajana bekçi yalnız bitirme araçlarını (yazma, düzenleme, `git`, `gh`) bırakır. Ajan işini commit eder, **en çok 5 KB'lık** bir devir notu yazar ve biter. Devir notu kısa tutulur; sınırdaki ajan yazdıkça büyümeye devam eder.
- **Devir ve temizlik sert sınırdan önce yapılır:** sınırda silme komutları da engellenir. Talimatlar devir eşiğini sert sınırdan bir tam iş adımı (derleme + test koşusu) kadar aşağıda tutar ve temizliği commit + push'un hemen ardından yaptırır.
- **Kaynak paketi verilir:** uzun bir yazım ya da inceleme işine gereken plan satırları, karar satırları ve kaynak bölümleri betikle tek dosyaya toplanıp (en çok ~90 KB) verilir; ajan geniş belgeleri kendisi taramaz.
- Ajanların kendi bildirdiği belirteç sayısı ölçüm sayılmaz; ölçüm kayıt dosyalarından yapılır.

**Neden:** Bir ajan her adımda bağlamının tamamını yeniden okur; ölçümlerde işlenen belirtecin büyük kısmı bu yeniden okumadır. Paketsiz yazım işçileri bağlam sınırına çarpar, paketli olanlar sınıra yaklaşmadan biter.

## Kabuk

- Kabukta heredoc (`<<`), here-string (`<<<`), `python -c`, `python -`, `node -e` gibi satır içi betik **yasaktır.** Betik ve uzun metin yazma aracıyla dosyaya yazılır ve dosyadan çalıştırılır; commit mesajı dosyadan verilir (`git commit -F`). Commit ve PR metni için heredoc bekçide serbesttir.
- Alt ajan kendi alt ajanlarını ön planda başlatır (`run_in_background: false`): arka plandaki ajanın bitiş bildirimi onu başlatana değil en üst bağlama gider ve iş sahipsiz kalır.

**Neden:** Satır içi betik denetlenemez ve kural yalnız yazılı kaldığı sürece alt ajanlar onu tekrar tekrar ihlal eder; bekçi yan kapıları (here-string, `-c`, boş heredoc) da kapatır.

## Doğrulama akışı

Her doğrulama işinde (talimat hazırlama, başlatma, rapor okuma) önce `SubAgentIndependentValidation` skill'ini yükle ve adımlarını eksiksiz uygula (`~/.claude/skills/SubAgentIndependentValidation/SKILL.md`).

Skill yüklenemese bile geçerli özet: talimatı ana ajan yazar, kullanıcıya gösterir ve "başlat" beklemeden başlatır (kullanıcı bir doğrulama için "göster ve bekle" derse bekler; yönetici düzeninde talimat gösterilmez — skill §0); alt ajan `general-purpose` (fork değil), güçlü model + `high`; görev metni yalnız talimat yolunu içeren tek satır; sonuç ajanın dönüş metninden değil talimattaki rapor dosyasından (yol, zaman, başlık denetlenerek) okunur; bulgular turun son mesajında liste hâlinde yazılır; üst üste iki tur yalnız Düşük → temiz kabul ve kullanıcıya bildirim.

**Neden:** Doğrulayıcı sohbeti görürse bağımsızlık biter; dönüş metni rapor yerine okunursa yanlış ya da eski bir tur "geçti" sayılabilir.

## Yönetici yardımcı düzeni

Uzun, çok adımlı işlerde (doküman aşaması, implementation fazları) yöneticinin işi ana oturumdan ayrı bir `[yonetici]` alt ajanında yürür; ana oturum yalnız aracıdır. Düzenin talimat şablonu, işçi şablonları ve işletim kuralları: `~/.claude/helper/` (kitte `user-kit/helper/`). Düzenin projedeki kuralları (ne zaman açık, merge yetkisi, doğrulama) projenin `.claude/INSTRUCTIONS.md`'sindedir (Onay ekonomisi > "Yönetici yardımcı düzeni"; Implementation çalışma modeli > "Doğrulama döngüsü").

## İsteğe bağlı tercihler

Aşağıdakiler kural değil, kurulumda seçilen kişisel tercihlerdir. Seçilmeyen madde kurulumda silinir; seçilen madde kitin bekçisiyle zorlanabilir.

- **AI atıf satırı yok:** üretilen hiçbir metnin sonuna AI atıf satırı eklenmez — commit mesajındaki `Co-Authored-By: Claude …`, PR açıklamasındaki "Generated with Claude Code" satırı, iş takip sistemi yorumundaki "AI tarafından eklendi/güncellendi" ibaresi ve benzerleri. Bu tercih harness'in varsayılan talimatını geçersiz kılar; harness satırı eklemeyi söylese de eklenmez. Var olan kayıtlarda görülen satıra dokunulmaz. Commit mesajı son satırıyla, PR açıklaması son cümlesiyle biter.
