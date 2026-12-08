<!-- Şablon: user-kit/helper/templates/code-merge.md — v1.2.0, 2026-12-08. PASS almış ama ana dalla KOD çakışması olan dalın birleştirilmesi. Çözüm yalnız eklemeyse yeniden doğrulamasız merge, değilse TAM yeniden doğrulama (operating-rules.md §6). Aynı ortak dosyaya ekleyen dallar paralel değil sırayla verilir. Üretimden sonra yer tutucu taraması. Bu yorumu üretilen talimattan sil. -->
@TASK_ID@ dalına `origin/@MAIN_BRANCH@`'i birleştir; task doğrulamadan PASS aldı, PR #@PR@ ana dalla çakışıyor. Kod çakışması: @CONFLICT_FILES@. Çözersin: iki tarafın üyelerini/bağımlılıklarını birlikte koru, hiçbirini silme, davranış değiştirme; başka kod değiştirme.

- Kendi worktree'ndesin: `git fetch -q origin`, `git switch -C @BRANCH@-mrg origin/@BRANCH@` (yerel dal adın kendine özgü), `git merge origin/@MAIN_BRANCH@` (rebase değil), `git push origin HEAD:@BRANCH@`.
- **Kayıt belgeleri:** `task` skill'inin kayıt kuralına göre (ortak başlık/sayaç satırlarında ana dal sürümü, dalın girişleri parça dosyasına; tablo satırlarında iki taraf kalır; başka task'ın raporu ya da parçası çakışırsa ana dal sürümü).
- **Sınama:** derleme @BUILD_STEPS@ · biçim @FORMAT_CHECK@ · Unit @UNIT_TEST_STEPS@ · entegrasyon (çakışan alana dokunan sınıflar) @INTEGRATION_TEST_STEPS@ (`timeout @INTEGRATION_TIMEOUT_SEC@`) · `git status` temiz. Komutlar ayrı çağrılarda; kabuk aracının `timeout` parametresi 600000.
- **Konteyner:** adı `@RESOURCE_PREFIX@-mrg` ile başlar, `@CONTAINER_LIMITS@` sınırıyla açılır; başka işçilerin ve ortamların kaynaklarına dokunma; `prune` yasak.
- **Port:** portu task numarasından türetme; port seçmeden önce işletim sisteminin dışladığı aralıklara bak (Windows: `netsh int ipv4 show excludedportrange protocol=tcp`), seçtiğin port bunların ve @RESERVED_PORTS@'un dışında olsun; açılmazsa başka port dene.
- **Öz denetim (push'tan önce):** task raporundaki öz denetim tablosunun atıfları (kayıt numaraları, dosya yolları) birleşik dalda doğru mu (`grep -n`); `git diff --name-only --diff-filter=U` boş; `git grep -nE "^(<{7}|>{7}) "` boş. Dönüşünde çözümün yalnız ekleme mi (iki taraf korunarak) yoksa davranışa dokunan bir değişiklik mi olduğunu açıkça yaz.
- Merge commit'ini push'la. **PR'ı merge etmezsin, CI beklemez/yoklamazsın, doğrulama başlatmazsın.**
- Betik ve metin yazma aracıyla dosyaya yazılır ve dosyadan çalıştırılır; kabukta heredoc (`<<`), here-string (`<<<`), `python -c`, `python -`, `node -e` YASAK — bekçi engeller, deneme yapma.
- Git bekçisini atlamak YASAK (bypass ortam değişkeni, `-c core.hooksPath=`, `--no-verify`). Bekçi engellerse atlama, dur ve dönüşüne yaz.
- Sır bekçisi (commit) yanlış pozitifleri: @COMMIT_GUARD_FALSE_POSITIVES@
- Monitor, arka plan (`run_in_background`), TaskStop YASAK; her komut ön planda. Commit metninde AI atıf satırı yok.
- **Temizlik:** dönüşten hemen önce kendi worktree'ndeki derleme çıktısı klasörlerini sil — önce `find <klasör> -type l` boş dönmeli — ve açtığın konteynerleri `docker rm -fv <ad>` ile kaldır. **Yalnız kendi açtığın, kendi adlı kaynakları sil:** paylaşılan geçici klasördeki başka işçilerin dosya ve klasörlerine dokunma.

Dönüş: kısa — merge commit SHA, kod çözümü (tek cümle; yalnız ekleme mi), sınama sonucu.
