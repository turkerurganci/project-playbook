# Git Hooks — Mekanik Zorlama Katmanı (L5)

Bu hook'lar **iyi niyete bağlı olmayan** savunma katmanıdır. Disiplin kuralları
`.claude/INSTRUCTIONS.md` ve skill'lerde yazılıdır; burası onların `exit 1` veren karşılığıdır.

---

## Hook'lar

| Hook | Ne yapar |
|---|---|
| `pre-commit` | **Sır guard'ı.** Staged içerikte sır dosyası yolu, private key bloğu veya bilinen sır anahtarına gerçek değer ataması varsa **commit'i** bloklar |
| `commit-msg` | `task/TXX-*` dalında yapılan her commit'in subject'i kendi TXX'inden farklı bir TXX referansı içeriyorsa **commit'i** bloklar (bundled-PR'ın birincil savunması) |
| `pre-push` | Üç katman: **(1)** korunan dallara direct push · **(2)** push edilen dalın son CI run'ı başarısızsa (kırık commit'in üstüne düzeltme commit'i ekleyen push uyarıyla geçer) · **(3)** dalda yabancı TXX commit'i varsa — push'u bloklar |
| `test-pre-commit.sh`, `test-pre-push.sh` | Bekçilerin sınamaları: geçici bir depoda örnekleri tek tek stage'ler ya da push satırı verir, çıkış kodunu beklenenle karşılaştırır. Bekçiyi değiştiren her PR ikisini de koşar: `bash scripts/git-hooks/test-pre-commit.sh` · `bash scripts/git-hooks/test-pre-push.sh` |

> **Sır guard'ı bilinçli olarak jeneriktir.** Domain'e veya sağlayıcıya özgü kalıp içermez — o kalıplar `hooks.config`'e yazılır, hook gövdesine değil. Aşırı hevesli bir tarayıcı yanlış pozitif üretir, yanlış pozitif bypass alışkanlığı doğurur ve guard fiilen ölür.

### Sır guard'ı: atama biçimi

İçerik katmanı bir satırı ancak **atama** biçimindeyse aday sayar:

- **Anahtar ayırıcının solunda durur.** Sır anahtarı adı ilk `=` ya da `:` işaretinin solundadır (`API_KEY=…`, `"apiKey": …`, `password: …`). Düz metinde bir etiketten sonra geçen sözcük (`Sorun: … token …`) atama değildir. Ayırıcısı olmayan satır da atama değildir; `.netrc` gibi ayırıcısız biçimler yol katmanında yakalanır.
- **Sol taraf anahtar gibi görünür.** En çok iki ön sözcük (`export`, `const` …) ve tek bir tanımlayıcı. Bir cümle ya da yol (`POST /api/get-token: …`) sır anahtarı sözcüğünü taşısa da atama sayılmaz.
- **Kabuk seçeneği anahtarı gizlemez (kapatılan açık).** Ortam değişkeni geçiren seçenek (`-e "KEY=değer"`, `-e KEY=değer`, `--env "KEY=değer"`, `--env=KEY=değer`) soyulur ve kalan atama denetlenir. Satırdaki her seçenek ayrı adaydır: aynı satırdaki ikinci seçenek (`-e A=x -e API_KEY=…`) ve tek satırlık komutun içindeki seçenek (`docker run --rm -e "KEY=…" img`) da denetlenir. Seçeneğin adayı tek kabuk sözcüğüdür; sonraki seçenek ya da imaj adı değere katılmaz.

Neden: düz metni sır sanan bekçi, metni alıntı bloğuna saklama gibi geçici çözümler öğretir; bu da bekçinin yorum atlama kuralına yaslanan bir bypass alışkanlığıdır.

### Sır guard'ı: dar istisnalar

İçerik katmanı "sağ taraf 8+ karakter ve yer tutucu değilse bulgu" kuralıyla çalışır; üstüne yalnız şu dar istisnalar vardır. İstisna yalnız o satırı atlar; aynı dosyanın yol ve private key denetimi sürer.

1. **Kilit dosyaları** (`packages.lock.json`, `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `Cargo.lock`, `poetry.lock`) atama denetiminden muaftır. Yol katmanı ve private key bloğu denetimi bu dosyalarda da sürer. İstisna dosya adına göredir (`yarn.lock.bak` muaf değildir).
2. **Kaynak kod dosyalarında** (`.cs .ts .tsx .js .jsx .py .go .rb .php .java .kt .rs .swift .razor .cshtml`) sağ taraf, satır sonundaki `;` `,` `)` `{` ve boşluklar kırpıldıktan sonra **tamamıyla** şunlardan biriyse satır aday sayılmaz: tek tanımlayıcı ya da noktalı zincir (`CancellationToken`, `builder.ConnectionString`, `options.Value.ApiKey`), `nameof(<zincir>)`, `null`, `default`, `default(<tip>)` ya da tek bir yer tutucu (`"changeme"`, `"<YOUR_KEY>"`, `""`). Rakamla başlayan, tırnak, parantez (çağrı), köşeli parantez, `+` ya da boşluk içeren sağ taraf istisnaya girmez (`Foo.Bar + "…"`, `Convert.FromBase64String("…")`, `some_func(x)`, `0x…` yine yakalanır). Birleştirme ya da birden çok tırnaklı parça (`"<" + gizli + ">"`) yer tutucu sayılmaz.
3. **Yalnız `.sh` dosyasında**, sağ taraf (sondaki boşluk, ters bölü ve bir çift çift tırnak kırpıldıktan sonra) **tamamıyla** değeri başka yerden okuyan tek bir açılımsa satır aday sayılmaz: `$(cat <yol>)` (yol yalnız `/`, `$AD/` ya da `${AD}/` ile başlar), `$AD` ya da `${AD}`; ayrıca anahtar `_FILE` ile bitiyorsa ve değer mutlak yolsa (`POSTGRES_PASSWORD_FILE=/run/secrets/…`: sırrın dosya yolu, sır değil). Açılımın çevresinde metin, `$(echo <değer>)`, iç içe komut, çıplak sözcük ya da göreli yol (`secrets/x`, `./x`) ve yalnız `$AD` yol istisnaya girmez.
4. **Yığına özgü istisnalar** varsayılan olarak **kapalıdır**; `hooks.config`'te adıyla açılır (`PB_STACK_CARVEOUTS`, aşağıda). Ortam değişkeniyle açılamaz. Bugün tek ad vardır:
   - `ef-migration` — .NET EF Core göç sütun kurucusu (`.cs`): sağ taraf tamamıyla aynı satırda kapanan `table.Column<Tür>(…)` ise ve tek tırnaklı dizgi `type: "…"` adlı argümanın veritabanı tür adı biçimindeki değeriyse (küçük harfle başlar; yalnız küçük harf, rakam, boşluk ve sonda isteğe bağlı `(rakam, virgül)`) satır aday sayılmaz. Öteki argümanlar literal-dizgisiz adlı değerlerdir (`nullable`, `maxLength`, `precision`, `scale`, `unicode`, `fixedLength`). `defaultValue: "…"`, `comment: "…"`, konumsal dizgi, birleştirme, ikinci çağrı ya da açık bırakılan çok satırlı biçim istisna dışıdır.

Env, yaml, json, ini, md, config ve uzantısız dosyalarda istisna yoktur (`.sh` yalnız 3. istisnaya girer).

**Hız (ön süzgeç):** içerik katmanı eklenen satırları önce tek geçişte süzer; yalnız sır anahtarı adı geçen satırlar atama denetimine girer. Büyük commit'te (binlerce satırlık üretilmiş göç dosyası gibi) satır başına süreç açılmaz; Windows'ta satır başına süreç dakikalar sürer ve zaman aşımına düşer. Kurallar aynıdır, yalnız hız artar.

**Bilinen sınırlar:** kaynak kodda tırnaksız tek tanımlayıcıya (`Token = AKIAEXAMPLEKEY123`) ya da tırnaksız noktalı zincire (JWT biçimi `a.b.c`) atama geçer; sonraki satıra taşan birleştirmede ilk satır zincirse ikisi de geçer. `ef-migration` açıksa tür adı biçimine uyan küçük harfli bir dizgi (`type: "text sup3rs3cretvalue"`) da geçer — gerçekçi bir sır ataması değildir (göç uygulanamaz), sınır olarak yazılıdır.

### Sır guard'ı: önceden bilinen yanlış pozitifler

Bekçi anahtar **adına** bakar; adı sır sözcüğü taşıyan ama değeri sır olmayan bir **literal** ataması takılır. Örnekler: parola alanının biçim ya da sınıf adı (`PasswordInputClass = "form-password"`), belirteç adlı bir çerez ya da başlık adı (`TokenCookieName = "session-id"`), `ConnectionString` adlı bir yapılandırma anahtarı adı (`ConnectionStringKey = "Database:Main"`).

Çözüm sırası: (1) adı sır sözcüğü taşımayan bir adla değiştir (`LoginFieldClass`, `SessionCookieName`, `DatabaseConfigKey`); (2) değer gerçekten yer tutucuysa yer tutucu biçimi kullan; (3) bekçi yine de yanlışsa kalıbı daraltan bir PR aç. Bypass son çaredir. İşçi talimat şablonları bu listeyi işçiye önceden verir; böylece işçi commit'te takılıp bağlamını harcamaz.

---

## Kurulum (klon başına bir kez)

```bash
bash scripts/git-hooks/install.sh
```

Bu komut `core.hooksPath`'i bu klasöre yönlendirir ve executable bit'lerini garanti eder.

> **Neden kopyalama değil `core.hooksPath`?** Hook dosyaları sürüm kontrollü kalır, edit'ler anında etkili olur, `.git/hooks/` ile stale kopya sorunu doğmaz.

**Doğrulama:**
```bash
git config core.hooksPath   # beklenen: scripts/git-hooks
```

---

## Konfigürasyon (opsiyonel)

`scripts/git-hooks/hooks.config` dosyası oluşturularak varsayılanlar değiştirilebilir:

```bash
PB_PROTECTED_BRANCHES="main develop"   # varsayılan: main
PB_TASK_BRANCH_PREFIX="task/"          # varsayılan: task/

# Sır guard'ı — projeye özgü ek desenler (varsayılanlara EKLENİR, değiştirmez)
PB_SECRET_PATHS='(^|/)certs/|\.jks$'   # ek sır dosyası yolları (regex)
PB_SECRET_KEYS='(WEBHOOK_SECRET|DSN)'  # ek sır anahtar adları (regex)

# Sır guard'ı — yığına özgü dar istisnalar (varsayılan: hiçbiri). Boşlukla ayrılmış adlar.
PB_STACK_CARVEOUTS="ef-migration"      # yalnız .NET EF Core göç dosyası üreten projede
```

> **`PB_SECRET_PATHS` muafiyet listesi değildir, ek engel listesidir:** buraya yazılan desen yakalanan yolları çoğaltır, hiçbir yolu serbest bırakmaz.
>
> **Ayarlar yalnız bu dosyadan okunur.** `PB_PROTECTED_BRANCHES`, `PB_TASK_BRANCH_PREFIX` ve `PB_STACK_CARVEOUTS` komut satırındaki ortam değişkeninden okunmaz; hook dosyayı okumadan önce onları siler. Böylece bekçi `PB_PROTECTED_BRANCHES= git push …` gibi bir ortam değişkeniyle gevşetilemez. Ayarı değiştirmek `hooks.config`'i değiştiren bir commit gerektirir; bu da PR'da görünür.

---

## Test matrisi

| Senaryo | Beklenen |
|---|---|
| `.env` dosyasını stage'leyip commit | ✗ BLOCKED (pre-commit, yol) |
| `.env.example` stage'leyip commit | ✓ PASS (şablon izlenir) |
| İçinde `BEGIN RSA PRIVATE KEY` olan dosya | ✗ BLOCKED (pre-commit, içerik) |
| `API_KEY=<YOUR_KEY_HERE>` satırı | ✓ PASS (placeholder) |
| `API_KEY=sk_live_9f3a...` satırı | ✗ BLOCKED (pre-commit, içerik) |
| `"apiKey": "abcd1234efgh5678"` ya da `password: hunter2hunter2` satırı | ✗ BLOCKED (pre-commit, içerik) |
| `.sh` dosyasında `docker run --rm -e "API_KEY=sk_live_…" img` | ✗ BLOCKED (pre-commit, içerik; seçenek öneki anahtarı gizlemez) |
| `.sh` dosyasında `-e "DB_PASSWORD=$(cat /run/secrets/db_pw)"` | ✓ PASS (değer başka yerden okunuyor) |
| `.netrc` dosyasını stage'leyip commit | ✗ BLOCKED (pre-commit, yol) |
| Markdown'da `Sorun: … ek sır (token/link) gerektiği yazılmıyor.` satırı | ✓ PASS (anahtar ayırıcının solunda değil — düz metin) |
| `PB_ALLOW_SECRET=1 git commit` | ⚠ WARN + PASS, BYPASS_LOG `[secret]` kaydı |
| `git push origin main` | ✗ BLOCKED (Layer 1) |
| `PB_ALLOW_DIRECT_PUSH=1 git push origin main` | ⚠ WARN + PASS, BYPASS_LOG kaydı |
| `PB_PROTECTED_BRANCHES=x git push origin main` | ✗ BLOCKED (Layer 1; ortam değişkeni okunmaz) |
| `git push origin task/T21-x` (CI yok / son CI success, temiz commit'ler) | ✓ PASS |
| `git push origin task/T21-x` (son CI failure; aynı commit ya da kırık commit'in soyundan gelmeyen geçmiş) | ✗ BLOCKED (Layer 2) |
| `git push origin task/T21-x` (son CI failure; kırık commit'in üstüne yeni commit — düzeltme) | ⚠ WARN + PASS (CI yeniden koşar) |
| `git push origin task/T21-x` (dalda bir `T17:` commit'i var) | ✗ BLOCKED (Layer 3) |
| `git commit -m "T17: fix"` — `task/T21-x` üzerinde | ✗ BLOCKED (commit-msg) |
| `git commit -m "T21: add entity"` — `task/T21-x` üzerinde | ✓ PASS |
| `git commit -m "chore: typo"` — `task/T21-x` üzerinde | ✓ PASS (TXX iddiası yok) |
| `gh` yok veya auth yok | ⚠ WARN + PASS (yalnız Layer 2 atlanır; Layer 1 ve 3 aktif) |

---

## Bypass

İki ayrı değişken, iki ayrı katman:

```bash
# Layer 1 + 2 (direct push / kırık CI):
PB_ALLOW_DIRECT_PUSH=1 PB_BYPASS_REASON="aciklama" git push origin main

# Layer 3 + commit-msg (bundled-PR / yabancı TXX):
PB_ALLOW_BUNDLED=1 PB_BYPASS_REASON="aciklama" git commit -m "T17: quick fix"
PB_ALLOW_BUNDLED=1 PB_BYPASS_REASON="aciklama" git push origin task/T21-x

# pre-commit (sır guard'ı):
PB_ALLOW_SECRET=1 PB_BYPASS_REASON="aciklama" git commit -m "..."
```

> **Sır bypass'ı özel bir durumdur.** Diğer bypass'lar disiplin borcudur; bu, gerçek bir sır commit'lendiyse **geri alınamaz** bir olaydır. Yanlış pozitifse desenini daralt; gerçek sırsa **değeri döndür** — geçmişi temizlemek yeterli değildir.

**Kullanmadan iki kez düşün.** Her bypass `Docs/BYPASS_LOG.md`'ye otomatik satır ekler (tarih, kullanıcı, dal, commit, sebep, `[kind]` etiketi). Bypass commit'inden sonraki **ilk normal commit'te** log dosyasındaki değişikliği commit'le.

**Kind etiketleri:** `[direct-push]` (Layer 1) · `[ci-failure]` (Layer 2) · `[bundled-pr]` (Layer 3 veya commit-msg)

> **Kırmızı dalda düzeltme push'u bypass gerektirmez.** Layer 2, son başarısız koşunun commit'i push edilen commit'in atası ise (kırık commit'in üstüne yeni commit) push'u uyarıyla geçirir; CI yeniden koşar. Aynı commit'i yeniden push etmek ve kırık commit'in soyundan gelmeyen geçmiş engellenir. Neden: bekçinin kendi hata metni "kök nedeni çöz, yeniden push et" derken düzeltmeyi de engellemesi, düzeltmeleri bypass'a itiyordu.

---

## Atlatma yolları ve kapanışları

Bekçi yalnız yukarıdaki kayıtlı bypass'larla geçilir. Kayıtsız atlatma yolları ve onları kapatan katman:

| Yol | Kapatan |
|---|---|
| Ayarı ortam değişkeniyle gevşetmek (`PB_PROTECTED_BRANCHES=…`, `PB_TASK_BRANCH_PREFIX=…`, `PB_STACK_CARVEOUTS=…`) | Hook'un kendisi: bu ayarlar yalnız `hooks.config`'ten okunur |
| Hook yolunu değiştirmek (`git -c core.hooksPath=… commit`, `git config --unset core.hooksPath`) | Hook bunu göremez (git onu hiç çağırmaz). Ajan oturumlarında kullanıcı düzeyi kitin kabuk bekçisi bu komutları engeller; sunucu tarafında CI `0. Guard` ve dal koruması |
| Doğrulamayı atlamak (`git commit --no-verify`, `git push --no-verify`) | Aynı: kabuk bekçisi engeller; sunucu tarafı tamamlar |

Ajan talimatı bu yolların hiçbirini kullanmaz; bekçi takılırsa ajan kök nedeni çözer ya da durup bildirir. Eski yerel ana dal yüzünden takılan push'ta çözüm ana dalı ileri almaktır (`git fetch origin` ve yalnız ileri saran güncelleme), bekçiyi atlatmak değil.

---

## Server-side tamamlayıcı

Hook lokal korumadır — kurulu değilse veya bypass edilirse iz bırakmaz. `.github/workflows/ci.yml` içindeki **`0. Guard`** job'u bu boşluğu kapatır:

- Ana dala gelen commit mesajında PR referansı `(#NN)` yoksa job FAIL eder
- Push zaten gerçekleşmiştir (engelleyemez) ama Actions sekmesinde **kırmızı uyarı** görünür
- Acil durum bypass'ı: commit mesajına `[skip-guard]`

---

## Devre dışı bırakma

```bash
git config --unset core.hooksPath
```

Yalnız lokal git config'i değiştirir; hook dosyaları repo'da kalır.

---

## Dal koruma rejimi

`SETUP.md`'de iki rejimden biri seçilir:

- **Discipline-only** — platform tarafında sistem-enforced koruma yok (ücretsiz plan + private repo kombinasyonunda dal koruma genelde ücretli bir özelliktir). Bu hook'lar + manuel disiplin + CI guard job tek koruma katmanıdır.
- **Sistem-enforced** — platform dal koruması aktif. Hook'lar **yine de kalır**: bundled-PR ve kırık-CI kontrolleri platform korumasında yoktur.

Yükseltme yolu ve hedef konfigürasyon: `Docs/CI_CD_SETUP.md`.
