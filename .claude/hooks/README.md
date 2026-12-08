# Oturum Hook'ları (opsiyonel)

**Katman:** L4 — **L5 değil.** | **Playbook sürümü:** v2.0.0 | **Son güncelleme:** 2026-12-08

---

## Bu klasör ne için

Ajan harness'ının desteklediği **oturum hook'ları** buraya konur: bir araç çağrısından önce/sonra çalışan, bağlama bilgi enjekte eden veya hatırlatma yapan script'ler.

**Bunlar L5 sayılmaz.** L5'in tanımı `exit 1` (git/CI) ya da `exit 2` (kullanıcı düzeyi kit bekçisi) veren katmandır (`00 §A.4`, `§F.2`). Oturum hook'ları:

- **bloklamaz** — hatırlatır
- **platforma bağlıdır** — kabuk, işletim sistemi ve harness sürümüne göre değişir
- **kuralın yerine geçmez** — kural her zaman metodolojide, talimatlarda ve skill'de yazılıdır

Bir kural yalnız buradaki bir script'e dayanıyorsa, o kural **yazılı değildir**.

---

## Kullanıcı düzeyi kitin bekçileri — bu klasörden ayrı

Playbook'un `user-kit/` klasörü makineye bir kez, kullanıcı düzeyinde (`~/.claude`) kurulan bir bekçi kiti taşır (kurulum ve ayar: [`user-kit/README.md`](../../user-kit/README.md)). Kitin bekçileri bu klasördeki oturum hook'larından farklıdır:

| | Bu klasör (proje oturum hook'ları) | Kullanıcı düzeyi kitin bekçileri |
|---|---|---|
| Nerede | `.claude/hooks/`, kaydı `.claude/settings.json` | `~/.claude/hooks/`, kaydı kullanıcı ayar dosyası; projede dosyası yoktur |
| Etki | **Bloklamaz**, hatırlatır | **Engeller** — kural ihlalinde araç çağrısını `exit 2` ile reddeder ve nedenini ajana yazar |
| Kapsam | Yalnız bu proje | Makinedeki bütün projeler; projeye özgü kurallar (yardımcı düzeni, paralel task, CR bekçisi) yalnız kitin ayar dosyasında listelenen projelerde |
| Örnek | Post-merge workflow hatırlatıcısı | Alt ajan model ve effort bekçisi, heredoc ve git bekçisi atlatma yasağı, büyük dosya ve bağlam sınırı, adım başına doğrulayıcı sınırı, merge denetimi |

İki tür de **kuralın yerine geçmez**. Kitin zorladığı her kural `.claude/INSTRUCTIONS.md`'de (özellikle §9, "Alt ajanların koşumu") ya da metodolojide yazılıdır; kit kurulu olmayan bir makinede kural yine geçerlidir, yalnız zorlayan yoktur. Bekçinin engellediği çağrı kurala uygun yeniden yapılır; bekçiyi sözcük değiştirerek ya da başka bir yoldan dolanmak yasaktır (`GUARDRAILS.md` §8). Bekçilerin kural katmanlarındaki yeri metodolojinin "Kural katmanları" bölümündedir.

---

## Kayıt

Hook'lar `.claude/settings.json` içinde kaydedilir — **repo'da izlenen** dosya. Kişisel ayarlar `.claude/settings.local.json`'dadır ve `.gitignore`'dadır.

| Dosya | İzlenir mi | İçerik |
|---|---|---|
| `.claude/settings.json` | ✓ Evet | Ekip geneli hook kayıtları + paylaşılan izin listesi |
| `.claude/settings.local.json` | ✗ Hayır | Kişisel/makineye özgü ayarlar |
| `.claude/hooks/*.log` | ✗ Hayır | Hook çalışma zamanı çıktıları |

Kullanıcı düzeyi kitin bekçileri bu dosyalara yazılmaz; kit kendi kurulum betiğiyle kullanıcı ayarlarına kaydolur.

---

## Faydalı desenler

| Amaç | Nasıl |
|---|---|
| **Post-merge workflow hatırlatıcısı** | Merge komutu algılandığında, o commit için tetiklenen workflow ID'lerini bağlama enjekte et. `validate` skill'i Adım 18'in (post-merge CI watch) unutulmasına karşı yapısal destek. |
| **Salt-okunur komut ön onayı** | Sık kullanılan zararsız komutları otomatik onayla; izin sorularını azalt. |
| **Oturum başı durum enjeksiyonu** | Açık PR'lar veya son CI durumu gibi bağlamı oturum başında hazır et. |

Engelleme gereken bir kural için bu klasöre bloklayan bir script yazılmaz; ya L5'e (`scripts/git-hooks/`, CI) ya da kullanıcı düzeyi kite gider.

---

## Kural

Bir oturum hook'u eklenirken **kural nerede yazılı** sorusu cevaplanır. Hook yalnız hatırlatıcıdır; kuralın kendisi `Docs/00_PROJECT_METHODOLOGY.md`, `.claude/INSTRUCTIONS.md` veya ilgili skill'de bulunmalıdır. Hook silinince kural ayakta kalmalıdır.
