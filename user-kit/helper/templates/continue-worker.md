<!-- Şablon: user-kit/helper/templates/continue-worker.md — v1.2.0, 2026-12-08. Bağlam sınırıyla bölünen (ya da mesajla sürdürülemeyen) işçinin devamı. Ortak satırlar (sınama, port, temizlik, yasaklar) build-worker.md ile aynıdır ve burada da tam yazılıdır: biri değişirse ikisi birlikte değişir. WIP_NOTE: yönetici düşen işçinin yarım işini geçici commit'le push'ladıysa "Dalın ucundaki WIP commit'i derlenmemiş yarım iştir; önce derle ve sına." yazılır; yoksa satır silinir. CONT_NO: devam sırası (2, 3, …). Üretimden sonra yer tutucu taraması. Bu yorumu üretilen talimattan sil. -->
`@REPO_DIR@/.claude/skills/task/SKILL.md` akışıyla @TASK_ID@'nin yapımına DEVAM et (`/task @TASK_ID@`): @TASK_TITLE@. Önceki işçi bölündü.

- Önce devir notunu oku: `@HANDOVER_NOTE_PATH@`. Task tanımı `Docs/11_IMPLEMENTATION_PLAN.md` içinde `#### @TASK_ID@` bloğu (`grep -n`, yalnız o blok).
- **Çalışma yeri:** kendi worktree'n. Devir notundaki eski worktree yolunu kullanma, başka worktree'ye erişme. `git fetch -q origin`, `git switch -C @BRANCH@-cont origin/@BRANCH@` (head `@HEAD_SHA@`; yerel dal adın kendine özgü — aynı uzak dalda başka işçi çalışıyor olabilir), işi bitir, `git push origin HEAD:@BRANCH@`. Gerekirse `git merge origin/@MAIN_BRANCH@` (rebase değil).
- @WIP_NOTE@
- Kalan işleri bitir, PR'ı aç (ya da var olan PR'a push'la; base `@MAIN_BRANCH@`, rapor `Docs/TASK_REPORTS/@TASK_ID@_REPORT.md`). **Merge etmezsin, CI beklemez/yoklamazsın, doğrulama başlatmazsın.**
- Çok kritik soru çıkarsa karar verme: push'la, PR açma, soruyu dönüşüne yaz.
- **Süre bütçesi @TIME_BUDGET_MIN@ dk** ve **bağlam @HANDOVER_LIMIT@** kuralları yapım şablonundaki gibi; yeni devir notu `@STATE_DIR@/impl/@TASK_ID@/handover-build-@CONT_NO@.md`.
- **@REQUIRED_PHRASE@ (PR açmadan önce, zorunlu):** önceki işçinin yaptıkları dahil kabul kriterlerinin ve kontrol listesinin **bütün** maddelerini diff'te tek tek denetle — yalnız kalanları değil; raporda madde başına ✓ + kanıt tablosu. En sık FAIL nedenleri: @FREQUENT_FAIL_REASONS@
- Dalda kayıt kuralına aykırı, önceden yazılmış kayıt girişi varsa `task` skill'inin kayıt kuralındaki yere taşı. WIP commit başlığını PR'dan önce düzgün başlıklı yeni bir commit'le geç (geçmişi yeniden yazma).
- **Sınama:** komutlar ayrı çağrılarda, zincirleme yok. Derleme: @BUILD_STEPS@. Unit: @UNIT_TEST_STEPS@. Biçim: @FORMAT_CHECK@. Entegrasyon (yalnız dokunulan ve ilgili sınıflar): @INTEGRATION_TEST_STEPS@ — ayrı, uzun süre sınırıyla (`timeout @INTEGRATION_TIMEOUT_SEC@`). @PREBUILD_CACHE_STEP@ Aynı anda tek test/derleme koşusu.
- **Komut süresi:** her komut ön planda; kabuk aracının `timeout` parametresi derleme, test, biçim, konteyner ve git birleştirme komutlarında 600000. Monitor, arka plan (`run_in_background`), TaskStop YASAK.
- **Konteyner:** kendi kaynaklarını `@RESOURCE_PREFIX@` içeren adla ve `@CONTAINER_LIMITS@` sınırıyla aç; konteyner içinde derleme/test koşma. Başka işçilerin ve ortamların kaynaklarına dokunma; `prune` yasak.
- **Port:** portu task numarasından türetme; port seçmeden önce işletim sisteminin dışladığı aralıklara bak (Windows: `netsh int ipv4 show excludedportrange protocol=tcp`), seçtiğin port bunların ve @RESERVED_PORTS@'un dışında olsun; açılmazsa başka port dene.
- **Kayıt:** `task` skill'inin kayıt kuralı. Yeni ertelenen iş kaydı numaraların yalnız @BACKLOG_ID_RANGE@.
- Betik ve metin yazma aracıyla dosyaya yazılır ve dosyadan çalıştırılır; kabukta heredoc (`<<`), here-string (`<<<`), `python -c`, `python -`, `node -e` YASAK — bekçi engeller, deneme yapma.
- Git bekçisini atlamak YASAK (bypass ortam değişkeni, `-c core.hooksPath=`, `--no-verify`). Bekçi engellerse atlama, dur ve dönüşüne yaz.
- Sır bekçisi (commit) yanlış pozitifleri: @COMMIT_GUARD_FALSE_POSITIVES@
- Commit/PR metninde AI atıf satırı yok. Dokümanlar projenin belge dilinde, kod İngilizce.
- **Temizlik:** dönüşten hemen önce (PR, push ya da BÖLÜNDÜ fark etmez) kendi worktree'ndeki derleme çıktısı klasörlerini sil — önce `find <klasör> -type l` boş dönmeli — ve açtığın konteynerleri `docker rm -fv <ad>` ile kaldır. **Yalnız kendi açtığın, kendi adlı kaynakları sil:** paylaşılan geçici klasördeki başka işçilerin dosya ve klasörlerine dokunma.

Dönüş: kısa — PR no + head SHA, test sayıları, ⚠ maddeleri, varsa soru ya da "BÖLÜNDÜ" + devir notu yolu.
