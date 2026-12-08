# Audit Raporları

`/audit XX` çıktıları: `XX_AUDIT.md` (tekrar turları `XX_AUDIT_R2.md`); `/deep-review XX` çıktıları: `XX_DEEP_REVIEW.md`. Hedefli bir mercek ayrı koştuysa (ör. güvence merceği) raporu `XX_<MERCEK>_LENS.md` adını alır.

**Denetlenebilirlik kuralı:** Bir audit raporu, envanter toplamı ile eşleştirme sayısı **eşleşmiyorsa** geçersizdir — öğe atlanmış demektir. Rapor bu iki sayıyı açıkça gösterir.

**Koşum özeti:** çok mercekli koşumda (`audit` skill'i, "Koşum biçimi") rapor başında mercek ve doğrulayıcı sayısı, ham bulgu sayısı, hükme bağlanan bulgular (doğru · kısmen · çürük), uygulanan şartname çiftleri ve doğrulanmadan kalanlar yazılır. Doğrulanmadan kalan bulgu varsa sonraki adımın girdisi olarak adıyla listelenir; rapor kapsamı bitmiş gibi yazılmaz. Geri beslenen üst dokümanlar sürümleriyle anılır.

Prosedür: [`.claude/skills/audit/SKILL.md`](../../.claude/skills/audit/SKILL.md) · [`.claude/skills/deep-review/SKILL.md`](../../.claude/skills/deep-review/SKILL.md)
