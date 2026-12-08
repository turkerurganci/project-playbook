# Kullanıcı Düzeyi Kit (user-kit)

**Playbook sürümü:** v2.0.0 · **Son güncelleme:** 2026-12-08

> Ajan oturumlarını makine düzeyinde denetleyen bekçiler, ortak kitaplıklar, araçlar ve testler. Makineye **bir kez** `~/.claude` altına kurulur ve o makinedeki her projenin oturumunda çalışır. Proje deposuna girmez.

---

## Kit nedir

Playbook'un kuralları yazılıdır (metodoloji, talimatlar, skill'ler). Bu kit, o kurallardan **ajanın kendi araç çağrısında** tutulabilenleri zorlar: alt ajan model/efor seçimi, büyük dosyanın bütün okunması, kabukta heredoc, işçinin merge etmesi, CI'ı yanlış yoklama, paralel task sırası gibi. Kural yalnız hatırlatıldığında ajanlar onu tekrar tekrar çiğnedi; bekçi çağrıyı reddedince çiğneme durdu.

Kit **kullanıcı düzeyindedir**: Claude Code'un `~/.claude/settings.json` dosyasına bağlanır, bütün projelerde aynı kural dosyasını (`~/.claude/rules/agent-rules.json`) okur. Projeye özgü kısımlar (yardımcı düzeni, paralel task, satır sonu denetimi, playbook adayı) yalnız kural dosyasındaki proje listesine yazılan projelerde çalışır; **listeler boş başlar**.

### Katman modelindeki yeri

| | Proje düzeyi oturum hook'ları (`.claude/hooks/`) | Bu kit (`~/.claude/hooks/`) |
|---|---|---|
| Katman | L4 | L5'in makinedeki kolu (`00 §A.4`) |
| Davranış | Hatırlatır, **bloklamaz** | **Engeller**: araç çağrısını reddeder (`permissionDecision: deny`) ya da araca hata geri bildirimi verir (exit 2) |
| Kapsam | Tek repo | Makinedeki bütün oturumlar (proje listesine bağlı kurallar hariç) |
| Kural evi | Kural L1–L4'te yazılıdır | Kural L1–L4'te yazılıdır: bekçi kuralın yerine geçmez, yazılı kuralı zorlar |

Bekçi engellediğinde ajana nedenini ve doğru yolu söyler (ileti Türkçedir). Bekçi bir kuralın **tek evi değildir**: zorladığı her kural metodolojide, talimatlarda ya da skill'lerde yazılıdır; yardımcı düzeni talimatı (`user-kit/helper/`) yalnız işletim ayrıntısını taşır. L5'in repo kolu (`scripts/git-hooks/`, CI) commit/push anında çalışır; kit onun yerine geçmez, onu atlatmayı engeller.

---

## Bileşenler

### Bekçiler (`hooks/`)

| Dosya | Olay | Ne yapar | Engel biçimi |
|---|---|---|---|
| `subagent-model-guard.js` | PreToolUse `Agent` | Açıklama etiketle başlar; model ve efor etikete uyar; doğrulama işi doğrulama etiketi taşır, fork ile açılmaz; talimat uzunluğu sınırı; yapım/kapanış talimatı CI izletmez; yeniden doğrulama daraltılmaz | deny |
| `sendmessage-guard.js` | PreToolUse `SendMessage` | Bitmiş ve geçmişi büyük ajana devam mesajı yok (her adımda bütün geçmiş yeniden okunur) | deny |
| `command-guard.js` | PreToolUse `Bash` `PowerShell` `Monitor` | `gh run watch` yok; `docker ... prune` yok, `docker rm` `-v`'siz yok; git bekçisini atlatma (ortam değişkeni, `-c core.hooksPath`, `--no-verify`) yok; Bash'te heredoc, here-string, `python -c` / `node -e` yok (commit/PR metni hariç); yapım/kapanış alt ajanı dal CI'ını yoklamaz | deny |
| `context-guard.js` | PreToolUse her araç | Büyük dosya `offset`/`limit`'siz okunmaz, borusuz dökülmez; alt ajan bağlam sınırını aşınca yalnız bitirme araçları açık kalır | deny |
| `helper-guard.js` | PreToolUse `Agent` `Bash` `PowerShell` `Monitor` `Write` `Edit` `NotebookEdit` | Yönetici yardımcı düzeni: yardımcıyı yalnız ana oturum açar, aynı anda tek; yardımcı arka planda iş başlatmaz; kontrolcü ajan açmaz; işçi merge edemez; bekçi günlüğüne alt ajan yazamaz; adım başına doğrulayıcı sınırı; paralel task sırası | deny |
| `helper-stop-guard.js` | SubagentStop | Yardımcı durma kaydı yazmadan ve `done` adımlarının PR'ı merge edilmeden bitemez (en çok `stopBlockMax` kez) | block |
| `merge-audit.js` | PostToolUse / PostToolUseFailure `Bash` `PowerShell` | Merge sonrası alt ajan ve belirteç denetimi; yardımcı düzeninde MERGE kaydı; başarılı merge'den sonra yerel ana dalı yalnız ileri sararak günceller | bağlam (engellemez) |
| `parallel-watch.js` | PostToolUse `Agent` | Yardımcının turu dönünce, en çok 10 dakikada bir: boşta PR, çakışma, eski baş commit, backlog numarası çakışması, kırmızı ana dal CI'ı, boş yer + hazır task. Sorun yoksa sessiz | exit 2 |
| `cr-guard.js` | PostToolUse `Write` `Edit` `NotebookEdit` | Listedeki projelerde yazılan dosyada CR (`\r`) varsa düzelttirir | exit 2 |
| `playbook-candidate-guard.js` | PostToolUse `Write` `Edit` | İzlenen kural dosyası değişip aday listesi güncellenmediyse süreç iyileştirmesini aday listesine yazdırır | exit 2 |
| `session-rules-reminder.js` | SessionStart | Kural dosyasındaki kontrol listesini her oturumun bağlamına koyar | bağlam |

Bekçiler hata durumunda iki davranıştan birini seçer: model, SendMessage ve komut bekçisi kural dosyasını okuyamazsa **reddeder** (`onFailure: block`); öteki bekçiler **sessiz geçer** (işi durdurmaz) ve hatayı günlüğe yazar.

### Kitaplıklar (`hooks/lib/`)

| Dosya | İçerik |
|---|---|
| `rules.js` | Kural dosyası okuma, Türkçe harf katlama, günlük, hook çıktısı |
| `helper.js` | Yardımcı düzeni: düğme, rol, canlı yardımcı, kilit, doğrulayıcı sayacı, durum dizini dosya adları |
| `merge-detect.js` | Merge komutu algılama (doğrudan, kabuk içinde, betik içinde, API ile) |
| `parallel.js` | Plan ve tracker'dan açık faz, hazır ve çalışan task hesabı |

### Araçlar (`hooks/tools/`)

| Dosya | Kullanım |
|---|---|
| `switch.js` | Yardımcı düzeninin tek düğmesi: `node switch.js on \| off \| status [--state <dizin>]`; önce kural ve ayar dosyasını yedekler |
| `helper-check.js` | Her devirde ana oturumun koştuğu denetim: `node helper-check.js --session <id> [--since <ISO>] [--project <klasör>]`; son satır `TAMAM` ya da `SORUN` |
| `helper-dead.js` | Ana oturumun durdurduğu yardımcıyı ölü işaretler: `node helper-dead.js <agent-id> [--session <id>]` |
| `ready-tasks.js` | Açık fazda şimdi başlatılabilecek task'lar: `node ready-tasks.js [--json]` (proje kökünden) |
| `ci-wait.js` | Bir PR'ın CI sonucunu ön planda en çok ~150 sn bekler; dış kesintiyi kod hatasından ayırır: `node ci-wait.js <pr> <owner/repo>` |
| `collect-evidence.js` | Yardımcı düzeni denemesinin kanıtını toplar: `node collect-evidence.js <etiket> [--session <id>] [--repo <owner/repo>]` |
| `commands.js` | Bir ajan dökümündeki kabuk komutlarını listeler (teşhis) |
| `json-check.js` | JSON dosyalarının ayrıştırıldığını denetler |
| `wait.js` | Ön planda N saniye bekler (deneme aracı) |

### Öteki dosyalar

| Yol | İçerik |
|---|---|
| `hooks/deploy.js` | Güvenli yayın betiği (aşağıda) |
| `hooks/test/run-tests.js`, `hooks/test/kit-tests.js` | Bekçi ve araç testleri |
| `rules/agent-rules.json` | Tek kural kaynağı (aşağıda) |
| `settings.hooks.json` | `settings.json`'a eklenecek hook bağlantıları (`{{HOOKS_DIR}}` kurulumda çözülür) |
| `install.js` | Kurulum betiği |
| `helper/` | Yönetici yardımcı düzeninin talimatı, işçi talimatı şablonları ve işletim kuralları (süreç içeriği; bekçilerin zorladığı düzenin yazılı hâli) |
| `skills/`, `CLAUDE.md` | Doğrulama skill'i ve genel kural parçası |

---

## Kurulum

Gereken: Node.js 18+, `git`, `gh` (GitHub CLI; yardımcı düzeni ve CI araçları için).

```bash
node user-kit/install.js --dry-run                 # ne kopyalanacak, ne yedeklenecek
node user-kit/install.js                           # ~/.claude'a kurar
node user-kit/install.js --target /baska/dizin     # başka bir yapılandırma dizinine
```

Betik:

- `hooks/` altını `<hedef>/hooks/`'a, `skills/` altını `<hedef>/skills/`'e, `helper/` altını `<hedef>/helper/`'a kopyalar.
- Kural dosyasını yalnız hedefte yoksa kopyalar; varsa korur (proje listelerin içindedir). Kitinkini almak için `--force-rules`.
- Var olan ve farklı bir dosyanın üstüne yazmadan önce onu `<hedef>/kit-backup/<zaman>/` altına kopyalar. Aynı dosyaya dokunmaz.
- `settings.hooks.json`'ı hook yolu çözülmüş hâliyle `<hedef>/settings.hooks.json` olarak yazar.
- `settings.json`'ı ve `CLAUDE.md`'yi **değiştirmez**; birleştirmeyi sen yaparsın.

Kurulumdan sonra:

1. `<hedef>/settings.hooks.json` içindeki `hooks` girdilerini `<hedef>/settings.json` dosyasının `hooks` alanına ekle. Aynı olay altında var olan girdileri silme, yanlarına ekle.
2. `CLAUDE.md` genel kural parçasını kendi `~/.claude/CLAUDE.md` dosyana ekle.
3. Kural dosyasında kitin çalışacağı projeleri yaz (aşağıdaki tablo).
4. Testleri koş: `node ~/.claude/hooks/test/run-tests.js`. Son satır `Hook testleri: N gecti, 0 kaldi.` olmalı.

Proje SETUP'ında "makinede kurulu değilse kur" adımı bu bölüme bakar. Kurulu mu diye bakmak için: `~/.claude/hooks/subagent-model-guard.js` ve `~/.claude/rules/agent-rules.json` var mı, `settings.json`'da `subagent-model-guard` geçiyor mu.

---

## Ayar dosyası (`rules/agent-rules.json`)

Bütün bekçilerin tek kural kaynağıdır. Kural değişikliği yalnız burada yapılır; bekçi kodu değişmez. `_comment*` anahtarları açıklamadır.

| Anahtar | Kullanan | Anlam |
|---|---|---|
| `tags` | model bekçisi | Etiket → `models`, `efforts`, `description`; isteğe bağlı `noCiWatch`, `forkOnly`, `requiresHelperMode`, `promptMustContain`, `promptMustNotContain` |
| `validationTags` | model, yardımcı, merge denetimi | Doğrulama sayılan etiketler |
| `maxPromptChars` | model bekçisi | Alt ajan talimatının en çok uzunluğu |
| `ciWatchPatterns` | model bekçisi | `noCiWatch` etiketinin talimatında yasak CI izleme kalıpları |
| `strongValidationPatterns` | model bekçisi | Talimatı doğrulama işi yapan ifadeler |
| `sendMessageMaxTranscriptBytes` | SendMessage bekçisi | Bitmiş ajana devam mesajı için geçmiş sınırı |
| `readMaxBytesWithoutRange` | bağlam bekçisi | Bu boyuttan büyük dosya aralıksız okunmaz |
| `subagentContextCapTokens`, `tagContextCaps` | bağlam bekçisi, merge denetimi | Alt ajan bağlam sınırı (genel ve etiket başına) |
| `contextCapAllowedCommands` | bağlam bekçisi | Sınırda serbest kalan kabuk komutları |
| `verifierMaxPerStep`, `verifierWarnPerStep` | yardımcı bekçisi, merge denetimi | Adım başına doğrulayıcı sınırı ve uyarı eşiği |
| `helperMode` | yardımcı bekçileri, araçlar | `enabled` (tek düğme), `projects`, `helperTag`, `stateDir`, `staleMinutes`, `stopBlockMax`, `stopReasons`, `repos` |
| `parallelTasks` | yardımcı bekçisi, paralel izleme, `ready-tasks.js`, merge denetimi | `enabled`, `projects`, `cap`, `repoDir`, `repo`, `workerTags`, `listIdPrefix`, `requiredPrompt`, `lightValidationTags`, `plan`, `tracker`, `backlog`, `fetchEverySec` |
| `crGuardProjects`, `crGuardSkipExt` | CR bekçisi | LF kullanan proje kökleri; CRLF'in meşru olduğu uzantılar |
| `playbookCandidate` | aday bekçisi | `watch` (izlenen kural dosyaları), `candidateFile` (aday listesi), `windowMin` |
| `gitGuardEnvPrefix` | komut bekçisi | Repo git bekçilerinin atlatma ortam değişkeni öneki (playbook'ta `PB_`) |
| `checklist` | oturum hatırlatıcısı | Her oturumun başında bağlama konan kural listesi |

**Proje listeleri boş başlar:** `helperMode.projects`, `helperMode.repos`, `parallelTasks.projects`, `crGuardProjects`, `playbookCandidate.watch`. Proje anahtarı Claude Code'un `~/.claude/projects/` altındaki klasör adıdır (proje yolundan türer; örnek: `c--work-myapp`). `crGuardProjects` ve `playbookCandidate` mutlak dosya yolu alır.

### Durum dizini (`helperMode.stateDir`)

Yardımcı düzeninin bekçilerle paylaştığı dosyalar. Adlar ve alanlar yardımcı talimatıyla ([`helper/`](helper/)) ortaktır; biri değişirse öteki de değişir (kodda tek yer: `hooks/lib/helper.js` > `STATE_FILES`).

| Dosya | İçerik |
|---|---|
| `work-list.json` | `{ list_id, steps: [{ id, name, status: waiting \| running \| done, pr, repo, merge_sha, task_file }] }` — `list_id` dönem/aşama kimliğidir; paralel kurallar yalnız `listIdPrefix` ile başlayan kimlikte çalışır |
| `stop-record.json` | `{ reason: full \| question \| review \| done, time, last_merge_sha, unfinished_work, next_step, task_file, question, summary }` — `full` bağlam eşiği, `question` kullanıcıya gidecek soru, `review` geri dönüşü zor seçim, `done` görev bitti |
| `progress.md` | İlerleme günlüğü |
| `dead-helpers.json` | `helper-dead.js`'in ölü işaretlediği yardımcılar |
| `parallel/<list_id>/<task>.json` · `.money` · `.waiting` | Başlatılan task, para task'ı, başka PR'ı bekleyen task (`.waiting` içindeki ilk öteki task kimliği ✓ olunca kendiliğinden düşer) |
| `auto-merge/<pr>.json` | Otomatik birleştirici kullanılıyorsa onun işareti |
| `.helper-lock` · `.stop-blocks.json` · `.check-since` · `.parallel-fetch` · `.parallel-watch` | Bekçilerin iç dosyaları; elle yazılmaz |

---

## Güvenli yayın akışı (staging → test → canlı)

Canlı bekçi **yerinde düzenlenmez**. Bozuk bir bekçi `onFailure: block` ile bütün kabuk çağrılarını, çalışan alt ajanlarınki dahil, düzeltilene kadar durdurur.

1. Değiştirilecek dosyayı `~/.claude/hooks/staging/<aynı yol>` altına koy ve orada düzenle.
2. `node ~/.claude/hooks/deploy.js` çalıştır. Betik:
   - canlı dosyaları staging'e tamamlar (staging'dekiler korunur),
   - staging'deki her dosyayı `node --check` ile derler,
   - testleri staging üzerinde koşar (`HOOKS_DIR`),
   - hepsi geçerse değişen dosyaları ve kural/ayar dosyasını yedekleyip canlıya kopyalar,
   - testleri canlıda bir kez daha koşar; kalırsa değişen dosyaları yedekten geri alır.
3. Herhangi bir adım kalırsa canlıya hiçbir şey yazılmaz.

Kural değişikliği (`agent-rules.json`) bekçi kodu değiştirmez; yine de değişiklikten sonra testler koşulur. Yeni bir bekçi ya da araç eklenirse `deploy.js` > `FILES` listesine ve testlere eklenir.

Testler canlı dosyalara dokunmaz: kural dosyası geçici dizine kopyalanır, bekçiler o kopyayı okur; günlük, alt ajan dizini, sayaçlar ve `HOME` geçici dizindedir.

---

## Yönetici yardımcı düzeni

Bekçilerin `helperMode` ve `parallelTasks` kısımları **yönetici yardımcı düzenini** zorlar: ana oturum yalnız aracıdır, yönetici işi ayrı bir alt ajandadır (`[yonetici]`), işçileri o açar ve merge'ü o yapar. Düzenin talimatı, işçi talimatı şablonları ve işletim kuralları [`user-kit/helper/`](helper/) altındadır. Düğme kapalıyken (`helperMode.enabled: false`, kitin varsayılanı) ya da proje listede değilken bu bekçiler hiçbir şey yapmaz; adım başına doğrulayıcı sınırı ise düğmeden bağımsız çalışır.

---

## Bilinen sınırlar

- **Metin deseni:** komut ve merge algılaması metin desenine dayanır. Bir betiğin içinden günlüğü sahteleme gibi bilinen artık riskler vardır; asıl güvence `helper-check.js`'in merge kaydı ↔ GitHub karşılaştırmasıdır.
- **Merge sözcüğü geçen betik:** yardımcı düzeni açıkken işçi, içinde merge komutu metni geçen bir betiği çalıştıramaz (bekçi betiği tarar). Kitin kendi testleri de bu metni taşır: kit deposundaki testleri ana oturum ya da yardımcı koşar; kurulu kopya (`~/.claude/hooks/test`) taramadan muaftır.
- **Açıklamadaki sözcük:** model bekçisi, açıklamasında "doğrulama" geçen çağrıyı doğrulama işi sayar. Task adında bu sözcük geçiyorsa açıklamaya sözcüksüz kısa ad yazılır.
- **Harness sürümü:** hook olay adları ve girdi alanları (ör. `agent_id`, alt ajan meta dosyaları) Claude Code'a bağlıdır; harness güncellemesinden sonra testler koşulur.
