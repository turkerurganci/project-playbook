# Görev — Implementation dönemi: @PHASE_RANGE@

<!-- Şablon: user-kit/helper/task-file-implementation.md — v2.0.0, 2026-12-08. Yer tutucuları doldur. Kurallar user-kit/helper/operating-rules.md'dedir; bu dosya yalnız sıradaki işi ve projeye özgü değerleri yazar. -->

Kapsam: dönemin tracker'ındaki (`@TRACKER@`) fazlar @PHASE_RANGE@. Ortak talimat: `@STATE_DIR@/@HELPER_INSTRUCTIONS_FILE@`. İşletim kuralları: `@KIT_DIR@/helper/operating-rules.md`. İlerleme iş listesinde ve ilerleme günlüğünde.

## Başlangıç kapısı (yalnız ilk yardımcı, bir kez)

1. Metodolojinin task döngüsü başlangıç kapıları: working tree temiz mi, ana dalın son 3 tamamlanmış CI koşusu yeşil mi (`gh run list --repo @REPO_SLUG@ --branch @MAIN_BRANCH@ --limit 5`). Kırmızı varsa `review` ile dur.
2. Kurulumdan ertelenmiş kalemler varsa her birinin bir ilk faz task'ına bağlı olduğunu denetle; bağlanmayanı hangi task'a gireceğiyle günlüğe yaz ve o task'ın işçi görev metnine ekle.
3. Sonuç günlüğe bir satır.

## Task döngüsü (her faz için aynı)

1. **Hazır task'ları başlat** (`operating-rules.md` §4): kitin hazır task aracını proje kökünden koş; "şimdi aynı mesajda başlat" dediği task'ların **hepsini aynı mesajda** başlat; her biri `isolation: "worktree"`, açıklamada tek task kimliği (ör. `[yapim] T02 <kısa ad>`).
   - Etiket: yüksek riskli iş (para tutarı hesaplayan, para hareketi başlatan/imzalayan, ödeme sağlayıcısı, iade, komisyon, fatura tutarı; güvenlik kritik) `[yapim-para]`; ötekiler `[yapim]`. Emin değilsen yüksek riskli.
   - Talimat `templates/build-worker.md`'den üretilir; kısa görev metni talimat yolunu ve zorunlu ifadeyi taşır (`operating-rules.md` §9).
   - **Her işçiyi açmadan önce** ana depoda `git fetch -q origin` ve yerel ana dalı `origin/@MAIN_BRANCH@`'e ileri al: eski yerel ana dal işçiyi git bekçisine takar.
   - Proje özgü kalemler (ör. ertelenmiş kurulum kalemi) taşıyan task'ın talimatına o kalemler yazılır.
   - İşçi dönünce iş listesinde adım "sürüyor" + PR no. Bölünmüş işçi → `operating-rules.md` §5.
2. **CI:** kitin CI bekleme aracı. Kırmızı ve neden dalın içindeyse aynı dalda düzeltme işçisi; dış kesintiyse yeniden koşturma (§6). PR head'i dalın ucunu göstermiyorsa (`gh pr view --json headRefOid` ↔ `git ls-remote`) PR'ı kapatıp yeniden aç.
3. **Doğrulama** (projenin "Doğrulama döngüsü" kuralı): boş yer ve hazır task varken bekçi doğrulamayı engeller — önce 1'i işlet. Talimatı `templates/validation.md`'den `@STATE_DIR@/impl/<task>/validation-instructions-r<N>.md`'ye üret; rapor yolu `…/validation-report-r<N>.md`. Ajan `general-purpose`, görev metni yalnız talimat yolu. Etiket: yüksek risk dışı task ve proje hafif doğrulama düzenindeyse `[dogrulama-orta]` (FAIL sonrası `[yeniden-dogrulama-orta]`); yüksek riskli task ya da emin değilsen `[dogrulama]` / `[yeniden-dogrulama]`.
4. **Sonucu rapor dosyasından oku** (yol, değişiklik zamanı başlatmadan sonra, başlıkta task + tur). PASS ve dal CI yeşil → tek başına squash merge (`--subject "<task>: <ad> (#<pr>)"`); sonra ayrı komutla MERGED + merge commit; ana dal CI'ını `validate` skill'inin merge sonrası adımları gibi izle. Adım `done`, günlüğe satır. Aynı turda task'ın worktree'lerini kaldır (`operating-rules.md` §7).
5. **FAIL / BLOCKED:** aynı dalda düzeltme işçisi (yüksek riskli task'ta düzeltmenin diff'ini sen incele), sonra TAM yeniden doğrulama. Eskalasyon sınırına gelinirse projenin "Doğrulama döngüsü" > eskalasyon kuralı; kullanıcı yerine karar dönemindeysen `operating-rules.md` §3. Dış bağımlılık BLOCKED'ı → kullanıcı girdisi yolu (§3).
6. Yeni fazın task'larını faz açılırken iş listesine ekle (planın yürütme sırasıyla) + sonuna faz kapısı adımı.

## Öz denetim (kalıcı)

- Her yapım/devam/düzeltme işçisi talimatında öz denetim adımı olur (zorunlu ifade; bekçi zorlar). Devam işçisi öz denetim tablosunu devralır ve **bütün** maddeleri yeniden denetler, yalnız kalanları değil. Doğrulamayı açmadan önce işçinin raporunda madde başına ✓ + kanıt tablosu var mı bak; yoksa aynı dalda tamamlat.
- **Geri bildirim döngüsü:** her FAIL bulgusunun türü tek satırla sık FAIL nedenleri dosyasına (`@STATE_DIR@/impl/@FREQUENT_FAIL_FILE@`) eklenir (aynı tür varsa sayacı artar). İşçi talimatındaki "sık FAIL nedenleri" bu dosyanın en sık beş satırından kurulur; işçi öz denetimde dosyayı da okur.
- Her task merge edilince öz denetim ölçüm dosyasına tek satır (task · tur sayısı · FAIL nedeni · öz denetim yakalayabilir miydi); faz kapısından önce dönüşte ölçüm özeti (FAIL oranı, ortalama tur, bölünme).

## Faz kapısı

1. Fazın bütün task'ları ✓ (ya da kullanıcı girdisi bekliyor) olunca fazın ⚠ listesini gözden geçir; liste dönem sonunda kullanıcıya topluca gösterilir.
2. `gate-check` skill'i izole ajanla (`[dogrulama]`, `general-purpose`); talimat `@STATE_DIR@/impl/<faz>-gate/instructions.md`. Talimatı yazmadan önce görev dosyasına ve ortak talimata son kapıdan beri eklenen kalıcı maddeleri tara; playbook aday listesinde (`@PLAYBOOK_CANDIDATES_FILE@`) karşılığı olmayanı genel cümleyle ekle. Talimata zorunlu satır: "öğrenim adımında aday listesindeki aktarılmamış her maddeyi playbook geri bildirim kaydına genel cümleyle ekle". Kapı PASS olunca o maddeler aday listesinde "aktarıldı" diye işaretlenir. Raporu dosyadan oku. PASS → skill'in dediği kayıt PR'ı ve faz etiketi; FAIL → bulguları düzelten işçiler, sonra kapı TAM yeniden.
3. Sonraki faza geç. Son faz kapısı bitince `done` ile dur: özet + sonraki adım.

## Kararlar

@DECISION_MODE@
<!-- Kullanıcı "soru bekleme" dediyse: "Kullanıcı yerine karar dönemi — operating-rules.md §3 geçerli; kararlar öneriyle kaydedilen kararlar dosyasına '## Implementation — <faz>' başlığı altında." Demediyse: "Durulacak yerler — operating-rules.md §2." -->

## Projeye özgü değerler

- Derleme/test/biçim komutları, port aralığı, kaynak öneki, sır bekçisi yanlış pozitifleri: işçi şablonlarına doldurulmuş değerler (`@STATE_DIR@/templates/`).
- Açık task sınırı ve paralel task düzeni: kitin ayar dosyası.
- Görev dosyasına eklenen her yeni kalıcı kural aynı anda playbook aday listesine genel cümleyle yazılır (kitin aday listesi bekçisi hatırlatır).
