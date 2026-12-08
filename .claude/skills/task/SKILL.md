---
name: task
description: "Implementation task'ının yapım chat'ini işletir — başlangıç kapıları, referans dokümanlar, kod, test, PR ve 9 maddelik bitiş kapısı. Kullan: 'TXX yap', 'task TXX', /task TXX. Doğrulama ve merge bu skill'in işi DEĞİLDİR."
user-invocable: true
---

# Task — Implementation Yapım Chat'i

> **Ne zaman:** Bir implementation task'ına başlanacağında.
> **Tetikleme:** "TXX yap", "task TXX" veya `/task TXX`.
> **Parametre:** `hedef` — task numarası (örn. `T01`, `T14`, `T63a`, `WP3`)
> **Kural:** Bu skill **yalnız yapım** yapar. Doğrulama ayrı chat'te (`/validate TXX`), merge validator'ın işidir.
> **Yönetici yardımcı düzeni açıkken** (kullanıcı kitinin yardımcı düzeni; `INSTRUCTIONS.md` "Doğrulama döngüsü"): bu skill'i yöneticinin açtığı yapım işçisi koşar. İşçi push edip PR açar ve biter — dal CI'ını izlemez, CI günlüğü okumaz, doğrulamayı başlatmaz, merge etmez; CI'ı, doğrulamayı ve merge'ü yönetici yürütür. Son head'in CI sonucunu yönetici okur ve düzeltme talimatına somut satır olarak yazar. Çok kritik bir soru çıkarsa işçi karar vermez: dalı push'lar, PR açmaz, soruyu dönüşüne yazar. 19–20. adımlar yerine işçi yöneticiye PR numarasını ve son commit SHA'sını döner.

---

## Başlangıç kapıları

### Adım -1 — Working tree hygiene check (HARD STOP)

**Neden:** Oturum öncesi uncommitted değişiklikler task dalı açıldığında task PR'ına bundle olur. commit-msg hook bunu **yakalayamaz** — dosya değişiklikleri commit subject'inde TXX referansı oluşturmaz.

```bash
git status --short
```

- **Boş** → Adım 0.
- **Değişiklik var** → **HARD STOP.**
  - Değişiklikleri listele (`git diff --stat` yeterli).
  - Sor: *"Bu uncommitted değişiklikler task'tan önce nasıl ele alınmalı?"*
  - Üç seçenek sun:
    1. **Commit + PR** — ayrı `chore:`/`docs:`/`infra:` dalı, PR, CI izle, sonra task'a dön
    2. **Stash** — `git stash push -m "pre-TXX uncommitted"`, task bitince pop
    3. **Discard** — `git restore <dosya>`; **açık onay zorunlu**, geri dönüşsüz
  - **Kullanıcı kararı olmadan task'a başlama.** *"Sonra hallederiz"*, *"önemsiz"*, *"benim değil"* **yasak**.
- **Untracked dosyalar** da raporlanır (stage / ignore / sil kararını kullanıcı verir).

**Kanıt:** Sonuç rapora yazılır — "Working tree: temiz" veya "Working tree: 3 dosya → chore PR #NN".

**Aynı adımda — hook kurulum kontrolü (HARD STOP):**

```bash
git config core.hooksPath
```

- Çıktı `scripts/git-hooks` ise → devam.
- **Boş veya farklı** ise → **HARD STOP.** `bash scripts/git-hooks/install.sh` çalıştır, tekrar doğrula, sonra devam et.

**Neden her oturumda:** Hook'lar kurulu değilse pre-commit + commit-msg + pre-push'un üç katmanı **sessizce yoktur** — ve bu gözlemlenebilir değildir. Yeni bir klon, bulut oturumu, geçici konteyner veya `git config --unset` sonrası koruma sıfırdır ama hiçbir şey uyarı vermez. Bu, playbook'un doğuş dersinin (kırık CI'nin 5 task boyunca sessizce sürmesi) birebir aynı şeklidir. Kurulum tek seferlik bir SETUP adımı **değildir**, oturum kapısıdır.

### Adım 0 — Ana dal CI startup check (HARD STOP)

**Neden:** Bir referans projede ana dalın CI'ı 5 task üst üste kırık kaldı; 7'den fazla merge kırmızı CI üzerine indi ve "CI PASS zorunlu" disiplini fiilen düştü.

```bash
gh run list --branch main --status completed --limit 3 --json databaseId,conclusion,status,displayTitle,createdAt
```

- Üç **tamamlanmış** run'ın hepsi `success` → devam. (`--status completed` olmadan süren run'lar da listeye girer ve "son üç tamamlanmış" sorusu cevaplanmaz.)
- Biri bile `failure` / `cancelled` / `timed_out` / `action_required` → **HARD STOP.** Önce dış kesinti mi diye sınıfla (kesintide yeniden koşu yeter); değilse sebebini sor, root cause çözülmeden (ayrı fix PR veya BLOCKED kaydı) başlama.
- `gh` yok veya auth başarısız → kullanıcıya bildir, manuel doğrulama iste. **Varsayımla ilerleme.**

**Yasak rasyonelizasyonlar:** *"lokal temiz"*, *"benim task'ımla ilgisiz"*, *"zaten biliyordum"*, *"bu sefer küçük değişiklik"*.

**Kanıt:** 3 run ID + conclusion rapora yazılır. Retrospektif denetim için zorunlu audit trail.

---

## Hazırlık

1. **Task tanımını oku** — `Docs/11_IMPLEMENTATION_PLAN.md`'den `hedef` task'ın: adı, bağımlılıkları, doküman referansları, kabul kriterleri, test beklentisi, doğrulama kontrol listesi. Plan büyükse bütün okunmaz: başlık notundaki **okuma tablosunun** komutlarıyla yalnız task bloğu, matris satırları ve fazın ek kontrol satırı okunur. `Docs/09_CODING_GUIDELINES.md` de başlık notunun okuma tablosuyla okunur (çekirdek bölümler + task'ın `Dokümanlar` alanının saydığı bölümler).

2. **Bağımlılık kontrolü** — `Docs/IMPLEMENTATION_STATUS.md`'de bağımlı task'lar `✓ Tamamlandı` mı? Değilse proje sahibine bildir, task başlatılmaz.
   - **Bütün kabul kriterleri proje sahibinin sağlayacağı dış girdiye bağlıysa** (hesap, test ortamı, yazılı teyit) task başlatılmaz: alt tür `OWNER_INPUT`, status'ta `⬚ Bekliyor (sahip girdisi)` olur — `⛔` değil (`00 §D.8`); faz kapısı o ölçütün gözlem payını açık risk olarak yazar (`skills/gate-check` ön kontrol).

3. **Ertelenmiş kalemleri listele** — hedefi bu task olan backlog kalemleri ilk adımda bulunur ve kod planına katılır (sonradan öz denetimde toplu çıkarsa task bir tur daha bölünür):
   ```bash
   grep -rn 'TXX' Docs/DEFERRED_BACKLOG.md Docs/DEFERRED_BACKLOG.d/
   ```
   Bir kabul kriteri başka task'a ertelenmiş bir üreticiye dayanıyorsa task "kısmen" kapatılmaz: üretici bu task'ta yazılır ya da plan düzeltmesi istenir (BLOCKED `PLAN_CORRECTION_REQUIRED`).

4. **Doküman referanslarını oku** — yalnız belirtilen bölümler. Tüm dokümanı yükleme; 100 KB'ı aşan dosya bölüm bölüm okunur.

5. **Dış varsayım ön-uçuş kontrolü** (kanıt zorunlu)

   Kod yazmadan ve scope'u kesinleştirmeden önce, task'ın dayandığı dış varsayımları listele ve **her birini somut kanıtla doğrula**.

   **5a. Tetikleyici tarama (varsayımı fark etme adımı).** Kabul kriterlerini ve plan metnini şu terimler için tara — biri geçiyorsa orada bir dış varsayım vardır:

   > plan tier · ücretsiz / paid / trial / subscription / Pro / Team / Enterprise · kota · rate limit · API key · onay süreci · dal koruması · zorunlu review · runner / dakika / depolama limiti · paket sürümü · registry · sandbox / test ortamı · bölge kısıtı · SLA

   Kuralın doğduğu vakada sorun kanıt üretememek değil, **varsayımın var olduğunun fark edilmemesiydi**.

   **5b. Doğrula.** Tipik kategoriler:
   - **Plan tier / feature availability** — ücretli mi, hangi plan gerekli
   - **Paket sürüm uyumu** — planda/dokümanda geçen sürüm registry'de gerçekten var mı
   - **Platform/OS farkı** — path, tip eşlemesi, base image, geliştirme ≠ CI ortamı
   - **API/sözleşme varsayımı** — dış servis belgelendiği gibi cevap veriyor mu, auth modeli, şema sürümü
   - **Repo/ortam state'i** — runner kapasitesi, secret'lar tanımlı mı, ortam değişkenleri

   **Her varsayım için bir satır kanıt zorunlu:** komut çıktısı, resmî doküman bağlantısı, manuel test sonucu. *"Sanırım"*, *"muhtemelen"*, *"genelde böyle"* yetersizdir.

   - Hepsi doğrulandı → Adım 6.
   - Biri kırık → **DUR.** Bu scope'u etkileyen bir karardır. Proje sahibine sun: *"Task X, Y varsayımına dayanıyor; Y kırık; seçenekler A/B/C."* Gerekirse BLOCKED (`EXTERNAL_BLOCKER` / `PLAN_CORRECTION_REQUIRED`).
   - *"Bu task'ta dış varsayım yok"* geçerli bir sonuçtur — ama rapora **açıkça** yaz. Audit trail'in eksikliği ≠ varsayımın yokluğu.

   **5c. Zaman kutusu.** Bir varsayımın doğrulanması **~5 dakikalık** bir iştir. Daha uzun sürecekse (derin doküman okuma, ücretli kayıt, onay bekleyen erişim) **dur ve sor:** *"Bu varsayımı doğrulamam ~X dakika alacak, devam edeyim mi?"* Kaçış yolu olmayan kapı atlanır — üçüncü yol tanımlı olmazsa ajanın önünde yalnız tavşan deliği veya rasyonelizasyon kalır.

6. **Scope netleştirme** — proje sahibine sun:
   - Etkilenen modüller / dosyalar
   - Beklenen çıktı / artifact listesi
   - "Bu task bittiğinde sistemde tam olarak ne değişmiş olacak"

7. **Ana dalı güncelle ve dalı uzaktaki ana daldan aç** — yerel ana dal yalnız ileri sararak güncellenir; eski yerel ana dal hem merge conflict riski doğurur hem push bekçisini yanıltır:
   ```bash
   git fetch origin
   git switch -c task/TXX-kisa-aciklama origin/main
   ```
   Yerel `main`'i de güncellemek gerekirse: `main` bu çalışma kopyasında çıkarılı değilse `git fetch origin main:main`; çıkarılıysa (bu komut reddedilir) `git merge --ff-only origin/main`. İleri saramayan güncelleme durur, sorulur.
   Paralel worktree'lerde her işçi **kendi yerel dalını** açar ve uzak dala `git push origin HEAD:<dal>` ile yazar; worktree'ler yerel dal ref'lerini paylaştığı için aynı yerel dalı kullanan iki işçi birbirinin commit'ini sessizce geri alabilir.

---

## Yapım

8. **Kodu yaz** — kabul kriterlerini tek tek karşılayacak şekilde.
   - `Docs/09_CODING_GUIDELINES.md` standartlarına uy.
   - Dokümanlarla çelişki fark edersen → **DURMA**, bildir (BLOCKED akışı).
   - Varsayımla ilerleme, doğaçlama yapma.
   - Küçük diff üret; istenmeyen refactor ekleme.
   - **İlk ara commit'i erken at ve push'la**; ilerleme bağlam ya da süre sınırından önce dalda olmalı (bölünen işçinin devamı daldan sürer — "Devir" bölümü).
   - **Kabul kriteri bir sınıf listesiyle tanımlıysa** ("pencereler, hata hâlleri ve boş durumlar" gibi) listenin **her** sınıfı için karşılık tablosu kurulur; yalnız bulgudaki sınıfa bakılırsa her doğrulama turu sıradaki eksik sınıfı bulur.
   - **Belge–kod eşitlik task'larında:** fark ertelenmez; "bilinen fark" listesi yoktur — belgede olup kodda olmayan her ad denetimi kırar; belge koda hizalanacaksa tek karar kaydıyla yapılır. Belgeye eklenen yeni satır koddan değil **kaynak belgeden** (gereksinim, ekran tanımı) yazılır; koddan yazılan satır kodun eksiğini gizler.
   - **Belgede kaynağı bulunamayan bir kod kuralı** kaldırılmadan önce onu varsayan öteki bölümler aranır (ör. girdi doğrulamasını varsayan hata yolu kaldırmayla beklenen hata yerine sunucu hatasına düşebilir).

9. **Testleri yaz ve çalıştır** — task tanımındaki test beklentisine göre. Hepsinin geçtiğini doğrula. Test yazım ve koşu kuralları `Docs/09_CODING_GUIDELINES.md` "Test kuralları" bölümündedir (boş port, geçici dizin, ikinci çağrı, tarayıcı testi, uzun koşuların bölünmesi) ve burada yinelenmez. İki kural yapımda sık atlanır:
   - **Davranış düzeltmesinde önce kırmızı:** test önce düzeltmesiz davranışta kırmızı gösterilir; kanıt kaynak ağacını eskiye alarak değil, düzeltmenin gövdesini geçici olarak eski davranışa çevirerek alınır.
   - **Arayüz task'ı:** değişen her ekran üç genişlikte (dar, orta, geniş) görüntülenir ve görüntüye **bakılır** — tasarım belgesinin yerleşim notuna karşı okunur.

10. **Build kontrolü** — tüm bileşenler temiz build vermeli (`.github/ci-commands.env`'deki komutların lokal karşılıkları). Uzun komutlar parçalara bölünür, tek çağrıda zincirlenmez.

11. **Mini güvenlik kontrolü** — secret sızıntısı · auth/authorization etkisi · input validation etkisi · yeni dış bağımlılık.

12. **Öz denetim** — PR'dan önce planın kabul kriterleri ve doğrulama kontrol listesinin **her** maddesi kendi diff'inde madde madde denetlenir (`grep -n` + satır aralığı); raporun "Öz denetim" tablosuna madde başına ✓ ve kanıt (dosya:satır, test adı) yazılır. Karşılanmayan madde tamamlanır. Projenin sık FAIL nedenleri listesi varsa (yönetici düzeni tutar) liste de denetlenir. Eşitlik denetiminde kanıt **ayırt edici** olmalıdır: paylaşılan bileşenden gelen ortak ifade hedef değişince testi kırmaz; satır başına "hedef değiştirilince test kırıldı" deneyi tabloda gösterilir, bir satır birden çok kod yerini kapsıyorsa her yer ayrı kanıtlanır. Devam ya da düzeltme işçisi tablonun **bütün** maddelerini yeniden denetler, yalnız kalanları değil.

---

## Tamamlama

13. **Commit ve push** — commit subject'i `TXX: ...` ile başlar (commit-msg hook kontrol eder).

14. **Rapor taslağı** — `Docs/TASK_REPORTS/TXX_REPORT.md`, şablon: [`_TEMPLATE.md`](../../../Docs/TASK_REPORTS/_TEMPLATE.md).
    Startup check sonuçları, dış varsayım listesi ve working tree kararı "Notlar" bölümüne girer.

15. **Status güncelle** — `Docs/IMPLEMENTATION_STATUS.md`'de task `⏳ Devam ediyor`.
    **`✓ Tamamlandı` yapma** — bu doğrulama chat'inin işidir.
    **Ortak kayıt satırlarına dokunma:** status'un başındaki "**Son güncelleme:**" satırı, `STATUS_CHANGELOG.md`, `DEFERRED_BACKLOG.md` başlığındaki "Aktif kalem" sayacı ve `.claude/memory/MEMORY.md` "Güncel Durum" bloğu task PR'ında değişmez (paralel PR'larda her merge'ten sonra çakışırlar). Olay `Docs/STATUS_CHANGELOG.d/<TXX>.md` parçasına (task başına tek dosya, yeni giriş en üstte), yeni backlog kalemi `Docs/DEFERRED_BACKLOG.d/<TXX>.md` parçasına yazılır; parçaları, satırı ve sayacı yalnız birleştiren taraf (faz kapısı kayıt PR'ı, chore/kayıt PR'ı) toplar. Main birleştirmesinde bu satır çakışırsa main sürümü alınır, dalın girişi parçaya taşınır. Tablo satırları (status task satırı, `12` `Durum` hücresi) ve task raporu task PR'ında kalır. Parçaya hafıza bölümü yazılmaz.
    **Commit hücresi:** task satırının `Commit` hücresine dalın ucu SHA'sı yazılır (squash henüz yoktur); faz kapısı hücreyi squash SHA'ya çevirir. Merge edilmiş önceki bir task'ın raporunda "Post-merge run'lar" satırı ya da status'ta "Commit" hücresi boşsa ya da squash SHA'sı değilse bu dalda tamamlanır (`git log --oneline origin/main`, `gh run list --branch main`).

16. **Repo memory** — `.claude/memory/MEMORY.md`'ye **dokunma**; "Güncel Durum"u faz kapısı kayıt PR'ı günceller.

17. **Rapor + status + parçalar commit ve push.**
    **Neden:** Bulut oturumlarında commit edilmeyen dosyalar oturum kapanınca kaybolur; ayrıca validator'ın dalda görmesi gerekir.

18. **PR aç** — `gh pr create --base main --title "TXX: ..." --body "..."`. PR açıklaması `.github/pull_request_template.md`'yi doldurur; kod görevinde okunan `09` bölümlerini yazar.

19. **CI'yi izle** — aynı ref'e bağlı **tüm** workflow'lar `concluded` olana kadar `gh run view <ID> --json status,conclusion` ile yoklanır (kullanıcı kiti `gh run watch`'ı engeller; izleyicinin sessizliği yeşil değildir). **Sen izlersin**; kullanıcıya sorma. Bloklamayan bir CI işi kabul kriterinin kanıtıysa son push'tan sonra **bitmiş** olmalıdır; doğrulamadan önceki son push tek kez yapılır, sık push o işin koşularını iptal eder.

20. **Proje sahibine bildir** — *"TXX yapım bitti, CI yeşil, PR #NN açık. Doğrulama için yeni chat açılabilir."*
    **PR'ı merge etme** — merge validator'ın işidir (yönetici yardımcı düzeninde validator'ın PASS'iyle yöneticinin).

---

## Bitiş kapısı

Aşağıdaki **dokuz maddenin hepsi ✓** olmadan task "yapım bitti" sayılmaz ve doğrulama chat'ine geçilmez:

- [ ] **Branch push edildi** — `git push -u origin task/TXX-*` başarılı
- [ ] **Öz denetim** — kabul kriterleri ve doğrulama kontrol listesi kendi diff'inde madde madde denetlendi; raporda madde başına ✓ + kanıt tablosu var (12. adım)
- [ ] **PR açıldı** — PR numarası geri geldi
- [ ] **PR numarası rapora yazıldı** — "Commit & PR" bölümünde `PR: #NN`
- [ ] **Rapor + status + parçalar push edildi**
- [ ] **CI run tamamlandı** — `concluded`. *"Başladı, sonucu bekleniyor"* **yeterli değildir**
- [ ] **CI run sonucu `success`** — aksi hâlde root cause çözülür, yeniden push, CI tekrar beklenir. Validator'a kırık CI ile geçmek yasaktır
- [ ] **Branch izolasyon check temiz:**
  ```bash
  git log origin/main..HEAD --format='%s' | grep -oE '^T[0-9]+(\.[0-9]+)?[a-z]?' | sort -u
  ```
  Çıktıda **yalnız kendi TXX'in** görünmeli. Başka TXX varsa **bundled-PR ihlali** — ayrı dala `cherry-pick` et ve bu dalı ondan temiz yeniden kur. (commit-msg ve pre-push Layer 3 hook'ları aynı kontrolü otomatik yapar; bu manuel check hook yoksa son savunmadır.)
- [ ] **Ortak kayıt satırlarına ve MEMORY.md'ye dokunulmadı** — 15–16. adım

**Otomatik BLOCKED trigger:** Raporda "PR: Henüz oluşturulmadı", "PR: TBD", "PR: —" veya boş PR alanı görülürse **otomatik BLOCKED** (`DEPENDENCY_MISMATCH`) — yapım chat'i açık kalır, sonraki task'a geçilmez.

**Concurrency notu:** Hızlı art arda push'ta yeni run öncekini iptal edebilir; bu `failure` sayılmaz — son **tamamlanmış** run'a bak. Dal adı süzgeci joker kabul etmez; tam adla sorulur: `gh run list --branch "$(git branch --show-current)" --status completed --limit 5`.

**Bundled PR yasağı:** Başka bir task'ın PR'ına "tek commit daha ne olur" diyerek gömmek yasaktır. Küçük görünen düzeltmeler bile ayrı PR ister. Tek istisna: aynı TXX'in düzeltmeleri aynı dala.

---

## Devir (bağlam ya da süre sınırı)

- İş bitmeden sınır yaklaşırsa önce yapılan commit + push edilir, sonra temizlik (kendi açtığı konteyner ve derleme çıktısı), sonra kısa devir notu: ne bitti, ne kaldı, hangi bölümler okundu. Silme ve temizlik sınırdan **bir tam iş adımı** (derleme + test koşusu) önce yapılır; sınırda bekçi yalnız bitirme araçlarını bırakabilir.
- Keşif okumalarıyla bağlamı dolup kod yazamadan bölünen işçinin devamı: devir notundaki okunmuş bölümler yeniden okunmaz, doğrudan koda geçilir, belge dar satır aralığıyla okunur; önce kod ve test yazılıp push edilir, koşular ve kayıtlar sonra. Devam talimatı bir **zaman kilometre taşı** taşır (ör. ilk yirmi dakikada ilk kod commit'i push'lanmış olmalı); yalnız "keşfi tekrarlama" satırı aynı sonucu önlemez.

---

## BLOCKED durumunda

1. Çalışmayı durdur.
2. Alt türü belirle: `SPEC_GAP` / `DEPENDENCY_MISMATCH` / `PLAN_CORRECTION_REQUIRED` / `EXTERNAL_BLOCKER` / `OWNER_INPUT`. `OWNER_INPUT`'ta 4. adımdaki işaret `⛔ BLOCKED` değil, `⬚ Bekliyor (sahip girdisi)` olur (`00 §D.8`).
3. `Docs/TASK_REPORTS/TXX_REPORT.md`'yi [`_TEMPLATE_BLOCKED.md`](../../../Docs/TASK_REPORTS/_TEMPLATE_BLOCKED.md) şablonuyla oluştur.
4. `Docs/IMPLEMENTATION_STATUS.md`'de durumu `⛔ BLOCKED` yap.
5. Proje sahibine sun: neden, etki analizi, çözüm önerileri.
