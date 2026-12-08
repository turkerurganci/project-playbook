# Proje Bağlamı ve Klasör Haritası

**Katman:** L3 | **Playbook:** v1.2.0 | **Son güncelleme:** 2026-12-08

---

## 0. Bu dosyanın kuralı — önce oku

**Burada dosya listesi tutulmaz.** Yalnızca **klasör düzeyinde rol** yazılır: "bu klasör neye yarar, içine ne konur, kim günceller".

**Neden:** Dosya-bazlı envanter elle bakım gerektirir ve **kaçınılmaz olarak donar**. Bir referans projede bu dosya ~230 satırlık dosya envanteriyle başladı, ilk 25 task'lık dönemde donup kaldı; sonraki ~90 task'ın çıktıları hiç eklenmedi ve dosya yanıltıcı hâle geldi — hâlâ yer tutuyordu ama artık doğru değildi.

Bir dosyanın nerede olduğunu öğrenmek için dosya sistemine bak. Bir klasörün **ne için** olduğunu öğrenmek için buraya bak.

---

## 1. Proje kimliği

| Alan | Değer |
|---|---|
| Proje adı | `<SETUP'ta doldurulur>` |
| Tek cümlelik tanım | `<SETUP'ta doldurulur>` |
| Mevcut dönem | `<Doküman üretimi / Implementation / Borç kapatma / Kapanış>` |
| Teknoloji yığını | `<SETUP'ta doldurulur>` |
| Dal koruma rejimi | `<discipline-only / sistem-enforced — SETUP'ta belirlenir>` |

---

## 2. Klasör haritası

### Kök

| Yol | Rol | Kim günceller |
|---|---|---|
| `CLAUDE.md` | AI giriş noktası — her oturumda okunacak dosyaların listesi | Onayla (GUARDRAILS §2) |
| `SETUP.md` | 0. gün kurulum checklist'i ve proje parametreleri | Bir kez, kurulumda |
| `README.md` | İnsan giriş noktası | Nadiren |
| `CHANGELOG.md` | Playbook sürüm geçmişi | Playbook sürümü değişince |
| `user-kit/` | Kullanıcı düzeyi kit — makineye (`~/.claude`) bir kez kurulan engelleyici ajan bekçileri, araçları, ayar dosyası, genel kural parçası, doğrulama skill'i ve yönetici yardımcı düzeninin şablonları (`helper/`); kurulum `user-kit/README.md` | Playbook sürümüyle; makinedeki kopya yalnız kitin staging → yayın akışıyla değişir |

### `Docs/` — L2, source of truth

| Yol | Rol | Kim günceller |
|---|---|---|
| `Docs/00_PROJECT_METHODOLOGY.md` | L1 metodoloji — sürecin kendisi | Onayla; öğrenim terfilerinde (00 §K) |
| `Docs/01`–`Docs/12` | Ürün, tasarım, teknik ve plan dokümanları | İlgili aşamada; sonrasında yalnız onaylı düzeltmelerle |
| `Docs/PRODUCT_DISCOVERY_STATUS.md` | Doküman üretim döneminin karar kaydı | Her karar anında |
| `Docs/IMPLEMENTATION_STATUS.md` | **Task durumu için tek otoriter kaynak** | Her task doğrulaması sonrası (validator) |
| `Docs/STATUS_CHANGELOG.md` | Status dosyasının tarihsel arşivi | Faz kapısı ve chore/kayıt PR'ları (parçaları aktarır) |
| `Docs/STATUS_CHANGELOG.d/` | Task başına changelog parçaları (`<TXX>.md`) — paralel PR'ların ortak satırda çakışmaması için | Task ve doğrulama commit'leri yazar; faz kapısı aktarıp siler |
| `Docs/DEFERRED_BACKLOG.md` | Ertelenen her işin tek listesi | Validator ve gate bulguları geldikçe |
| `Docs/DEFERRED_BACKLOG.d/` | Task başına yeni backlog kalemi parçaları (`<TXX>.md`) | Task ve doğrulama commit'leri yazar; faz kapısı aktarıp siler |
| `Docs/DEBT_CLOSURE_PLAN.md` | MVP borç kapatma iş paketleri | Borç kapatma döneminde |
| `Docs/BYPASS_LOG.md` | Disiplin bypass kayıtları | **Otomatik** (git hook) |
| `Docs/CI_CD_SETUP.md` | Pipeline ve repo ayarları kılavuzu | CI task'ında + değiştikçe |
| `Docs/DEPLOY_RUNBOOK.md` | Prod ayar/secret listesi ve deploy adımları | Entegrasyon fazından itibaren; kapanışta finalize |
| `Docs/PLAYBOOK_FEEDBACK.md` | Playbook'a geri gidecek öğrenimlerin tek listesi (00 §K.1) | Öğrenim doğduğunda; en geç aşama kapanışı ve faz kapısında |

### `Docs/*_REPORTS/` ve runbook'lar — kanıt arşivi

| Yol | Rol | Kim günceller |
|---|---|---|
| `Docs/TASK_REPORTS/` | Task başına bir rapor (`TXX_REPORT.md`); şablonlar `_TEMPLATE*.md` | Yapım chat'i taslak, validator finalize |
| `Docs/CHECKPOINT_REPORTS/` | Aşama checkpoint'leri, uçtan uca demo kayıtları ve faz gate raporları | Checkpoint / gate chat'i |
| `Docs/AUDIT_REPORTS/` | Doküman audit raporları | `/audit` |
| `Docs/CROSS_REVIEW_REPORTS/` | İkinci-AI cross-review turları | `/cross-review` |
| `Docs/INTEGRATION_RUNBOOKS/` | Dış servis kurulum runbook'ları (servis başına bir dosya) | O servise ilk bağlanan task |

### `.claude/` — L3/L4 ajan katmanı

| Yol | Rol | Kim günceller |
|---|---|---|
| `.claude/INSTRUCTIONS.md` | Oturum davranışı | Öğrenim terfilerinde |
| `.claude/GUARDRAILS.md` | Sınırlar ve yasaklar | Öğrenim terfilerinde |
| `.claude/CONTEXT.md` | Bu dosya — klasör haritası | Yeni **klasör** açıldığında |
| `.claude/skills/` | İş akışı skill'leri — her skill kendi klasöründe `<ad>/SKILL.md` (frontmatter'sız düz `.md` kayıt olmaz) | Öğrenim terfilerinde |
| `.claude/checklists/` | Skill'e dönüşmemiş işletim checklist'leri | Aynı |
| `.claude/memory/` | Proje hafızası (`MEMORY.md` snapshot'ı + `MEMORY_ARCHIVE.md` arşivi) + kişisel çalışma tercihleri | Doküman döneminde her adımın `docs:` PR'ı; Implementation'da faz kapısı kayıt PR'ı (00 §G.4) |
| `.claude/hooks/` | **Opsiyonel** oturum hook'ları (hatırlatıcı, bloklamaz — L5 değil); engelleyici ajan bekçileri burada değil, `user-kit/`'tedir | Nadiren |
| `.claude/settings.json` | Paylaşılan ajan ayarları — **izlenir** (hook kayıtları + ekip izin listesi) | Hook eklendiğinde |

### `scripts/` ve `.github/` — L5 mekanik zorlama

| Yol | Rol | Kim günceller |
|---|---|---|
| `scripts/git-hooks/` | pre-commit (sır guard'ı) + commit-msg + pre-push (3 katman) + kurulum | Nadiren; değişimi ayrı `hooks:` PR'ı ister |
| `scripts/ci/` | Yığından bağımsız CI yardımcı betikleri (imaj sabitleme denetimi, Docker bağlama yolu) ve projeye özgü CI betikleri; betik kalıbı klasörün README'sinde | CI task'ında + yeni betik eklendiğinde |
| `scripts/doc-scans/` | Doküman dönemi tarama betikleri (karar kaydı denetimi, geri işaret, Kaynak satırı, terim taraması) | Öğrenim terfilerinde |
| `.github/workflows/` | CI pipeline + (varsa) yayınlama workflow'u | CI task'ında + pipeline genişledikçe |
| `.github/ci-commands.env` | Teknoloji-spesifik CI komutları (SETUP'ta doldurulur) | Kurulumda + yeni test katmanı eklendiğinde |
| `.github/pull_request_template.md` | PR şablonu | Nadiren |
| `.github/dependabot.yml` | Bağımlılık güncelleme önerileri (sabit sürümler eskidikçe PR) | Kurulumda yığın ekosistemi eklenir |

---

## 3. Kod klasörleri

> Uygulama kodu klasörleri **projeye özeldir**. Kurulumda buraya klasör düzeyinde eklenir — dosya listesi **değil**, yalnız "bu klasör hangi katman/modül".

| Yol | Rol |
|---|---|
| `<SETUP'ta doldurulur>` | |

---

## 4. Bu dosya ne zaman güncellenir

- Yeni bir **klasör** açıldığında (yeni dosya eklendiğinde **değil**)
- Bir klasörün rolü veya sahibi değiştiğinde
- Dönem değiştiğinde (§1 tablosu)

`/handoff` skill'i bu üç koşulu kontrol eder.
