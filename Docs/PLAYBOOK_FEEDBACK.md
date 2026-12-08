# <PROJE> — Playbook Geri Bildirimi

**Son güncelleme:** YYYY-AA-GG | **Satır:** 0 | **Gönderilen:** 0

> **Amaç:** Bu projede öğrenilip playbook'a (bu repo `<playbook sürümü>`'nden kuruldu) geri gitmesi gereken **her** şeyin tek listesi (`00 §K.1`).
>
> **Gönderim:** Proje tamamlandıktan sonra, proje sahibi gönderir. O güne kadar liste yalnız büyür.

---

## Kayıt kuralları

1. **Ne girer:** playbook'tan gelen bir dosyaya dokunan ya da dokunması gereken her öğrenim — bu repoda uygulanmış olsun olmasın. Bu dosyalar: `Docs/00_PROJECT_METHODOLOGY.md`, `CLAUDE.md`, `SETUP.md`, `.claude/` (talimatlar, checklist'ler, skill'ler, hook'lar), `scripts/`, `.github/`, doküman ve rapor şablonları. **Proje dışı genel dosyalar da girer:** kullanıcı düzeyi kitten (`user-kit/`) makineye kurulan dosyalar — `~/.claude/` altındaki bekçiler ve araçları, `rules/agent-rules.json`, genel skill'ler, yönetici yardımcı düzeninin talimatları, genel `CLAUDE.md` parçası, `settings.json`'ın hook bağlantıları. Yalnız ürüne ait kural girmez.
2. **Ne zaman:** öğrenim doğduğunda. En geç aşama kapanışının öğrenim terfisi adımında (`.claude/checklists/document-stage.md` §7 Aşama kapanışı, 5. adım) ya da faz kapısının öğrenim adımında (`skills/gate-check` Adım 7). Yönetici yardımcı düzeninde iş sırasında çıkan süreç iyileştirmesi önce aday listesine yazılır; faz kapısı listeyi bu kayda aktarır.
3. **İçerik kopyalanmaz:** satır öğrenimin adını, kaynağını, bu repoda uygulandığı yeri ve playbook'taki hedefi yazar. Metin kaynağındadır.
4. **Satır silinmez.** Gönderilen satırın durumu `Gönderildi — <playbook PR'ı ya da sürümü>` olur. Proje sahibinin reddettiği öneri de satır olarak kalır ve **kararıyla birlikte** gider.
5. **Tamlık ağı — gönderimden önce:** kurulumdan bu yana playbook dosyalarındaki bütün değişiklikler listeyle karşılaştırılır; listede karşılığı olmayan değişiklik satır olarak eklenir.

   ```
   git log --oneline <kurulum-commit>..HEAD -- Docs/00_PROJECT_METHODOLOGY.md CLAUDE.md SETUP.md .claude/INSTRUCTIONS.md .claude/GUARDRAILS.md .claude/CONTEXT.md .claude/checklists .claude/skills .claude/hooks scripts .github
   ```

   Komuttaki kurulum commit'i yer tutucusu projenin template'ten oluşturulduğu commit'tir; kurulumda doldurulur (`SETUP.md` §7; bulmak için `git log --reverse --format=%h | head -1`). Karşılaştırma commit düzeyindedir: commit'in karar ya da PR numarası bir satırda geçmiyorsa commit ya bir satıra bağlanır ya da gerekçesiyle dışarıda kalır (ör. yalnız bu projenin dokümanlarına özgü tarama betikleri).

   **Proje dışı dosyalar git'te değildir; yukarıdaki komut onları görmez.** Bu yüzden değiştikleri anda elle satır yazılır (kural 2) ve gönderimden önce kurulumdan bu yana değişen dosyaların listesi ayrıca karşılaştırılır:

   ```
   find ~/.claude/hooks ~/.claude/rules ~/.claude/skills ~/.claude/helper ~/.claude/CLAUDE.md ~/.claude/settings.json -type f -newermt <kurulum-tarihi> -not -path '*/backup/*' -not -path '*/staging/*' -not -path '*/kit-backup/*'
   ```

   Komuttaki kurulum tarihi yer tutucusu kurulum commit'inin tarihidir (yıl-ay-gün); kurulumda doldurulur.

   Listedeki her dosyada kurallar tek tek karşılaştırılır (her kuralın açıklama yorumu, `agent-rules.json` anahtarları ve `checklist` maddeleri); dosyanın listede olması yetmez (`00 §K.1`).

**Durum sözlüğü:** `Uygulandı` — bu repoda uygulandı, playbook'a gidecek · `Aday` — henüz karara bağlanmadı, kapısı satırda · `Onay bekliyor` — metodoloji değişikliği, proje sahibinin onayında · `Öneri` — proje dışı dosyaya (`~/.claude`) bilgi olarak yazılan öneri, bu repoda uygulanmaz · `Reddedildi` — proje sahibi bu repoda uygulanmamasına karar verdi; satır kalır ve gönderimde kararıyla birlikte gider · `Projeye özgü?` — gönderirken ayıklanacak · `Gönderildi`

---

## Liste

| # | Öğrenim | Kaynak | Bu repoda | Playbook'ta hedef | Durum |
|---|---|---|---|---|---|
