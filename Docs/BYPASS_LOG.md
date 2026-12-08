# <PROJE> — Bypass ve Süreç İhlali Kaydı

> Disiplin kapılarının bypass edildiği her durum burada kayıtlıdır. **Hook'lar bu dosyaya otomatik satır ekler.**
>
> **Kural:** Bypass kullanıldıktan sonraki **ilk normal commit'te** bu dosyadaki değişiklik commit'lenir.

---

## `[kind]` önekleri

| Önek | Ne zaman |
|---|---|
| `[direct-push]` | Korunan dala direct push bypass'ı (`PB_ALLOW_DIRECT_PUSH=1`, pre-push Layer 1) |
| `[ci-failure]` | Dalın son CI run'ı başarısızken push bypass'ı (`PB_ALLOW_DIRECT_PUSH=1`, pre-push Layer 2). Kırık commit'in üstüne düzeltme commit'i ekleyen push bypass **gerektirmez** (Layer 2 uyarıyla geçirir); bu etiket yalnız aynı commit'i ya da kırık commit'in soyundan gelmeyen geçmişi push etmek içindir. |
| `[bundled-pr]` | Dal izolasyon bypass'ı (`PB_ALLOW_BUNDLED=1`, commit-msg veya pre-push Layer 3). Ayrıca: bir task'ın PR'ı açılmadan başka bir PR'a gömülmesi (bitiş kapısı ihlali) de bu etiketi alır. |
| `[secret]` | Sır guard'ı bypass'ı (`PB_ALLOW_SECRET=1`, pre-commit). **Diğerlerinden farklıdır:** yanlış pozitifse desen daraltılır; gerçek sır commit'lendiyse olay **geri alınamaz** — değer döndürülür, geçmiş temizliği yeterli değildir. |
| `[skip-guard]` | CI guard job bypass'ı (commit mesajında `[skip-guard]`) — hook değil, CI tarafı |

---

## Bypass'ın maliyeti (okumadan bypass'a başvurma)

- Bypass **sessiz** olmaz: hook satır yazar, o satır working tree'yi kirletir, kirli tree bir sonraki oturumun başlangıç kapısını tetikler.
- Post-merge kozmetik düzeltmeyi direct-push ile yapmak **döngü** yaratır: bypass push → hook log satırı → dirty tree → yeni bypass commit'i gerekir. Bu durumda doğru çözüm `chore:` PR'ıdır.
- CI guard job ayrı bir katmandır: hook bypass'ı push'u geçirse bile commit mesajında PR referansı yoksa CI kırmızı yanar. **İki mekanizma birlikte düşünülmelidir.**

---

## Log

> Şablon bu tabloyu **boş** getirir. Kurulumda burada satır varsa playbook'un kendi deposundan kalmıştır ve bu projede olmamış bir bypass'ı bildirir: silinir. İlk push'u bypass'sız yapmak için hook'lar ilk push'tan sonra kurulur; CI guard'ı ilk commit'te `[skip-guard]` ile geçilir (`ci.yml` "0. Guard").

| Tarih | Kullanıcı | Dal | Commit | Sebep |
|---|---|---|---|---|
