# CI betikleri

`.github/ci-commands.env`'deki komutların çağırdığı, yığından bağımsız yardımcı betikler. Projeye özgü CI betikleri (paketleme, göç denemesi, yayınlama) de bu klasöre yazılır; buradaki kalıba uyar.

| Dosya | Ne yapar |
|---|---|
| `check-image-pins.sh` | Dockerfile ve compose dosyalarındaki her imajın sürüm etiketi **ve** özetle (`ad:etiket@sha256:<özet>`) sabitlendiğini, `latest` geçmediğini denetler. Bulguda çıkış kodu 1. |
| `test-check-image-pins.sh` | Yukarıdakinin sınaması: `bash scripts/ci/test-check-image-pins.sh` |
| `docker-mount-path.sh` | Kaynak olarak yüklenen yardımcı: `docker_mount_path <yol>` Docker'ın bağlayabileceği ana makine yolunu verir (Windows'ta Git Bash yolunu Windows yoluna çevirir). |

Tipik kullanım (`.github/ci-commands.env`, örnek):

```
PACKAGE_BUILD_CMD=bash scripts/ci/check-image-pins.sh && <imaj derleme komutu>
```

---

## Betik kalıbı

CI'da ve yerelde koşan her betik şu kurallara uyar:

1. **Bağımlılıklar sabittir, kayan değildir.** Taban imaj sürüm etiketi ve özetle sabitlenir; CI işleri sabit sürümlü runner imajında koşar (`ubuntu-24.04`, `ubuntu-latest` değil); dış indirme tek ve kayan bir kaynağa bağlanmaz — sabit sürüm ve özet ya da yedek kaynak. Tekrar deneme uzun bir kesintiyi kurtarmaz. Neden: kayan etiket yeni bir işletim sistemi ya da araç sürümüne geçince derleme kendiliğinden kırılır; tek indirme kaynağı düşünce bütün PR'lar kırmızı olur.
2. **Windows'ta Git Bash ile koşan betik bağlama yollarını çevirir.** Konteyner içi yolları korumak için `MSYS_NO_PATHCONV=1` verilir; bu durumda `-v <ana makine>:<konteyner>` bağlamasının ana makine tarafı `docker_mount_path` ile çevrilir. Çevrilmezse Docker daemon `/tmp/...` yolunu bağlayamaz.
3. **Belge ya da metin dosyası yazan betik LF yazar.** Windows'ta varsayılan metin yazımı CRLF üretir ve dosyayı sessizce bozar (`.gitattributes` depoda düzeltse de çalışma kopyasındaki dosya ve karşılaştırmalar bozuk kalır). Python'da `open(..., "w", newline="\n")`, Node'da `\n` ile birleştirme; kabukta `printf '%s\n'`.
4. **Büyüyen bir dosyayı alt süreç çıktısı olarak okuyan araç, çıktı tamponu sınırını açıkça büyük verir ya da dosyayı doğrudan okur.** Varsayılan sınır (Node `execSync`/`spawnSync` için 1 MB) aşılınca araç sessizce değil hatayla çöker ve ona bağlı denetim durur; plan ve durum belgeleri zamanla bu sınırı aşar.
5. **Başarısız ya da boş sonuçta sıfırdan farklı kodla çıkar.** Bekleme ve denetim betikleri "sonuç yok"u başarı saymaz; çağıran zincir kırmızıda ilerlemez.

### Dockerfile kalıbı (örnek)

Yığına göre doldurulur; aşağıdaki yalnız biçimdir. Özetler `docker buildx imagetools inspect <ad:etiket>` ile okunur ve sürüm yükseltmesi bilinçli bir PR'dır.

```dockerfile
# Build stage — version tag AND digest, never a floating tag.
FROM <registry>/<sdk-image>:<x.y.z>@sha256:<digest> AS build
WORKDIR /src
COPY . .
RUN <build command>

# Tool taken from its official image instead of a download at build time.
FROM <registry>/<tool-image>:<x.y.z>@sha256:<digest> AS tool

# Runtime stage — non-root user, no secret in any layer.
FROM <registry>/<runtime-image>:<x.y.z>@sha256:<digest>
COPY --from=build /src/out /app
COPY --from=tool /usr/bin/<tool> /usr/local/bin/<tool>
USER 10001
ENTRYPOINT ["/app/<entrypoint>"]
```

Sırlar imaja girmez; çalışma anında bağlanan dosya olarak gelir (`/run/secrets/...`).
