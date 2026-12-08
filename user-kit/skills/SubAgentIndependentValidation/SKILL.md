---
name: SubAgentIndependentValidation
description: Bağımsız doğrulama (validasyon) akışı — talimat dosyasını hazırla, kullanıcıya göster ve hemen ("başlat" beklemeden) izole alt ajana (fork değil) yalnız o dosyayı okutarak doğrulat, raporu talimattaki dosyadan oku ve yorumla, iki-tur temiz kuralını uygula. "doğrula", "validasyon yap", "doğrulama talimatı hazırla", "başlat" (bekleyen bir doğrulama talimatı varken), "raporu oku/incele" isteklerinde kullan. Plan, kod incelemesi, test planı vb. her tür doğrulamada geçerlidir; proje bağımsızdır. Proje kurallarında yazılı bir yönetici düzeni açıkken talimat gösterilmez, "başlat" beklenmez (§0).
---

# Doğrulama akışı

**Katman:** kullanıcı düzeyi kit | **Sürüm:** v2.0.0 | **Son güncelleme:** 2026-12-08

Doğrulamanın bağımsızlığı, sohbeti görmeyen izole bir alt ajanla sağlanır. İki şey güvenceye alınır: doğrulayıcı **yalnız verilen metinle** çalışır, sonuç **doğru yerden** okunur. Bu dosyadaki adımların hiçbiri atlanmaz, sırası değişmez — tek istisna §0'dır.

## 0. Yönetici düzeni istisnası — "başlat" beklenmez

**Ne zaman:** Projenin kural dosyalarında yazılı bir yönetici düzeni açıkken (playbook projelerinde `.claude/INSTRUCTIONS.md` > Onay ekonomisi > "Yönetici yardımcı düzeni" ve Implementation çalışma modeli > "Doğrulama döngüsü"). Düzen kapalıysa, yazılı değilse ya da kullanıcı o doğrulama için "göster" derse akış olduğu gibi işler.

**Ne değişir:** doğrulamayı yönetici (yardımcı düzeninde yardımcı) kendisi başlatır.
- Talimat kullanıcıya gösterilmez; §1'in son iki maddesi (göster, hemen başlat) ve §5'teki "gösterilir" adımları uygulanmaz.
- Talimatın özeti (`Get-FileHash` ya da `sha256sum`) yazıldığı anda alınır; §2'nin 1. adımı o değere karşı yapılır.
- Sonuç kullanıcıya §4'teki gibi tek tek değil, düzenin kuralına göre bildirilir (ör. yalnız çok kritik bulgu ya da faz/aşama sonu özeti).

**Ne değişmez:** talimatı yönetici yazar ve kendi yorumunu katmaz (§1); alt ajan `general-purpose`, fork değil, güçlü model + `high` (§2'deki istisna dışında); görev metni tek satır (§2); sonuç dönüş metninden değil rapor dosyasından okunur (§3); iki-tur kuralı (§5). Yapımı yapan ajan doğrulamayı başlatmaz — başlatan yönetici.

**Neden:** Yönetici düzeninde kullanıcı her doğrulamayı tek tek başlatmaz; bağımsızlığı sağlayan şey kimin başlattığı değil, doğrulayıcının yalnız talimatla çalışması ve sonucun rapor dosyasından okunmasıdır.

## 1. Talimat dosyasını hazırla

- Talimatı **ana ajan** yazar. Dosya işin çalışma klasöründe durur. Ad: `…-DOGRULAMA-N.md` (N = tur no; ilk tur için tur no yazmamak da olur, sonraki turlar `-2`, `-3`…). Önceki turun talimatının üstüne yazılmaz; her tur ayrı dosyadır.
- Rapor yolu talimatın içinde **tam mutlak yol** olarak yazılır: `…-RAPORU-N.md`, aynı klasörde. Yol talimatla aynı tur numarasını taşır.
- Talimat **kendi başına yeterli** olmalı: doğrulayıcı bu sohbeti, iş takip geçmişini, ana ajanın analizini bilmez. Talimatta bulunması gerekenler:
  - Ne doğrulanıyor: iş kimliği, belge/kod yolları, commit'ler, kapsam (hangi dosyalar, hangi sürüm).
  - Neye bakılacak, hangi sorulara cevap aranacak.
  - Ortam kısıtları: salt okur çalışma; doğrulayıcı **kodu, planı, veritabanını değiştirmez**, yalnız raporu yazar. Canlı/paylaşılan ortam uyarıları, kullanılacak salt okur araçlar ve ayar dosyası, gizlilik kuralları (ayar satırı, belirteç maskeleme vb.), o işe özgü yasaklar (ör. dış sisteme gönderim yapılmaması).
  - Rapor biçimi: başlıkta **iş kimliği ve tur no** (örn. `# <iş> Doğrulama Raporu — Tur 2`), başlangıç/bitiş saati, sonuç (TEMİZ / DÜZELTME GEREKLİ), bulgular seviyeleriyle (Kritik / Orta / Düşük ya da işin kendi sınıfları), her bulguda yer (dosya:satır ya da belge bölümü), gerekçe, öneri.
  - Temiz ölçütü (aşağıda §5) talimata baştan yazılır.
  - **Bulgu seviyelerinin tanımını bu skill koymaz; onu kullanan iş gönderir.** Tanım, doğrulamayı isteyen işin kuralındadır (ör. playbook projelerinde `validate` skill'inin bulgu sınıfları ve verdict'i, `audit`/`cross-review` skill'lerinin seviyeleri). Talimata aynen kopyalanır; doğrulayıcı seviyeyi kendi yargısıyla değil bu tanıma göre verir. İşin kendi sınıf adları yoksa "Kritik / Orta / Düşük" adları kullanılır; ama tanımları yine yazılı olmalıdır (sonraki madde).
  - **Tanım yoksa doğrulama başlamaz:** işin kuralında seviye tanımı yoksa talimatı yazan tanımı kendisi uydurmaz. Seviyeler doğrulamadan önce kullanıcıya sorulur ve işin kuralına (skill ya da proje notu) yazılır; sonraki doğrulamalar onu kullanır.
    - **Neden:** Tanım olmayınca her doğrulayıcı seviyeyi kendi yargısıyla verir; tek bir yanlış "Orta" yeni bir tur başlatır ve iş uzar.
  - Sonraki turlarda: önceki turun bulgularının nasıl işlendiği ve doğrulayıcının bunların doğru işlenip işlenmediğine de bakması.
  - İşte süre ölçümü varsa doğrulayıcının başlangıç/bitiş saatini rapora yazması.
- Talimata **ana ajanın kendi sonucu ya da beklediği cevap yazılmaz** (örn. "bence (A) doğru, onayla"). Doğrulayıcıyı yönlendiren çerçeve bağımsızlığı bozar. Gerekli bağlam olgu olarak verilir, yargı olarak verilmez.
- Talimat yazılınca kullanıcıya gösterilir: dosyanın tam yolu, kısa içeriği ve rapor yolu. Gösterildiği anda dosyanın özeti alınır (`Get-FileHash <talimat> -Algorithm SHA256` ya da `sha256sum`) ve not edilir.
- **"Başlat" beklenmez:** talimatı gösteren mesajla birlikte §2'ye geçilip doğrulama hemen başlatılır; "talimat mı yazayım, başlatayım mı" diye de sorulmaz. Kullanıcı bir doğrulama için "göster, başlatma" derse beklenir.
  - **Neden:** Bekleme her turu kullanıcının bir sonraki mesajına bağlar; doğrulama zaten salt okurdur ve talimat gösterildiği için kullanıcı gerekirse durdurabilir.

## 2. İzole alt ajanı aç

Talimat yazılıp gösterilince, sırayla:

1. **Talimat değişmedi mi:** özet yeniden alınır, §1'de not edilen değerle aynı olmalı. Farklıysa başlatılmaz; kullanıcıya söylenir, yeni hâli gösterilir. Gösterildikten sonra talimat değiştirilmez; değişiklik gerekirse yeni hâli gösterilip öyle başlatılır.
2. **Başlangıç durumu:** saat alınır (`Get-Date -Format o` ya da `date -Iseconds`), rapor yolunda dosya var mı, varsa son değişiklik zamanı not edilir. Rapor yolunda dosya zaten varsa (eski bir tur) kullanıcıya söylenir; talimat yanlış yolu gösteriyor olabilir.
3. **Ajanı aç:** `Agent` aracı, `subagent_type: "general-purpose"`.
   - **Asla `fork` değil** — fork sohbeti miras alır, bağımsızlık biter.
   - Güçlü model (`model: "opus"`) ve `effort: "high"` **birlikte** verilir (kullanıcı düzeyi CLAUDE.md > "Alt ajan modeli ve effort"; kullanıcı başka bir değer derse o geçer). Kitin bekçisi doğrulama etiketli ajanı model ya da effort uymuyorsa engeller; engellenirse kurala uygun değerlerle yeniden çağrılır.
   - İstisna: yardımcı düzeni açık projede yüksek risk dışı task'ın doğrulaması `[dogrulama-orta]` / `[yeniden-dogrulama-orta]` ile güçlü model + `medium` koşar. Yüksek riskli (para, güvenlik) task ve emin olunmayan her durum yine `high`. Bekçinin yüksek riskli task'ta orta effort engeli yalnız projesi kitin ayar dosyasında `parallelTasks.projects` listesinde olan projede çalışır; öteki projede kural yazılıdır (`INSTRUCTIONS.md` "Doğrulama döngüsü"), bekçi zorlamaz. Kapsam ve talimat effort'la değişmez.
   - Görev metni (`prompt`) **tek satırdır, başka hiçbir şey yoktur**:

     ```
     <talimat dosyasının tam yolu> dosyasını oku ve talimata göre doğrulamayı yap; raporu talimatta yazan yola yaz.
     ```

   - Bulgu, yorum, öneri, "dikkat et şuna" notu, sohbetten özet — hiçbiri görev metnine girmez. Gerekli her bilgi talimat dosyasındadır; eksikse talimat düzeltilip kullanıcıya yeniden gösterilir (§1).
   - `description` kısa ve nötr olur (örn. `[dogrulama] <iş> tur 2`).
   - Ajan arka planda çalışabilir; bitince bildirim gelir. Beklerken sonuç uydurulmaz, kullanıcı sorarsa "hâlâ çalışıyor" denir. (Yönetici yardımcı düzeninde alt ajanlar ön planda açılır; bkz. `helper/operating-rules.md`.)
4. Ajan çalışırken talimat dosyasına, plana ya da koda dokunulmaz.

**İzolasyon:** `general-purpose` alt ajan önceki sohbeti görmez. Ona yalnız görev metni, kullanıcı düzeyi CLAUDE.md, proje hafızasının dizini, ortam bilgisi ve araç listesi ulaşır — yeni bir oturumun gördüğüyle aynı. Ajan iş takip sistemini, kodu ve koddaki yorumları okuyabilir; bu yeni bir oturum için de aynıdır.

## 3. Sonucu doğru yerden oku

Ajan bitince sonuç **ajanın dönüş metninden alınmaz**; dönüş metni yalnız "bitti" işaretidir. Sonuç rapor dosyasından okunur. Okumadan önce denetim:

1. Dosya talimatta yazan **tam yolda** var mı. Başka bir yola yazdıysa ya da hiç yazmadıysa kullanıcıya söylenir; dönüş metni rapor yerine konmaz.
2. Son değişiklik zamanı **başlatma saatinden sonra** mı (ve §2'de not edilen eski değerden farklı mı). Değilse bu, bu turun raporu değildir.
3. Başlıkta **doğru iş kimliği ve tur no** yazıyor mu.
4. Ajan doğrulanan şeyi değiştirmemiş olmalı: başlatma saatinden sonra değişmiş dosyalara bakılır (çalışma klasörü ve ilgili kod dizinleri; rapordan başka değişen dosya olmamalı; `git status`). Talimat dosyasının özeti hâlâ aynı olmalı. Beklenmeyen değişiklik varsa kullanıcıya söylenir, kendiliğinden geri alınmaz.

Denetimlerden biri tutmazsa rapor uydurulmaz, tahminle doldurulmaz; ne görüldüyse kullanıcıya olduğu gibi söylenir.

## 4. Raporu yorumla, kullanıcıya yaz

- Rapor baştan sona okunur, sonra kullanıcıya kısa yazılır:
  - Sonuç (TEMİZ / DÜZELTME GEREKLİ) ve seviye dağılımı.
  - Öne çıkan bulgular, her biri tek cümle, ve ne yapılmalı.
  - Raporla aynı fikirde olunmayan bulgu varsa bu ayrıca ve gerekçesiyle söylenir; raporun yazdığı ana ajanın yorumuyla karıştırılmaz.
  - Kullanıcı kararı gereken noktalar (öneriyle birlikte).
  - Raporun tam yolu.
- Kullanıcı kararı gerekmeyen bulgular işlenir; karar gerekenlerde cevap beklenir.
- **Bulgular turun SON mesajında da listelenir:** araya yazılan metin kullanıcıya ulaşmayabilir. Turun son mesajında her bulgu tek sade cümleyle (yüksek ve orta seviyeler tek tek, düşükler kısa liste) ve her birinde ne yapıldığı yazılır.
  - **Neden:** Ara mesajlardaki bulgu listesi kullanıcının ekranında görünmeyebilir; tur ancak son mesajdaki listeyle kapanmış sayılır.

## 5. Temiz ölçütü ve sonraki tur

- **Yüksek ya da orta seviye bulgu varsa:** düzeltmeler yapılır (kullanıcı kararı gerekenler onunla), sonraki turun talimatı `…-DOGRULAMA-(N+1).md` olarak yazılır (önceki turun bulgularının nasıl işlendiği içinde), kullanıcıya gösterilir ve hemen başlatılır. Sayaç sıfırlanır.
- **Yalnız düşük seviye varsa ve bir önceki tur da yalnız düşük idiyse:** 3. tur yapılmaz, belge/kod **temiz kabul edilir** ve kullanıcıya açıkça bildirilir: "iki tur üst üste yalnız düşük bulgu → temiz kabul edildi, 3. tur yapılmadı". O iki turun düşük bulguları işlenir ya da sonraki aşamanın notlarına yazılır. Sonra sonraki aşamaya geçilir.
- **Yalnız düşük ama önceki tur yüksek/orta idiyse (ya da ilk tursa):** düşükler işlenir, bir tur daha yapılır (talimat yazılır, gösterilir, hemen başlatılır).
- İşin kuralı farklı bir temiz ölçütü koyuyorsa (ör. belirli bir adımda tek temiz turun yetmesi) o işin kuralında yazılı olmalıdır; yazılı değilse bu bölüm geçerlidir. FAIL sonrası yeniden doğrulama her durumda **tam kapsamlıdır**, hedefli kapsam yasaktır.
- **Neden:** Düşük bulguları işleyip her seferinde yeni tur açınca döngü bitmez — her düzeltme yeni bir düşük bulgu doğurur. İki temiz tur hem düzeltmenin tuttuğunu hem de yeni bir ciddi sorun çıkmadığını gösterir.

## 6. Kayıt

- İşin hafıza notunda (varsa) hangi turun talimatı/raporu hangi dosyada, sonuç ne, sıradaki adım ne — kısa bir satır güncellenir.
- İş takip sistemine ya da başka bir yere doğrulama sonucu yazılacaksa kullanıcı ister, kendiliğinden yazılmaz.
