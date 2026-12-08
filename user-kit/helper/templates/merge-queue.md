<!-- Şablon: user-kit/helper/templates/merge-queue.md — v1.2.0, 2026-12-08. Sıralı birleştirme işçisi ([kapanis]): PASS almış ve ana dal ilerlediği için yalnız kayıt belgelerinde çakışan dallar. Çakışmasız dallar buraya gelmez (gh pr update-branch ile güncellenir). Ortak dosyanın sonuna ekleyen dallar da sırayla buradadır (operating-rules.md §6). Üretimden sonra yer tutucu taraması. Bu yorumu üretilen talimattan sil. -->
Sıralı birleştirme: aşağıdaki PR dallarının her birine **sırayla** `origin/@MAIN_BRANCH@`'i birleştir ve push'la. Hepsi doğrulamadan PASS aldı; ana dal ilerlediği için çakışıyorlar. Kod değiştirmezsin.

Liste (bu sırayla): @MERGE_LIST@

Her dal için:
- Kendi worktree'ndesin: `git fetch -q origin`, `git switch -C <dal>-mrg origin/<dal>` (yerel dal adın kendine özgü), `git merge --no-edit origin/@MAIN_BRANCH@` (rebase yok), push `git push origin HEAD:<dal>`. Bir sonraki dala geçmeden önce `git fetch -q origin` yeniden.
- **Kayıt belgeleri:** çakışmayı `task` skill'inin kayıt kuralına göre çöz — her merge'te değişen ortak başlık/sayaç satırlarında ana dal sürümü aynen alınır, dalın girişleri kuralın gösterdiği parça dosyasına taşınır; tablo satırlarında iki tarafın satırları kalır; başka task'ın raporu ya da parça dosyası çakışırsa ana dal sürümü.
- **Kod dosyasında çakışma çıkarsa:** `git merge --abort`, o dalı atla, dönüşüne dosya adlarıyla yaz, sıradakine geç.
- **Öz denetim (push'tan önce):** `git diff --name-only --diff-filter=U` boş; `git grep -nE "^(<{7}|={7}|>{7})( |$)"` boş (üç küçüktür karakterini komutta art arda yazma); dalın ertelenen iş kaydı numaraları hâlâ o task'a ait; `git status` temiz. Derleme/test koşma (CI sınar).

Kurallar:
- **PR'ı merge etmezsin, CI beklemez/yoklamazsın, doğrulama başlatmazsın.**
- Betik ve metin yazma aracıyla dosyaya yazılır ve dosyadan çalıştırılır; kabukta heredoc (`<<`), here-string (`<<<`), `python -c`, `python -`, `node -e` YASAK — bekçi engeller, deneme yapma.
- Git bekçisini atlamak YASAK (bypass ortam değişkeni, `-c core.hooksPath=`, `--no-verify`). Bekçi engellerse atlama, dur ve dönüşüne yaz.
- Monitor, arka plan (`run_in_background`), TaskStop YASAK; her komut ön planda. Git birleştirme komutlarında kabuk aracının `timeout` parametresi 600000; komutları zincirleme. Commit metninde AI atıf satırı yok.
- **Yalnız kendi açtığın, kendi adlı kaynakları sil:** paylaşılan geçici klasördeki başka işçilerin dosya ve klasörlerine dokunma.

Dönüş (kısa): her dal için merge commit SHA ya da "atlandı: <neden>", çakışan dosyalar.
