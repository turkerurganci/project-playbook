# Yönetici yardımcı düzeni — kit içeriği

**Katman:** kullanıcı düzeyi kit | **Sürüm:** v2.0.0 | **Son güncelleme:** 2026-12-08

Bu klasör, uzun ve çok adımlı işlerin (doküman aşamaları, implementation fazları) **yönetici yardımcı düzeniyle** yürütülmesi için şablonları ve işletim kurallarını taşır. Kurulumda `~/.claude/helper/` altına kopyalanır; bir projede düzen açılınca şablonlardan o projenin talimatları üretilir.

## Düzen nedir

- **Ana oturum yalnız aracıdır.** Kullanıcıyla konuşur, yardımcıyı açar, yardımcının sorusunu kullanıcıya iletir, bekçi uyarılarını bildirir. Merge, işçi açma, kayıt güncelleme ana oturumun işi değildir.
- **Yönetici ayrı bir alt ajandır** (`[yonetici]`, güçlü model): sıradaki adımı temiz bağlamlı işçilere verir, PR'ların CI'ını bekler, doğrulamayı açar, kuralın izin verdiği merge'leri yapar, kayıtları günceller ve sıradakine geçer. Bağlamı dolunca durma kaydını yazıp biter; yenisi kaldığı yerden sürer.
- **Düzen kalıcıdır.** Kullanıcı bir projede düzeni açtıktan sonra her dönemde açık kalır, açılışta yeniden sorulmaz; adım bitince sıradaki adım sorulmadan başlar. Düzen tek düğmeyle (kitin düğme aracı) açılır ve kapanır; açık olduğu projeler kitin ayar dosyasındaki listededir (kurulumda boş).
- **Bekçiler zorlar:** yardımcı etiketi yalnız düzen açıkken kabul edilir; durma kaydı yazılmadan yardımcı bitemez; paralel task, doğrulayıcı sayısı ve bağlam sınırı bekçidedir. Bekçilerin listesi ve ayarları kitin README'sindedir.

**Neden:** Yöneticinin işi uzun bir oturum bağlamı ister ve ana oturumun bağlamını doldurur; ana oturum dolunca kullanıcıyla bağ da kopar. Yönetici ayrı ajanda olunca ana oturum hafif kalır, yönetici bağlamı dolduğunda kayıtlardan devralınır.

## Projedeki karşılığı

Düzenin proje tarafı (ne zaman açık, merge yetkisinin kapsamı, doğrulamanın kimde olduğu, alt ajan koşum kuralları) projenin `.claude/INSTRUCTIONS.md`'sindedir: Onay ekonomisi > "Yönetici yardımcı düzeni" ve "Alt ajanların koşumu"; Implementation çalışma modeli > "Task bazlı ilerleme" ve "Doğrulama döngüsü". Bu klasör o kuralların **nasıl işletileceğini** taşır; aynı kuralı yeniden yazmaz.

## Dosyalar

| Dosya | Ne |
|---|---|
| [`helper-instructions.md`](helper-instructions.md) | Yardımcının ortak talimatı (şablon) — rol, kalıcı dosyalar, başlarken, çalışma kuralları, bitiş |
| [`operating-rules.md`](operating-rules.md) | Düzenin işletim kuralları — durulacak yerler, kullanıcı yerine karar, paralel task, ajan grupları, merge ve birleştirme, worktree, düşme ve devir, talimat üretimi |
| [`task-file-implementation.md`](task-file-implementation.md) | Implementation dönemi görev dosyası (şablon) — task döngüsü, öz denetim, faz kapısı |
| [`templates/build-worker.md`](templates/build-worker.md) | Yapım işçisi talimatı |
| [`templates/continue-worker.md`](templates/continue-worker.md) | Bölünen işçinin devamı |
| [`templates/validation.md`](templates/validation.md) | Task doğrulama talimatı |
| [`templates/merge-queue.md`](templates/merge-queue.md) | Sıralı birleştirme (yalnız kayıt belgesi çakışması) |
| [`templates/code-merge.md`](templates/code-merge.md) | Kod çakışması olan PASS dalının birleştirilmesi |

## Şablonu projeye uyarlama

1. `helper-instructions.md` ve `task-file-implementation.md` projenin yardımcı durum klasörüne kopyalanır (kitin ayar dosyasındaki yardımcı düzeni girdisinin gösterdiği klasör); yer tutucular doldurulur.
2. İşçi şablonları da aynı klasöre kopyalanır; projeye özgü komutlar (derleme, test, biçim denetimi), port aralığı, kaynak adı öneki, sır bekçisinin bilinen yanlış pozitifleri ve sık FAIL nedenleri bir kez doldurulur. Task'a özgü yer tutucular (task kimliği, dal, PR, head) her talimat üretiminde doldurulur.
3. Yer tutucular `@UPPER_SNAKE@` biçimindedir (İngilizce, büyük harf, alt çizgi). Üretilen her talimat, ajan açılmadan önce doldurulmamış yer tutucu için taranır (`operating-rules.md` > "Talimat üretimi").

### Ortak yer tutucular

| Yer tutucu | Anlam |
|---|---|
| `@PROJECT_NAME@` | Proje adı |
| `@REPO_SLUG@` | Barındırma servisindeki depo (`sahip/depo`) |
| `@REPO_DIR@` | Yerel depo yolu |
| `@STATE_DIR@` | Yardımcının durum klasörü |
| `@KIT_DIR@` | Kitin kurulu olduğu klasör (`~/.claude`) |
| `@MAIN_BRANCH@` | Ana dal |
| `@TASK_ID@`, `@TASK_TITLE@`, `@BRANCH@`, `@PR@`, `@HEAD_SHA@`, `@ROUND@` | Task'a ve tura özgü değerler |
| `@BACKLOG_ID_RANGE@` | Bu işçiye ayrılan ertelenen iş kaydı numara aralığı |
| `@RESOURCE_PREFIX@` | İşçinin açtığı konteyner, geçici klasör vb. kaynakların ad öneki (task kimliğini içerir) |
| `@RESERVED_PORTS@` | Projede başka işe ayrılmış port aralıkları |
| `@CONTAINER_LIMITS@` | Konteyner CPU ve bellek sınırı (ör. `--cpus 2 --memory 2g`) |
| `@BUILD_STEPS@`, `@UNIT_TEST_STEPS@`, `@INTEGRATION_TEST_STEPS@`, `@FORMAT_CHECK@` | Projenin derleme, test ve biçim komutları — parçalı, her biri ayrı çağrı |
| `@INTEGRATION_TIMEOUT_SEC@` | Entegrasyon sınıf koşusunun ayrı, uzun süre sınırı |
| `@PREBUILD_CACHE_STEP@` | (Varsa) pahalı bir ön derlemenin önbellek anahtarıyla bir kez kurulması |
| `@COMMIT_GUARD_FALSE_POSITIVES@` | Commit sır bekçisinin sır sandığı adlar ve yerine kullanılacak adlar |
| `@FREQUENT_FAIL_REASONS@` | Sık FAIL nedenleri listesinin en sık beş satırı |
| `@REQUIRED_PHRASE@` | Bekçinin işçi görev metninde aradığı zorunlu ifade (kitin ayar dosyası; varsayılan "öz denetim") |
| `@TIME_BUDGET_MIN@` | İşçi süre bütçesi (dakika) |
| `@HANDOVER_LIMIT@` | İşçi devir eşiği (belirteç) — sert sınırın bir tam iş adımı altında |
| `@VALIDATOR_READ_STOP@` | Doğrulayıcının yeni okumayı bırakıp rapora geçtiği bağlam büyüklüğü (devir eşiğinin altında) |

### Yardımcı talimatı ve görev dosyası

| Yer tutucu | Anlam |
|---|---|
| `@PERIOD@` | Dönem: "Doküman dönemi — <aşama adı>" ya da "Implementation dönemi" |
| `@TASK_FILE@`, `@HELPER_INSTRUCTIONS_FILE@` | Görev dosyasının ve ortak talimatın durum klasöründeki adı |
| `@OPEN_MODES@` | Projede kalıcı açık modlar (toplu onay, ⚠ öneriyle kayıt, yardımcı düzeni, merge yetkisi kapsamı) |
| `@TRACKER@` | Dönemin tracker'ı (`Docs/PRODUCT_DISCOVERY_STATUS.md` ya da `Docs/IMPLEMENTATION_STATUS.md`) |
| `@HELPER_HANDOVER_LIMIT@` | Yardımcının durma eşiği (bekçinin yardımcı için sert sınırının altında) |
| `@PHASE_RANGE@` | Görev dosyasının kapsadığı fazlar |
| `@FREQUENT_FAIL_FILE@` | Sık FAIL nedenleri dosyası |
| `@PLAYBOOK_CANDIDATES_FILE@` | Playbook aday listesi (kitin aday listesi bekçisinin izlediği dosya) |
| `@DECISION_MODE@` | "Durulacak yerler" ya da "kullanıcı yerine karar" dönemi (`operating-rules.md` §2, §3) |

### Talimata özgü

| Yer tutucu | Şablon | Anlam |
|---|---|---|
| `@HANDOVER_NOTE_PATH@`, `@WIP_NOTE@`, `@CONT_NO@` | `continue-worker.md` | Devir notu yolu; düşen işçinin geçici commit notu; devam sırası |
| `@PLAN_LINE@`, `@MERGED_TREE_NOTE@`, `@HANDOVER_FROM_PREVIOUS@` | `validation.md` | Plan satırı; birleşik ağaç satırı; önceki turun devir notu |
| `@MERGE_LIST@` | `merge-queue.md` | Sıralı dal listesi |
| `@CONFLICT_FILES@` | `code-merge.md` | Kod çakışması olan dosyalar |

## Durum dosyaları

Yardımcının durum klasöründe dört kalıcı dosya bulunur. Dosya adları ve alan adları bekçilerin okuduğu biçimdedir; kesin adlar kitin README'sindedir. İçerikleri:

- **İş listesi** (JSON): `list_id` (bekçiler implementation dönemini bu kimliğin önekinden tanır) ve `steps` — her adımda kimlik (`id`), ad (`name`), durum (`status`: `waiting` / `running` / `done`), PR (`pr`), depo (`repo`), merge SHA (`merge_sha`), görev dosyası (`task_file`). **Adım ancak PR'ı merge edilince `done` olur.**
- **İlerleme günlüğü** (Markdown): her olaydan sonra 1–3 satır, başında komutla alınmış saat (`date -Iseconds`; tahmin edilmez): adım, ne oldu, sıradaki.
- **Durma kaydı** (JSON): yardımcı bitmeden önce mutlaka yazılır (bekçi zorlar) — neden (`reason`: `full` / `question` / `review` / `done`), zaman (`time`), son merge SHA (`last_merge_sha`), yarım işler (`unfinished_work`: task, dal, PR, CI, doğrulama durumu), sıradaki adım (`next_step`), görev dosyası (`task_file`), soru (`question`, tam metin), özet (`summary`).
- **Öneriyle kaydedilen kararlar** (Markdown): ⚠ kararlar ve kullanıcı yerine verilen kararlar, dönem/faz başlığı altında, her biri tek sade cümle; kullanıcıya dönem sonunda topluca gösterilir.

JSON durum dosyaları BOM'suz yazılır (yazma aracıyla); BOM ekleyen kabuk komutlarıyla yazılan kaydı bekçi reddeder.
