# Cross-Review Raporları

Bağımsız ikinci AI review turlarının çıktıları: `XX_CROSS_REVIEW.md`, `XX_CROSS_REVIEW_R2.md`, …

Her rapor şunları içerir:

1. **Başlık** — turun hangi model ve effort ile koştuğu; koşum biçimi (tek parça / parçalı, parça sınırları); ciddiyet ölçüsü uygulanıyorsa hangi turdan beri; web araması yapan çağrılar ve bulgunun bağlandığı kaynak; bekleme ve yeniden koşum
2. **Ham bulgular** — ikinci modelin çıktısı, düzenlenmeden
3. **Bağımsız değerlendirme tablosu** — her bulgu için ✅ KABUL / ❌ RET / ⚠️ KISMİ / tekrar eden RET + **gerekçe**
4. **Ek bulgular** — ikinci modelin kaçırdığı, okurken fark edilenler
5. **Kullanıcı onay checklist'i** — hangi düzeltmeler uygulanacak
6. **Sonuç** — `TEMİZ`, `TEMİZ — ciddiyet ölçüsüyle` ya da `TEMİZ — çıkış kuralıyla, N tur` (çıkış kuralında checkpoint'e devredilen sınıf adıyla)
7. **Etki yansıtma sonucu** (son turda) — downstream + upstream + yeni alan + Kaynak satırları taraması

Aynı turda hedefli mercek koştuysa (`cross-review` skill'i, Faz 4 madde 6) sonucu o turun raporunun sonuna ayrı bölüm olarak yazılır.

**Objektivite kuralı:** %100 KABUL de %100 RET de şüphelidir. RET gerekçesi somut referans olmalıdır ("ben böyle düşünüyorum" yetersiz).

Prosedür: [`.claude/skills/cross-review/SKILL.md`](../../.claude/skills/cross-review/SKILL.md)
