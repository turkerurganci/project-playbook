# SETUP — 0. Gün Kurulum Checklist'i

**Playbook sürümü:** v2.0.0 · **Son güncelleme:** 2026-12-08

> Bu template "Use this template" ile klonlandıktan sonra **bir kez** işletilir.
> Doldurulan her parametre kalıcıdır; değiştirilmesi rejim değişikliğidir ve proje sahibi onayı gerektirir (GUARDRAILS §2).
>
> **Sıra önemlidir.** §1 → §7 sırayla gidilir; §7 tamamlanmadan ilk doküman aşaması başlatılmaz.
>
> **§8 ne zaman çalışır.** §4 (CI komutları) teknoloji yığınını gerektirir, yığın ise Aşama 4'te belirlenir — bu yüzden §4 ertelenebilir (bkz. §2 uyarısı). §8 doğrulaması §4'ün kapanmasına bağlıdır: **`SETUP_COMPLETE=true` yapıldığı gün** işletilir ve **ilk implementation task'ından (Dönem 2) önce** tamamlanmış olmalıdır. Kurulum, §8 geçmeden bitmiş sayılmaz.

---

## 1. Proje kimliği

- [ ] Repo adı ve görünürlüğü belirlendi
- [ ] `<PROJE>` yer tutucusu tüm dokümanlarda gerçek proje adıyla değiştirildi
      ```bash
      grep -rl '<PROJE>' Docs/ .claude/ | xargs sed -i 's/<PROJE>/GerçekAd/g'
      ```
- [ ] `.claude/CONTEXT.md` §1 dolduruldu (ad, tek cümlelik tanım, dönem)
- [ ] `.claude/memory/MEMORY.md` "Proje Özeti" dolduruldu

**Dil (değişmez, parametre değil):** Dokümanlar Türkçe · Kod ve kod yorumları İngilizce.

---

## 2. Teknoloji parametreleri

- [ ] Teknoloji yığını belirlendi ve `.claude/CONTEXT.md` §1'e yazıldı
- [ ] `.claude/CONTEXT.md` §3'e **kod klasörleri** klasör düzeyinde eklendi (dosya listesi **değil**)

**Repo konfigürasyon dosyaları yığına uyarlanır** (bunlar template'te bilinçli olarak eksik bırakıldı — yığına bağlıdır):

- [ ] `.gitignore`'a eklendi: bağımlılık klasörleri · derleme çıktısı · log / coverage / test sonucu · IDE artifact'ları
- [ ] `.gitignore`'a eklendi: **projeye özgü sır dosyası desenleri** (sertifika, anahtar dosyası, sağlayıcıya özgü kimlik dosyası)
- [ ] `.gitattributes`'a eklendi: projeye özgü **binary** dosya tipleri
- [ ] `.env.example` şablonu oluşturuldu — **gerçek değerler `.env`'de ve gitignored**; strateji `Docs/05_TECHNICAL_ARCHITECTURE.md §6`'ya yazılacak

> `.env` / `.env.*` / `!.env.example` varsayılanı template ile birlikte gelir; bu adım **yığına özgü** olanları ekler.

> **Uyarı:** Teknoloji seçimi bir *doküman aşaması* kararıdır (`05_TECHNICAL_ARCHITECTURE.md`, aşama 4). Burada yalnızca **CI'ın çalışması için** gereken minimum bilgi kaydedilir. Yığın henüz belli değilse §4'ü aşama 4'ten sonra tamamlayın; o zamana kadar `SETUP_COMPLETE=false` kalır.

---

## 3. Dal koruma rejimi (dış varsayım — KANIT GEREKLİ)

> ⚠️ Bu adım bir **ön-uçuş kontrolüdür** (00 §F.3). Bir referans projede "dal koruması aktifleştirilebilir" varsayımı implementasyonun ortasında 403 ile çöktü ve rejim değişikliğine, birden fazla düzeltme commit'ine ve yeniden doğrulamaya yol açtı.

- [ ] **Plan / görünürlük kombinasyonu kontrol edildi:** Kullanılan git platformunda, bu repo'nun planı ve görünürlüğüyle dal koruma özelliği kullanılabilir mi?
- [ ] **Kanıt kaydedildi** (komut çıktısı veya resmî doküman bağlantısı) → `Docs/CI_CD_SETUP.md` §3.3

**Rejim seçimi:**

- [ ] **A — Discipline-only** (dal koruması yok/erişilemez): hook'lar + CI guard job + manuel disiplin tek koruma katmanıdır
- [ ] **B — Sistem-enforced** (dal koruması aktif): `CI Gate` required check olarak işaretlenir, hook'lar **yine de kalır**

- [ ] Seçilen rejim `Docs/CI_CD_SETUP.md` §3.3 ve `.claude/CONTEXT.md` §1'e yazıldı

---

## 4. CI komutları

> Adım **isimleri** ve **kapılar** sabittir (playbook). Yalnız **komutlar** projeye özeldir.

- [ ] `.github/ci-commands.env` dolduruldu:
  - `LINT_CMD`
  - `BUILD_CMD`
  - `UNIT_TEST_CMD`
  - `INTEGRATION_TEST_CMD` *(yoksa `NOT_APPLICABLE`)*
  - `CONTRACT_TEST_CMD` *(yoksa `NOT_APPLICABLE`)*
  - `MIGRATION_DRYRUN_CMD` *(yoksa `NOT_APPLICABLE`)*
  - `PACKAGE_BUILD_CMD` *(yoksa `NOT_APPLICABLE`)*
  - `E2E_CMD` *(geniş E2E, advisory; uçtan uca faza kadar boş kalabilir)*
  - `E2E_MAIN_CMD` *(ana akışın dar tarayıcı testi, **bloklayıcı**; E2E katmanı henüz kurulmadıysa **`PENDING`** yazılır — boş bırakılmaz, boş değer `SETUP_COMPLETE=true` iken CI'ı FAIL eder. `PENDING` yalnız bu anahtar için tanımlıdır: CI yüksek sesle uyarır ve adımı geçer; E2E katmanını kuran task onu gerçek komutla değiştirir; faz kapısı `PENDING`'i her kapıda açık risk olarak yazar, son fazın kapısında hâlâ `PENDING` ise kapı FAIL (`skills/gate-check`). Tarayıcı arayüzü yoksa `NOT_APPLICABLE` — `Docs/CI_CD_SETUP.md` §1, "E2E ana akış bloklayıcıdır" paragrafı)*
- [ ] İmaj üreten projede `PACKAGE_BUILD_CMD` imaj sabitleme denetimiyle başlar; örnek: `PACKAGE_BUILD_CMD=bash scripts/ci/check-image-pins.sh && <imaj derleme komutu>` (`scripts/ci/README.md`)
- [ ] `.github/dependabot.yml`'e yığının paket ekosistemi eklendi (ör. `npm`, `nuget`, `pip`, `docker`); şablon yalnız `github-actions` ile gelir
- [ ] `.github/workflows/ci.yml` içindeki her job'a **runtime kurulum adımları** eklendi (dil/SDK kurulumu, bağımlılık cache'i)
- [ ] Yayınlanacak artifact **yoksa** `.github/workflows/publish.yml` **silindi**; varsa `PUBLISH_CMD` ve auth adımları dolduruldu
- [ ] Pipeline en az bir kez PR üzerinde çalıştırıldı ve yeşil

> ⚠️ **Bir katman bu projede yoksa boş bırakmayın — `NOT_APPLICABLE` yazın.** Boş bırakılan komut `SETUP_COMPLETE=true` yapıldığında CI'ı FAIL eder. Bu bilinçlidir: hiçbir şey çalıştırmayan yeşil bir pipeline, bu playbook'un önlemek için var olduğu defektin kendisidir.

- [ ] **Son adım (§4 bitince):** `.github/ci-commands.env` içinde `SETUP_COMPLETE=true` yapıldı ve CI hâlâ yeşil

---

## 5. Git hook'ları

- [ ] Hook'lar kuruldu:
      ```bash
      bash scripts/git-hooks/install.sh
      git config core.hooksPath        # beklenen: scripts/git-hooks
      ```
- [ ] Layer 1 test edildi: `git push origin main` → **bloklanmalı**
- [ ] commit-msg test edildi: `task/T99-test` dalında `git commit -m "T01: x"` → **bloklanmalı**
- [ ] **Sır guard'ı test edildi:** aşağıdaki satırı içeren bir dosyayı stage'leyip commit → **bloklanmalı**

      > API_KEY=sk_live_abcdef123456

      > **Sahte değer neden onay kutusunda değil.** Değer onay kutusunun satırında dursaydı, kutuyu işaretlemek o satırı değiştirir ve staged diff sahte sırrı içerirdi; sır guard'ı bu dosyanın `chore: setup` commit'ini bloklardı. Alıntı satırları guard'ın yorum-atlama kuralına girer; talimat somut değerini korur, guard zayıflamaz, `BYPASS_LOG` temiz kalır.
- [ ] Varsayılanlar değiştirilecekse `scripts/git-hooks/hooks.config` oluşturuldu
      (`PB_PROTECTED_BRANCHES`, `PB_TASK_BRANCH_PREFIX`, `PB_SECRET_PATHS`, `PB_SECRET_KEYS`, `PB_STACK_CARVEOUTS`)

      > `PB_STACK_CARVEOUTS` yığına özgü sır bekçisi istisnalarını adıyla açar (ör. `ef-migration`, yalnız .NET EF Core göç dosyası üreten projede); varsayılan kapalıdır, ortam değişkeniyle açılamaz (`scripts/git-hooks/README.md`).

      > `PB_SECRET_PATHS` bir **muafiyet** listesi değil, **ek engel** listesidir: oraya yazılan yol desenleri commit'te her zaman bloklanır. Guard'ın yanlış alarmını susturmak için kullanılamaz.
- [ ] **Onboarding notu:** Her yeni klonda `install.sh` çalıştırılmalı — hook kurulmamış bir klonda bu koruma **yoktur**

**Kullanıcı düzeyi kit (makine başına bir kez):** Playbook'un engelleyici ajan bekçileri (alt ajan modeli, heredoc yasağı, büyük dosya ve bağlam sınırı, git bekçisini atlatma, yönetici yardımcı düzeni) depoda değil makinede, `~/.claude` altında yaşar (00 §A.4, §F.2). Kit kurulu olmayan makinede bu bekçiler **yoktur** ve bu gözlemlenemez.

- [ ] Kitin bu makinede kurulu olup olmadığı kontrol edildi (kontrol yolu [`user-kit/README.md`](user-kit/README.md)'de)
- [ ] **Kurulu değilse** `node user-kit/install.js` ile kuruldu (önce `--dry-run`); kurulumdan sonra `settings.hooks.json` parçası `~/.claude/settings.json`'a ve `user-kit/CLAUDE.md` genel kural parçası `~/.claude/CLAUDE.md`'ye eklendi, parçadaki isteğe bağlı tercihler seçildi; kuruluysa ve sürümü bu playbook'unkinden eskiyse aynı betikle güncellendi
- [ ] Kitin ayar dosyasındaki proje listeleri **boş başlar**; bu proje yalnız kullanacağı düzenlerin listesine eklendi (ör. yönetici yardımcı düzeni, faz içi paralel task) — liste adları `user-kit/README.md`'de

---

## 6. Repo ayarları

- [ ] Merge stratejisi: **yalnız squash** (merge commit ve rebase kapalı)
- [ ] Merge sonrası dal otomatik silinir
- [ ] Fork PR'larının workflow çalıştırması kapalı
- [ ] Yayınlama workflow'u varsa gerekli yazma izni verildi
- [ ] Gerekli gizli değerler tanımlandı ve `Docs/CI_CD_SETUP.md` §3.2'ye yazıldı

      > Bu satırda İngilizce terim bilinçli olarak kullanılmadı: sır guard'ı anahtar adlarını çıplak sözcük olarak eşleştirir ve `=`/`:` taşımayan satırın tamamını "değer" sayar; terimi taşıyan her eklenen satır (ör. kutusu işaretlenen bu satır) commit'te bloklanırdı. Alıntı satırları guard'ın yorum-atlama kuralına girer.

---

## 7. Süreç başlangıcı

- [ ] `CLAUDE.md` okundu — ajan giriş noktası doğru dosyaları işaret ediyor
- [ ] `Docs/00_PROJECT_METHODOLOGY.md` proje sahibiyle birlikte gözden geçirildi
- [ ] **İkinci AI erişim yöntemi belirlendi** ve aşağıdaki kayıt tablosuna yazıldı — script / web arayüzü / API. Kalite döngüsünün üç ayağından biri cross-review'dur (`00 §C.5`, *"üçü birbirinin yerine geçmez"*); yöntem atanmazsa ilk dokümanın kalite döngüsü **yarım** kalır.
  - **Birincil yöntem** fiilen kullanılan yöntemdir — kâğıt üstünde seçilen değil. Kullanılan yöntem değişirse kayıt güncellenir.
  - **Yedek yöntem** de yazılır; yalnız sağlık çağrısını (boş bir klasörde dosya okutma, model açıkça verilmiş) geçerse kullanılır.
  - Kural (`00 §C.5`): model her çağrıda açıkça verilir, otomatik seçim yok; tur iki modele bölünmez — birincilin kullanım sınırı tur ortasında dolarsa tur yedekle **baştan** koşar; ana ajanın model ailesi ikinci model olamaz. İkinci model tek bir giriş betiğiyle çağrılır.
  - İkinci modelin koşum biçimi **web aramasını kapatmaz**: yasal ya da güncel bilgiye dayanan iddiaları resmî kaynağa karşı doğrulayabilmelidir.

  > Referans projede birincil/yedek ayrımı ilk önerildiğinde proje sahibi bu dosyanın olduğu gibi kalmasını seçti; ikinci model kuralı (sıra, sağlık çağrısı, tur bölünmezliği) yazılınca birincil ve yedek satırları kurulum belgesine girdi.
- [ ] Paylaşılan ajan ayarları gözden geçirildi (`.claude/settings.json` izlenir; `settings.local.json` kişiseldir)
- [ ] `Docs/PRODUCT_DISCOVERY_STATUS.md` açıldı, doküman durumu tablosu hazır
- [ ] `Docs/PLAYBOOK_FEEDBACK.md` açıldı: başlıktaki proje adı ve "Son güncelleme" tarihi, kurulduğu playbook sürümü ve tamlık ağı komutlarındaki `<kurulum-commit>` / `<kurulum-tarihi>` yer tutucuları dolduruldu (`00 §K.1`)
- [ ] İlk oturum `.claude/checklists/document-stage.md` ile başlatıldı (Aşama 1 — Product Discovery)
- [ ] Bu dosyadaki tamamlanan maddeler commit'lendi (`chore: setup`)

---

## 8. Kurulum sonrası doğrulama

| # | Kontrol | Nasıl |
|---|---|---|
| 1 | CI yeşil ve **gerçekten bir şey çalıştırıyor** | PR açıp job loglarına bak — "adım atlandı" uyarısı kalmamalı. Tek istisna `E2E_MAIN_CMD=PENDING` uyarısı (E2E katmanı henüz yok, §4); bu durum kayıt tablosuna yazılır ve faz kapısı onu açık risk olarak izler |
| 2 | `SETUP_COMPLETE=true` | `.github/ci-commands.env` — boş komut kalmadı; her anahtar gerçek komut, `NOT_APPLICABLE` ya da (yalnız `E2E_MAIN_CMD`) `PENDING` |
| 3 | Hook'lar aktif | `git config core.hooksPath` |
| 4 | Direct push bloklanıyor | `git push origin main` |
| 5 | Guard job çalışıyor | Ana dala bir PR merge edip Actions'ta `0. Guard` sonucuna bak |
| 6 | Sır guard'ı çalışıyor | Sahte bir `API_KEY=...` satırını stage'leyip commit dene → bloklanmalı |
| 7 | **Kurulum yer tutucusu kalmadı** | Aşağıdaki komut boş dönmeli — muafiyet tablosu altta |
| 8 | Tarih yer tutucusu kalmadı | `grep -rn 'YYYY-AA-GG' Docs/ .claude/` — yalnız **şablon** dosyalarında (`_TEMPLATE*.md`) kalmalı |
| 9 | İkinci AI atandı | Aşağıdaki kayıt tablosunda birincil ve yedek yöntem satırları dolu |
| 10 | Kullanıcı düzeyi kit kurulu | `user-kit/README.md`'deki kontrol yolu; kayıt tablosunda kit satırı dolu |

**Kontrol 7 komutu:**

```bash
grep -rn '`<[^>]*>`' Docs/ .claude/ \
  | grep -vE '_TEMPLATE|IMPLEMENTATION_STATUS|STATUS_CHANGELOG|DEBT_CLOSURE_PLAN|memory/MEMORY|/skills/'
```

> **Desen neden jenerik.** İleride eklenecek her yer tutucuyu otomatik kapsar. Belirli bir dizeyi (`<PROJE>`) aramak, o dizeyi bilmeyen yeni bir yer tutucuyu ağdan kaçırır — O-1 bulgusunun kaynağı buydu.
>
> **Muafiyet neden dosya bazlı.** Muaf dosyaların yer tutucuları kuruluma değil, aşağıdaki kapıya aittir — sahipsiz yer tutucu yasaktır (GUARDRAILS §5). Muafiyet **dosya** bazlıdır, dize bazlı değil: muaf olmayan bir dosyaya eklenen **yeni** bir yer tutucu ağa takılmaya devam eder.
>
> | Muaf | Yer tutucuyu dolduran kapı |
> |---|---|
> | `_TEMPLATE*.md` | Şablon — hiç doldurulmaz |
> | `IMPLEMENTATION_STATUS.md` | İlk task doğrulaması |
> | `STATUS_CHANGELOG.md` | İlk status taşıması (biçim örneği) |
> | `DEBT_CLOSURE_PLAN.md` | Dönem 3 — borç kapatma (00 §I) |
> | `.claude/memory/MEMORY.md` | Doküman döneminde her adımın `docs:` PR'ı, Implementation döneminde faz kapısı kayıt PR'ı (00 §G.4). "Proje Özeti" bloğu bunun istisnası — onu §1'in checkbox'ı kurulumda kapatır |
> | `.claude/memory/MEMORY_ARCHIVE.md` | Biçim örneği — doldurulmaz; ilk taşımada (Güncel Durum paragrafı arşive taşınırken) altına gerçek bölüm eklenir (00 §G.2). Kontrol 7 komutundaki `memory/MEMORY` deseni bu dosyayı da kapsar |
> | `.claude/skills/*.md` | Çıktı biçimi örnekleri — doldurulmaz |
>
> `SETUP.md` taramaya **dahil değildir**: §1 ve §8'deki `<PROJE>` geçişleri yer tutucu değil, yer tutucuyu *tarif eden* talimattır. Kurulumda temizlenmesi gereken asıl hedef `.claude/CONTEXT.md` §1/§3'tür.

---

## Doldurulan parametreler (kayıt)

| Parametre | Değer | Tarih |
|---|---|---|
| Proje adı | | |
| Teknoloji yığını | | |
| Dal koruma rejimi | A / B | |
| Dal koruma kanıtı | | |
| Korunan dallar | | |
| İkinci AI (cross-review) — birincil yöntem *(araç, açık model adı, giriş betiği, koşum biçimi)* | | |
| İkinci AI — yedek yöntem *(araç, açık model adı, sağlık çağrısı koşulu)* | | |
| Kullanıcı düzeyi kit *(kurulu sürüm, bu projenin eklendiği proje listeleri)* | | |
| `SETUP_COMPLETE=true` tarihi | | |
| `E2E_MAIN_CMD` durumu *(gerçek komut / `NOT_APPLICABLE` / `PENDING` — `PENDING` ise kuracak task)* | | |
