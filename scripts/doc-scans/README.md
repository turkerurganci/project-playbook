# Doküman tarama betikleri

Doküman döneminin mekanik denetimleri için genel, parametreli betikler. Kurallar `.claude/checklists/document-stage.md`'de, koşum biçimi `audit` ve `cross-review` skill'lerinde yaşar; bu klasör yalnız araçları taşır. Betikler yalnız okur, dokümanlara yazmaz; çıktıları **adaydır** — her satır okunur, ya uygulanır ya gerekçesiyle elenir.

| Betik | Ne denetler | Checklist |
|---|---|---|
| `decision_log_lint.py` | Karar kaydında çift numara; kaçışsız `\|` yüzünden bölünmüş satır (sütun sayısı); ⚠ listesinin konu hücresi ⚠ taşıyan satırlarla eşitliği (`--warn-list`); aşamanın süreç maddesinin yanlış bölüme yazılması (`--section-check`) | §3, §7 (3. ve 6. adım) |
| `back_reference_scan.py` | Önceki kararı daraltan / değiştiren kararın eski satıra geri işaret bırakıp bırakmadığı; `--all` her anmayı aday sayar (çakışma taramasının ikinci geçişi); hükmedilmiş çiftler `--judged` dosyasında | §3, §7 (3. adım) |
| `source_line_check.py` | Bölüm gövdesinde anılan her karar numarasının bölümün Kaynak satırında bulunması | §3; `cross-review` Faz 5 madde 4 |
| `term_scan.py` | Geri beslemede değişen kuralın anahtar terimlerinin üst dokümanlardaki bütün eşleşmeleri (Türkçe büyük/küçük harf katlamasıyla) | §3, §6 |

Her betik `--help` ile kullanımını yazar. Python 3, yalnız standart kütüphane.

## Kurallar

- **Betik kullanılmadan önce iki yönlü sınanır** (`audit` skill'i, "Koşum biçimi" 4. madde): eşleşmelerin birkaçı elle örneklenir (desen başka bir kimlik ailesine ya da tarihe takılıyor mu); bilerek bozulmuş bir örnek dosyada (çift numara, kaçışsız çubuk, eksik geri işaret, Kaynak satırında olmayan numara) betiğin hepsini bulduğu görülür.
- **Genişletilen betik önceki kümeyi değiştirmemelidir:** önceki kapsamın çıktısı yeni sürümün çıktısıyla `cmp` / `diff` ile karşılaştırılır.
- **Sayım komutuyla yazılır:** bir karara ya da plana giren her sayım onu üreten komutla birlikte yazılır.
- **Belge yazan betik LF yazar** (`open(..., newline='\n')`); Windows'ta varsayılan CRLF diff'i ve satır sonu bekçisini bozar.
- **Belgeye özgü tek kullanımlık betikler** (bir aşamanın paketleyicisi, bir dokümanın matris envanteri) projenin kendi deposunda kalır; buraya yalnız genel ve parametreli betik girer.
