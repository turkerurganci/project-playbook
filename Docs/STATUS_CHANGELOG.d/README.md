# STATUS_CHANGELOG parçaları

Task, düzeltme ve doğrulama commit'leri changelog girişlerini `<TXX>.md` dosyasına yazar (task başına tek dosya, yeni giriş en üstte); `STATUS_CHANGELOG.md`'ye ve `IMPLEMENTATION_STATUS.md`'nin "Son güncelleme" satırına dokunmaz. Parçaya hafıza ("Güncel Durum") bölümü yazılmaz.

Faz kapısı kayıt PR'ı ve chore/kayıt PR'ları parçaları tarih sırasıyla `STATUS_CHANGELOG.md`'ye aktarır ve parça dosyalarını siler (bu README kalır).

**Neden:** herkes `STATUS_CHANGELOG.md`'nin başına eklerse paralel açık PR'lar her merge'ten sonra çakışır.
