# Checkpoint ve Gate Raporları

Beş tür rapor burada yaşar:

| Tür | Dosya adı | Üreten |
|---|---|---|
| **Aşama kapanışı çakışma taraması** (doküman dönemi; checkpoint'in girdisi) | `PHASE<N>_CONFLICT_SCAN.md` | Aşama kapanışının 3. adımı (`checklists/document-stage.md` §7) |
| **Aşama checkpoint'i** (doküman dönemi) | `CP<NN>_<konu>.md` | `/checkpoint` — aşama kapanışının 4. adımı |
| **Aşama kapanışı öğrenim terfisi** (doküman dönemi; `00 §K`) | `PHASE<N>_LEARNING_PROMOTION.md` | Aşama kapanışının 5. adımı (`checklists/document-stage.md` §7) |
| **Uçtan uca demo kaydı** (implementation dönemi; faz kapısından önce) | `DEMO_E2E_FX.md` (sonraki turlar `_2`, `_3`…) | `gate-check` Adım 0 |
| **Faz gate check'i** (implementation dönemi) | `GATE_CHECK_FX.md` | `/gate-check FX` |

## Gate raporu neleri **mutlaka** içerir

Bir gate raporu aşağıdaki bölümlerden biri eksikse **tamamlanmamıştır**:

- Ön kontrol (task durumları, rapor tutarlılığı, working tree, ana dal CI, **ortam sürümleri**)
- Test sonuçları (mevcut faz + **önceki tüm fazlar**)
- Build
- Fresh environment smoke
- Migration rehearsal (**idempotency dahil**)
- Traceability ve boşluk taraması (+ vacuous test taraması)
- Güvenlik özeti (**yeni dış bağımlılıklar** dahil)
- Bulgular / bloke-etmeyen bulgular
- **Öğrenim terfileri** (00 §K) — boşsa gerekçesi yazılır
- **Backlog hijyeni**
- Faz tag'i

## Retro güncellemesi

Bir gate raporu **sonradan** genişletilebilir: verdict korunur, kanıt tabanı genişletilir. Bunun için rapora `## Retro Güncelleme — YYYY-AA-GG` bölümü eklenir.

> **Ne zaman gerekir:** Bir gate PASS verdikten sonra, o gate anında görülmemiş bir borç ortaya çıkarsa. Raporu **silmek veya sessizce düzeltmek yerine** retro bölümü eklenir — kararın hangi kanıtla verildiği ve borcun nasıl kapandığı ikisi de kayıtta kalır.
>
> **Vaka:** Bir referans projede bir faz gate'i, ana dalın CI'ı kırmızıyken PASS aldı; bu ancak bir sonraki fazda, başka bir validator tarafından fark edildi. Rapor geri alınmadı — retro bölümüyle borç, kök neden ve kapatan işler belgelendi.
