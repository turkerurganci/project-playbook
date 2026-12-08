# <PROJE> — CI/CD Setup Kılavuzu

**Son güncelleme:** YYYY-AA-GG

> Workflow dosyaları sürüm kontrolündedir; **repo ayarları, secret'lar ve dal koruma kuralları platform arayüzünden/API'sinden manuel yapılır.** Bu doküman o manuel kısmın kaydıdır.

---

## 1. Workflow envanteri

| Dosya | Ne yapar | Tetikleyici |
|---|---|---|
| `.github/workflows/ci.yml` | 0. Guard → 1. Lint → 2. Build → 3. Unit → 4. Integration → 5. Contract → 6. Migration dry-run → 7. Paketleme → 8. E2E (advisory) → 8. E2E ana akış (bloklayıcı) → **CI Gate** | `pull_request` (**hedef dal filtresi yok**) + `push` (main) |
| `.github/workflows/publish.yml` | Ana dala merge sonrası artifact yayınlama | `push` (main) + manuel |
| `.github/ci-commands.env` | Teknoloji-spesifik komutlar (SETUP.md §4) | — |
| `.github/ci-run.sh` | Adım çalıştırıcı + eksik komut kapısı | — |
| `.github/pull_request_template.md` | PR şablonu | PR açılınca |
| `.github/dependabot.yml` | Sabit sürümlerin (action, runner dışı bağımlılıklar, taban imajlar) yükseltme önerisi | Haftalık |
| `scripts/ci/` | Yığından bağımsız CI yardımcıları (imaj sabitleme denetimi, bağlama yolu) ve betik kalıbı | `ci-commands.env` komutlarından |

**Hedef dal filtresi neden yok:** `pull_request` tetikleyicisine `branches: [main]` konursa hedefi `main` olmayan bir PR'da CI hiç koşmaz; dal koruması da yalnız `main`'i koruduğu için o PR yanlış yere temiz görünür ve hata sessiz kalır. Kuralın kendisi `INSTRUCTIONS.md` > "Branching ve merge"dedir: PR'ın hedef dalı her zaman `main`'dir.

**Runner imajı sabittir:** bütün işler `ubuntu-24.04`'te koşar, `ubuntu-latest`'te değil. Kayan etiket yeni bir işletim sistemi sürümüne geçince sürümü sabit araçlar (ör. tarayıcı kurulumu) kendiliğinden kırılır. Yükseltme bilinçli bir PR'dır (§5).

### Job bağımlılıkları

```
lint → build → { unit, integration, contract, migration-dry-run, package, e2e, e2e-main }
guard (yalnız push) ─┐
                     ├─► CI Gate  (tek toplu kapı — dal korumasında required)
tüm zorunlu job'lar ─┘
```

**Geniş E2E (`e2e`) advisory'dir:** `continue-on-error` + `ci-gate.needs` dışında. Buna karşılık E2E **harness kodu** lint/build adımlarında bloke-edicidir — harness çürümez, yalnız çalıştırma advisory'dir.

**E2E ana akış bloklayıcıdır:** `e2e-main` işi (`E2E_MAIN_CMD`) ürünün ana akışını uçtan uca sınayan dar tarayıcı testini koşar ve `ci-gate.needs` içindedir; kırılınca merge durur. Kapsam dar tutulur (tek tarayıcı motoru, tek akış): süre ve kararsızlık sınırlı kalır, motorlar arası fark ve geniş kapsam advisory işte görünür. Ana akış uyarı olarak kalırsa kırık akışla merge edilebilir. (E2E katmanı kurulana kadarki geçici istisna: §2, `PENDING`.)

**Test ortamı değişkenleri (tek yer):** entegrasyon ve tarayıcı testlerinin okuduğu ortam değişkenleri bu tabloda tutulur; başka yerde (ör. `ci-commands.env` yorumu) bu tabloya atıf yapılır, ikinci liste tutulmaz.

| Değişken | Anlam | Boşsa |
|---|---|---|

---

## 2. Eksik komut kapısı (önemli)

`.github/ci-commands.env` içindeki `SETUP_COMPLETE` bayrağı:

| Değer | Boş komut davranışı |
|---|---|
| `false` (kurulum dönemi) | ⚠ Uyarı + adım atlanır |
| `true` (kurulum bitti) | ✗ **FAIL** |

**Neden:** Hiçbir şey çalıştırmayan yeşil bir pipeline, bu playbook'un önlemek için var olduğu "yanıltıcı yeşil CI" defektinin ta kendisidir. Bir katman bu projede gerçekten yoksa komut yerine `NOT_APPLICABLE` yazılır — böylece "yok" kararı **açık** olur, sessiz kalmaz.

**Tek geçici değer — `E2E_MAIN_CMD=PENDING`:** E2E katmanını çoğu zaman bir faz task'ı kurar, kurulum ise ondan önce biter. Bu ara için yalnız `E2E_MAIN_CMD`'ye `PENDING` yazılabilir: `ci-run.sh` yüksek sesle uyarır ve adımı geçer. Öteki anahtarlarda `PENDING` tanımsızdır (komut olarak çalışır ve kırılır). E2E katmanını kuran task değeri gerçek komutla değiştirir; faz kapısı `PENDING`'i her kapıda açık risk yazar, son fazın kapısında `PENDING` ise kapı FAIL (`skills/gate-check`).

---

## 3. İlk kurulum adımları

### 3.1 Repo ayarları

- Actions izinleri: yayınlama workflow'u kullanılacaksa yazma izni açılır
- Fork PR'larının workflow çalıştırması: **kapalı** (secret sızıntısı önlemi)
- Merge stratejisi: **yalnız squash** · merge commit ve rebase kapalı
- PR başlığı/açıklaması varsayılan commit mesajı olarak kullanılır
- Merge sonrası dal otomatik silinir

**Uygulanan ayarlar ve kanıtı** — ayar komutla yapılır, geri okunur, ikisi buraya yazılır (örnek komutlar, GitHub):

```
$ gh repo edit <sahip>/<repo> --enable-squash-merge \
    --enable-merge-commit=false --enable-rebase-merge=false --delete-branch-on-merge
$ gh repo view <sahip>/<repo> --json squashMergeAllowed,mergeCommitAllowed,rebaseMergeAllowed,deleteBranchOnMerge

$ gh api -X PUT repos/<sahip>/<repo>/actions/permissions/fork-pr-contributor-approval \
    -f approval_policy=all_external_contributors
$ gh api repos/<sahip>/<repo>/actions/permissions/fork-pr-contributor-approval
```

> Fork PR onayının varsayılanı yalnız ilk kez katkı verenleri onaya bağlayabilir; açık bir repoda bu, tanıdık olmayan katkıcıların workflow'u otomatik çalıştırabilmesi demektir. `all_external_contributors` dış katkıcıların tamamını elle onaya bağlar. Varsayılan değer kurulumda okunur ve buraya yazılır.

### 3.2 Secret'lar

| Secret | Ne için | Hangi task'ta gerekli olur |
|---|---|---|

### 3.3 Dal koruma rejimi

> **SETUP.md §3'te seçilen rejim buraya yazılır.**

**Seçenek A — Discipline-only** (platform dal koruması yok/ücretli):
- Lokal `scripts/git-hooks/` (3 katman)
- CI `0. Guard` job'u (server-side görünür uyarı)
- Manuel disiplin: her task → dal → PR → CI yeşil → validator PASS → squash merge
- Bu rejimin sınırı: **hook kurulmamış bir klonda koruma yoktur.** `install.sh` onboarding'in ilk adımıdır.

**Seçenek B — Sistem-enforced** (platform dal koruması aktif):

| Ayar | Değer | Gerekçe |
|---|---|---|
| PR zorunlu | ✅ | Direct push yasağı |
| Gerekli onay sayısı | **0** | Tek geliştirici + **validator chat ikinci gözdür**; 1 yapılırsa akış tıkanır. İleride işbirlikçi gelirse tek komutla artırılır. |
| Status check zorunlu | ✅ `CI Gate` | Tek toplu kapı |
| Dal güncel olmalı (strict) | ✅ | Stale merge engeli |
| Doğrusal geçmiş | ✅ | Squash ile uyumlu |
| Force push / silme | ❌ | Geçmiş koruması |

> **Not:** Sistem-enforced rejimde bile hook'lar **kalır** — bundled-PR ve kırık-CI kontrolleri platform korumasında yoktur. Her yeni klonda `bash scripts/git-hooks/install.sh` çalıştırılır.

**Muafiyet listesi (`bypass_actors`) bilinçli olarak boştur:** repo sahibi dâhil kimse muaf değildir. Yönetici muafiyeti bırakmak Seçenek B'yi kâğıt üstünde bırakır — hook'u bypass edebilen kişi sunucu tarafını da bypass edebilir.

**Kanıt biçimi** — kural kümesi oluşturulduktan sonra geri okunur ve çıktısı buraya yazılır (örnek, GitHub):

```
$ gh api repos/<sahip>/<repo>/rulesets            # ön-uçuş: 200 mü 403 mü
$ gh api -X POST repos/<sahip>/<repo>/rulesets --input ruleset-main.json
$ gh api repos/<sahip>/<repo>/rulesets/<id>       # enforcement, bypass_actors, rules, required check, strict
```

| Ayar | Beklenen (yukarıdaki tablo) | Gerçekleşen |
|---|---|---|

**"Dal güncel olmalı" (strict) açıkken merge düzeni:** her merge'ten sonra öteki açık PR'lar ana dalın gerisinde kalır ve merge edilemez; çakışmasalar da yenilenmeleri gerekir.

- **Çakışmasız PR** işçi açmadan sunucu tarafında yenilenir (GitHub: `gh pr update-branch <no>` ya da API'nin `update-branch` ucu); CI yeniden koşar.
- **Çakışan PR** ana dalı yerelde dala birleştiren bir işçiyle yenilenir.
- **Biriken onaylı PR'lar** tek bir birleştirme işçisine sıralı liste olarak verilir; her merge ötekileri yeniden geride bırakacağı için paralel yenileme boşa gider. Aynı ortak dosyanın sonuna ekleyen PR'lar (ör. ortak stil dosyası) paralel değil sırayla birleştirilir.
- **Otomatik birleştiricinin alamadığı, elle merge gerektiren onaylı PR** öncelik alır: öteki PR'lar otomatik merge edildikçe her seferinde dalın gerisine düşer; yarışan onaylı PR yokken yenilenip merge edilir.

İşletim kuralının evi `INSTRUCTIONS.md` > "Branching ve merge"dir; burada yalnız platformun gerektirdiği komutlar yazılıdır.

> **Dış varsayım uyarısı:** Dal koruma özelliğinin mevcut plan/görünürlük kombinasyonunda kullanılabilir olduğu **kurulumda kanıtla doğrulanır** (00 §F.3). Bir referans projede bu varsayım implementasyon ortasında 403 ile çöktü ve rejim değişikliğine yol açtı.

---

## 4. Operasyonel notlar

### 4.1 Çalışma süresi

| Job | Tahmini süre |
|---|---|

### 4.2 Test filtreleme

> **Ne yazılır:** Unit / integration / contract ayrımının nasıl yapıldığı (namespace, etiket, klasör).

### 4.3 Eşzamanlılık

Aynı ref'e hızlı art arda push atılırsa yeni run öncekini iptal eder. **İptal edilen run `failure` sayılmaz** — son tamamlanmış run'a bakılır (hook Layer 2 ve bitiş kapısı bu ayrımı yapar).

### 4.4 CI sonucunu okuma

- **Sessizlik yeşil değildir.** CI izleyicisi (`gh pr checks --watch`, bekleme betiği) tek kaynak sayılmaz: hemen dönen ya da hiçbir şey yazmayan izleyiciden sonra PR'ın check-run sayısı ve her birinin sonucu ayrıca sorulur (`gh pr checks <no>`; `CI Gate` listede ve `pass` mı).
- **Bekleme betiği sonucu da denetler:** başarısız ya da boş sonuçta sıfırdan farklı kodla çıkar. Merge komutu bu çıkış kodu görüldükten sonra **ayrı ve tek başına** koşar (zincir ve dal silme seçeneği yok); ardından PR'ın durumu ve merge commit'i ayrı bir komutla sorgulanır (`gh pr view <no> --json state,mergeCommit`).
- **Otomatik birleştirici varsa** (ör. CI yeşil + doğrulama raporu görünce merge eden bir araç) elle merge ile yarışabilir: merge komutundan hemen önce PR'ın hâlâ açık olduğuna bakılır; birleştiricinin önce merge ettiği PR'a geç kalan komut hata sayılmaz. Birleştirici rapor dosyasına bakıyorsa olumlu rapor, kayıt commit'i push edilmeden asıl adıyla yazılmaz (taslak adla yazılıp sonra taşınır); yoksa PR kayıt commit'i olmadan merge edilir.

### 4.5 Kırmızı CI'ı sınıflama ve platform aksaklıkları

Kırmızı bir koşu kod düzeltmesi açmadan önce sınıflanır:

| Belirti | Sınıf | Yapılacak |
|---|---|---|
| Başarısız işin günlüğünde ağ ya da servis hatası: 5xx, zaman aşımı, DNS, kayıt deposu (registry) istek sınırı | **Dış kesinti** | Kod düzeltmesi açılmaz; kesinti diye raporlanır, kesinti geçince yalnız düşen işler yeniden koşar (`gh run rerun <id> --failed`). Ana dalın CI durumu da izlenir — kesinti ana dalı da kırmızıya çevirmiş olabilir. |
| Koşu başarısız görünür, bütün işler yeşil ama toplu kapı işi (`CI Gate`) hiç oluşmamış; yeniden koşma da reddediliyor | **Platform aksaklığı** | Kod düzeltmesi açılmaz; PR kapatılıp yeniden açılır, CI yeniden tetiklenir (`gh pr close <no>` + `gh pr reopen <no>`). |
| PR'ın baş commit'i (head) dalın ucunu göstermiyor (push edildi ama PR eski commit'te kaldı) | **Platform aksaklığı** | PR kapatılıp yeniden açılır; baş commit ile `git rev-parse origin/<dal>` karşılaştırılarak doğrulanır. |
| Öteki her durum | **Kod / test hatası** | Kök neden düzeltilir; düzeltme kırık commit'in üstüne yeni commit olarak push edilir (hook Layer 2 bunu uyarıyla geçirir, bypass gerekmez). |

### 4.6 Merge sonrası yerel ana dal

Başarılı merge'ten sonra yerel `main` **yalnız ileri sararak** güncellenir; eski yerel ana dal sonraki push'larda bekçiyi yanıltır (yabancı commit'leri dalın kendi commit'leri sanar).

```
# main çalışma kopyasında çıkarılı DEĞİLSE:
git fetch origin main:main

# main çalışma kopyasında çıkarılıysa (yukarıdaki komut reddedilir):
git fetch origin
git merge --ff-only origin/main
```

İleri saramayan güncelleme (yerel `main`'de uzakta olmayan commit) durur ve incelenir; zorla sıfırlanmaz. Güncelleme bir otomasyona bağlandıysa otomasyonun sessiz başarısızlığı izlenir. Yeni bir yapım işçisi açılmadan önce de yerel ana dal uzaktakine ileri alınır.

### 4.7 Paralel PR'larda ortak dosya çakışması

Paralel task PR'larının aynı ortak belgeye satır eklemesi (değişiklik günlüğü, ortak tablo, sayaç, tracker'ın "son güncelleme" satırı) her merge'te öteki PR'ları çakıştırır. Önlem sırası:

1. Task PR'ı ortak belgeye yazmaz; kaydını task başına parça dosyasına yazar, ortak özeti faz kapısı ya da birleştiren taraf derler (`.github/pull_request_template.md` disiplin kapısı).
2. Yalnız satır eklenen paylaşılan belgeler için `.gitattributes`'ta `merge=union` sürücüsü vardır. Sınırı: yalnız **yerel** birleştirmede çalışır; barındırma servisinin çakışma denetimi onu görmez. Tablo hücresi ya da başlık satırı değişen belgeye verilmez.
3. Aynı dosyanın sonuna ekleyen PR'lar (ör. ortak stil dosyası) sırayla birleştirilir (§3.3 merge düzeni). Denenmemiş bir kalıcı çözüm önerisi: stiller bileşen başına ayrı dosyada ya da bölümde tutulur, böylece paralel PR'lar aynı satırlara dokunmaz.

---

## 5. Bakım

- Workflow değişiklikleri normal PR akışıyla yapılır (`infra:` veya `chore:` prefix'i, ayrı PR).
- Action sürümleri major sürümde sabitlenir; runner imajı sürüme sabitlenir (`ubuntu-24.04`); taban imajlar etiket **ve** özetle sabitlenir (`scripts/ci/check-image-pins.sh`). Dış indirme tek ve kayan bir kaynağa bağlanmaz.
- Sabit sürümlerin yükseltmesi `dependabot.yml`'in önerdiği ya da elle açılan bilinçli bir PR'dır; runner imajı yükseltilirken işletim sistemine bağımlı araçların yeni sürümü desteklediği o PR'ın CI'ında görülür.
- Git bekçileri (`scripts/git-hooks/`) değiştiren PR, bekçi sınamalarını koşar (`test-pre-commit.sh`, `test-pre-push.sh`).
- Yeni bir test katmanı eklendiğinde: `ci.yml` job'u + `ci-commands.env` anahtarı + `ci-gate.needs` listesi **birlikte** güncellenir.

## 6. Follow-up

| # | Konu | Hangi task | Ne yapılacak |
|---|---|---|---|
