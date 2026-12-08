# TXX — <Task Adı>

**Faz:** FX | **Durum:** ⏳ Devam ediyor / ✓ Tamamlandı / ✗ FAIL | **Tarih:** YYYY-AA-GG

> Taslağı **yapım chat'i** doldurur; **doğrulama chat'i** finalize eder.
> Validator bu raporu **Faz 3'e kadar açmaz** (izolasyon kuralı).

---

## Yapılan İşler

- …

## Etkilenen Modüller / Dosyalar

- …

## Kabul Kriterleri Kontrolü

| # | Kriter | Sonuç | Kanıt |
|---|---|---|---|
| 1 | | ✓ / ✗ / ~ / ? | komut + çıktı + commit |

> `? Doğrulanamadı` **FAIL değildir** — kanıt eksikliğidir. FAIL'den ayrı tutulur. `~ Kısmi` PASS sayılmaz.

### Öz denetim (bitiş kapısı 2)

> PR açılmadan önce planın kabul kriterleri ve doğrulama kontrol listesinin **her** maddesi kendi diff'inde denetlenir. Devam ya da düzeltme turu bütün maddeleri yeniden denetler, yalnız kalanları değil. Eşitlik denetiminde kanıt ayırt edicidir: "hedef değiştirilince test kırıldı" deneyi satır başına yazılır.

| Madde (kabul kriteri / KK) | Sonuç | Kanıt (dosya:satır, test adı, ayırt edicilik deneyi) |
|---|---|---|
| | ✓ / ✗ | |

## Test Sonuçları

| Tür | Sonuç | Komut | Çıktı özeti |
|---|---|---|---|
| Unit | | | |
| Integration | | | |
| Contract | | | |

## Doğrulama

| Alan | Sonuç |
|---|---|
| Doğrulama durumu | ✓ PASS / ✗ FAIL / ⛔ BLOCKED |
| Bulgu sayısı | |
| Düzeltme gerekli mi | |
| Bloke-etmeyen not (K) sayısı | |

## Altyapı Değişiklikleri

- **Şema/migration:** Var / Yok — varsa açıklama
- **Config / ortam değişkeni:** Var / Yok
- **Paketleme / dağıtım:** Var / Yok
- **Yeni bağımlılık:** Var / Yok — varsa güvenilirlik değerlendirmesi

## Commit & PR

- **Branch:** `task/TXX-…`
- **Commit:** `<hash>` — mesaj (yapımda dal ucu; faz kapısı squash SHA'ya çevirir)
- **PR:** #NN
- **CI:** ✓ / ✗ — run ID
- **Okunan `09` bölümleri:** …
- **Post-merge run'lar:** *(merge sonrası; sonraki task dalı ya da faz kapısı kayıt PR'ı doldurur, doğrudan ana dala push edilmez)*

## Dış Varsayımlar

> Ön-uçuş kontrolü (00 §F.3). Her varsayım için **bir satır kanıt**.
> "Dış varsayım: yok" geçerli bir sonuçtur — ama **açıkça** yazılır. Boş bırakılmaz.

| # | Varsayım | Kanıt | Sonuç |
|---|---|---|---|

## Known Limitations / Follow-up

> Ertelenen her kalem backlog parçasına (`Docs/DEFERRED_BACKLOG.d/TXX.md`) **yazılır**. Yalnız burada kalan iş buharlaşır.

| # | Kalem | Backlog ID | Neden ertelendi |
|---|---|---|---|

## Notlar

- **Working tree (Adım -1):** temiz / N dosya → karar
- **Ana dal CI startup (Adım 0):** run ID'leri + conclusion
- **Ertelenmiş kalemler (hazırlık 3):** hedefi bu task olan kalemler ve karşılıkları / yok
- **Ortak kayıt satırları ve repo memory (bitiş kapısı 9):** dokunulmadı; changelog parçası `Docs/STATUS_CHANGELOG.d/TXX.md`
- **Diğer:**
