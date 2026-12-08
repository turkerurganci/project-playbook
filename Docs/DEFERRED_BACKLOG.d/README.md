# DEFERRED_BACKLOG parçaları

Task, düzeltme ve doğrulama commit'leri yeni backlog kalemlerini `<TXX>.md` dosyasına yazar (task başına tek dosya; başlık `# <TXX> backlog kalemleri`, ardından `Docs/DEFERRED_BACKLOG.md` tablosunun sütunları: `| Önc. | ID | Açıklama | Tip | Hedef | Kanıt / kaynak |`); `DEFERRED_BACKLOG.md` tablosuna satır eklemez ve "Aktif kalem" sayacını değiştirmez.

Var olan satırı kapatmak (✅) yerinde yapılır; henüz aktarılmamış bir parçadaki kalem o parçada kapatılır.

Faz kapısı kayıt PR'ı ve chore/kayıt PR'ı parçaları ID sırasıyla tablonun sonuna aktarır, parça dosyalarını siler (bu README kalır) ve sayacı yeniden sayar.

Kalem araması iki yere bakar: `grep -rn 'D-123' Docs/DEFERRED_BACKLOG.md Docs/DEFERRED_BACKLOG.d/`.

**Neden:** paralel task PR'ları tablonun sonuna aynı anda satır eklerse her merge ötekileri çakıştırır. Paralel işçilere baştan ayrı ID aralığı verilirse parçalarda da numara çakışmaz.
