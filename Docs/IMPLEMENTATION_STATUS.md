# <PROJE> — Implementation Status

**Son güncelleme:** YYYY-AA-GG — `<yalnızca EN SON güncellemenin özeti; birkaç cümle>`

> ⚠️ **Bu dosya task durumu için TEK OTORİTER KAYNAKTIR.** Hafıza snapshot'ı bilgilendiricidir, otoriter değildir.
> ⚠️ **"Son güncelleme" bloğu prepend-only changelog'a DÖNÜŞTÜRÜLMEZ.** Yalnız en son giriş burada durur; tarihsel geçmiş [`STATUS_CHANGELOG.md`](STATUS_CHANGELOG.md)'de.
> ⚠️ **Task/doğrulama PR'ları ortak kayıt satırlarına dokunmaz:** "Son güncelleme" satırı, `STATUS_CHANGELOG.md`, hafızanın "Güncel Durum" bloğu ve backlog "Aktif kalem" sayacı. Olay [`STATUS_CHANGELOG.d/<TXX>.md`](STATUS_CHANGELOG.d/README.md) parçasına yazılır; birleştiren taraf (faz kapısı kayıt PR'ı, chore/kayıt PR'ı) parçaları toplar, satırı ve sayacı günceller. Tablo satırları ve task raporu task PR'ında kalır. **Neden:** her merge'te değişen tek ortak satır bütün açık PR'ları çakıştırır.
> **Commit hücresi:** task PR'ı dalın ucu SHA'sını yazar (squash henüz yoktur); faz kapısı hücreyi squash SHA'ya çevirir. Boş ya da squash SHA'sı olmayan kaydı sonraki task da tamamlar.
> **Dönem geçişi:** doküman üretim döneminden implementation dönemine geçerken bu dosya `11`'in fazları ve task'larıyla doldurulur (her task `⬚`); implementation döneminde durum soruları buradan cevaplanır.
> **Neden (Son güncelleme tek giriş):** Bir referans projede bu alan 63 KB'lık tek satıra büyüdü ve okuma araçları tarafından kırpıldı — "nerede kaldık" sorusu cevaplanamaz hâle geldi.
>
> **Okuma tavsiyesi:** Tek bir task'ın durumu için tüm dosyayı açma; ilgili satırı `grep`'le (`grep -n "^| T42 " Docs/IMPLEMENTATION_STATUS.md`).

---

## Durum lejandı

| Simge | Durum | Açıklama |
|---|---|---|
| ⬚ | Bekliyor | Henüz başlanmadı |
| ⬚ | Bekliyor (sahip girdisi) | `OWNER_INPUT`: bütün kabul kriterleri proje sahibinin girdisine bağlı; `⛔` değildir (`00 §D.8`) |
| ⏳ | Devam ediyor | Yapım chat'inde aktif |
| ✓ | Tamamlandı | Doğrulama PASS, merge edildi |
| ✗ | FAIL | Doğrulama başarısız |
| ⛔ | BLOCKED | İlerleyemiyor (alt tür belirtilir: `SPEC_GAP`, `DEPENDENCY_MISMATCH`, `PLAN_CORRECTION_REQUIRED`, `EXTERNAL_BLOCKER`) |

**Doğrulama durumları:** ✓ PASS / ✗ FAIL / ⛔ BLOCKED
**Detaylı raporlar:** `Docs/TASK_REPORTS/TXX_REPORT.md`

---

## Faz gate durumu

| Faz | Ad | Task aralığı | Gate | Tag | Rapor |
|---|---|---|---|---|---|
| F0 | | | ⬚ | — | |
| F1 | | | ⬚ | — | |
| F2 | | | ⬚ | — | |
| F3 | | | ⬚ | — | |
| F4 | | | ⬚ | — | |
| F5 | | | ⬚ | — | |
| F6 | | | ⬚ | — | |

---

## Açık bulgular (cross-task)

> Bir task'ta ortaya çıkıp başka bir task/faz tarafından kapatılacak bulgular.
> **Not:** "Şimdi değil" kararıyla ertelenen işler buraya değil, [`DEFERRED_BACKLOG.md`](DEFERRED_BACKLOG.md)'ye yazılır.

| # | Kaynak | Bulgu | Çözüm yetkisi / tetikleyici |
|---|---|---|---|

**Kapatılanlar:**
- *(henüz yok)*

---

## F0 — <Faz adı>

| Task | Ad | Durum | Doğrulama | Commit | PR |
|---|---|---|---|---|---|
| T01 | | ⬚ | — | — | — |

---

## Borç kapatma paketleri (WP)

> Ayrıntı: [`DEBT_CLOSURE_PLAN.md`](DEBT_CLOSURE_PLAN.md)

| WP | Başlık | Durum | Doğrulama | Commit | PR |
|---|---|---|---|---|---|
