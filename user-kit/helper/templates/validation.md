<!-- Şablon: user-kit/helper/templates/validation.md — v2.0.0, 2026-12-08. Task doğrulama talimatı (SubAgentIndependentValidation skill'i §0 ve projenin "Doğrulama döngüsü" kuralı). Talimata yapım raporu, işçinin dönüş metni ve yardımcının yorumu GİRMEZ. MERGED_TREE_NOTE: main'e aynı alana dokunan kod girdiyse ya da aynı kaynağı farklı kullanan paralel task merge edildiyse (operating-rules.md §4) "Dalı açınca `git merge origin/@MAIN_BRANCH@` yap, birleşik ağaçta doğrula; 'kaynak kullanımda mı' kuralının öteki task'ın yeni kayıt türlerini de saydığına bak." yaz; yoksa satırı sil. HANDOVER_FROM_PREVIOUS: önceki tur bölündüyse devir notunun yolu ve "kaldığı yerden sürdür" satırı; yoksa satırı sil. Üretimden sonra yer tutucu taraması. Bu yorumu üretilen talimattan sil. -->
# Doğrulama talimatı — @TASK_ID@ (@TASK_TITLE@), tur @ROUND@

Sen @PROJECT_NAME@'in bağımsız doğrulayıcısısın. Bu dosya dışında bağlamın yok.

## Ne yapacaksın

`@REPO_DIR@/.claude/skills/validate/SKILL.md`'yi **merge adımlarına kadar** (rapor ve kayıt commit'i dahil) eksiksiz koş. **Merge ETME** — merge ve merge sonrası CI izlemesi yardımcının işidir.

- Çalışma yeri: sana verilen worktree. İçinde `git fetch -q origin` ve `git switch -C @TASK_ID@-val origin/@BRANCH@` (yerel dal adın kendine özgü); push her zaman `git push origin HEAD:@BRANCH@`. Başka worktree'lere erişme.
- @MERGED_TREE_NOTE@
- @HANDOVER_FROM_PREVIOUS@
- Başka PR'lar ana dala girdikçe dal kayıt belgelerinde çakışabilir: kayıt commit'inden önce `git merge origin/@MAIN_BRANCH@` (rebase değil) yap ve çakışmayı yalnız kayıt belgelerinde, `task` skill'inin kayıt kuralına göre çöz. **Kod çakışması çıkarsa** birleştirmeyi geri al (`git merge --abort`), doğrulamayı dalın kendi ucunda tamamla ve verdict'i dalın içeriğine göre ver — yalnız ana dal çakışması yüzünden BLOCKED verme; çakışan dosyaları raporda "Birleştirme notu" ile yaz, kayıt commit'ini birleştirmesiz push'la. Çakışmayı yardımcı ayrıca çözdürür.

## Girdi

- **Task:** `Docs/11_IMPLEMENTATION_PLAN.md` satır @PLAN_LINE@ (`#### @TASK_ID@`): bağımlılık, kabul kriterleri, test beklentisi, doğrulama kontrol listesi.
- **Referans dokümanlar:** task bloğunun "Dokümanlar" satırındaki bölümler — her birini `grep -n` ile başlığından bul, yalnız o bölümü oku. Satır numaraları ana dala göredir; dalda başlıkla doğrula.
- **Backlog:** `grep -rn "@TASK_ID@"` ile backlog'da bu task'a bağlı kalemler (dalda ve ana dalda).
- **Dal:** `@BRANCH@` · **PR:** #@PR@ (`@REPO_SLUG@`, base `@MAIN_BRANCH@`) · head `@HEAD_SHA@`.
- **CI:** `gh pr checks @PR@ --repo @REPO_SLUG@` ile tek seferlik bakış; bekleme/yoklama döngüsü kurma. Koşuyorsa "koşuyor" yaz ve yerel sınamaya dayan; kırmızıysa nedenini rapora yaz (dış kesinti mi, dalın içeriği mi).

## Bağlam tasarrufu (zorunlu)

Büyük dokümanları (plan, doğrulama protokolü, karar kaydı, backlog ve 100 KB üstü her dosya) **tamamen okuma**; `grep -n` + satır aralığı. Uzun satırları `cut -c1-400` ile oku. Test çıktısını yalnız özet satırlarıyla al (`| tail -30`). Bağlamın @VALIDATOR_READ_STOP@'e geldiğinde yeni okuma yapma, rapora ve kayıt adımlarına geç.

## Yerel sınama

- Komutlar ayrı çağrılarda, zincirleme yok: restore/derleme @BUILD_STEPS@ · biçim @FORMAT_CHECK@ · Unit @UNIT_TEST_STEPS@ · entegrasyon (dalın eklediği/dokunduğu ve ilgili sınıflar) @INTEGRATION_TEST_STEPS@ — ayrı, uzun süre sınırıyla (`timeout @INTEGRATION_TIMEOUT_SEC@`). @PREBUILD_CACHE_STEP@ Aynı anda tek test/derleme koşusu. Koşu sonrası `git status` temiz.
- Kabuk aracının `timeout` parametresi derleme, test, biçim, konteyner ve git birleştirme komutlarında 600000. Monitor, arka plan (`run_in_background`), TaskStop YASAK.
- **Konteyner:** adı `@RESOURCE_PREFIX@-val` ile başlar, `@CONTAINER_LIMITS@` sınırıyla açılır; konteyner içinde derleme/test koşma. Başka işçilerin ve ortamların kaynaklarına DOKUNMA; `prune` yasak.
- **Port:** portu task numarasından türetme; port seçmeden önce işletim sisteminin dışladığı aralıklara bak (Windows: `netsh int ipv4 show excludedportrange protocol=tcp`), seçtiğin port bunların ve @RESERVED_PORTS@'un dışında olsun; açılmazsa başka port dene.

## Kurallar

- Betik ve metin yazma aracıyla dosyaya yazılır ve dosyadan çalıştırılır; kabukta heredoc (`<<`), here-string (`<<<`), `python -c`, `python -`, `node -e` YASAK — bekçi engeller, deneme yapma. Çakışma işaretçisi ararken üç küçüktür karakterini art arda yazma (`git grep -nE "^(<{7}|>{7}) "` kullan).
- Git bekçisini atlamak YASAK (bypass ortam değişkeni, `-c core.hooksPath=`, `--no-verify`, daldaki bekçi kopyası). Bekçi engellerse atlama, sözcük değiştirerek dolanma; dur ve rapora yaz.
- Sır bekçisi (commit) yanlış pozitifleri: @COMMIT_GUARD_FALSE_POSITIVES@
- Commit metninde AI atıf satırı yok. CI bekleme/yoklama yok.
- Yapım raporunu (`Docs/TASK_REPORTS/@TASK_ID@_REPORT.md`) yalnız skill'in karşılaştırma adımında aç — kendi verdict'ini oluşturduktan sonra.
- Backlog'a yeni kayıt açarsan `task` skill'inin kayıt kuralına uy; numaran yalnız @BACKLOG_ID_RANGE@.
- **Bağlam @HANDOVER_LIMIT@'e yaklaşırsa:** önce verdict'i kararlaştır, konteyner ve derleme çıktısı temizliğini yap (sert sınırda bekçi silme komutlarını engeller), rapor dosyasını HEMEN yaz (PASS ise taslak adıyla; aşağıda), sonra kalan kayıt işleri için en çok 5 KB devir notu `@STATE_DIR@/impl/@TASK_ID@/validation-handover-r@ROUND@.md` yaz ve bit.
- **Temizlik:** dönüşten hemen önce kendi worktree'ndeki derleme çıktısı klasörlerini sil — önce `find <klasör> -type l` boş dönmeli — ve açtığın konteynerleri `docker rm -fv <ad>` ile kaldır. **Yalnız kendi açtığın, kendi adlı kaynakları sil:** paylaşılan geçici klasördeki başka işçilerin dosya ve klasörlerine dokunma.

## Çıktı

Raporu skill'in "Çıktı formatı"yla **şu dosyaya** yaz (başlık: `## Doğrulama Sonucu — @TASK_ID@ @TASK_TITLE@ — tur @ROUND@`):

`@STATE_DIR@/impl/@TASK_ID@/validation-report-r@ROUND@.md`

- **Yazma sırası:** PASS raporunu önce `validation-report-r@ROUND@.draft.md` adıyla yaz, kayıt commit'ini push'la, rapordaki `**Commit:**` satırına kayıt commit SHA'sını ekle, SONRA dosyayı asıl adına taşı. Asıl adla duran PASS raporu otomatik birleştirmeyi tetikleyebilir; kayıt commit'i PR dışında kalmasın. FAIL/BLOCKED raporu doğrudan asıl adla yazılabilir.
- Verdict satırı tam olarak `### Verdict: ✓ PASS`, `### Verdict: ✗ FAIL` ya da `### Verdict: ⛔ BLOCKED`.

Dönüş metnin tek satır: verdict + rapor yolu.
