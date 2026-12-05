# Widget Vocabulary (Almanca) — tasarım (replica-design)

Yeni bir tasarım sistemi yok: modül Dilbaz'ın mevcut tokenlarını kullanır (`--card`, `--label`, `--label2`, `--green`, `--blue`, `--orange`, `--red`, `--shadow`, `--sfd` yuvarlak başlık fontu, `.btn`, `.seg`, `.group/.cell`, `.jtile`, `sheet()`). Orijinalin renkleri, ikonu ve düzeni kopyalanmaz.

## Artikel renkleri (widget ve kart)
| artikel | renk | not |
|---|---|---|
| der | #0a84ff (mavi) | iOS sistem mavisi |
| die | #ff375f (pembe-kırmızı) | |
| das | #30d158 (yeşil) | |
| artikelsiz | #7c5cff (mor) | Dilbaz "Bildiklerim" rengi |
Beyaz metin bu dört rengin üzerinde büyük/kalın yazıda okunur (≥ 3:1, WCAG büyük metin). Küçük metin için arka plan koyulaştırılmış degrade (renk → %55 siyah karışım) kullanılır, böylece 11–13 pt metin ≥ 4.5:1 olur.

## Widget aileleri (Scriptable)
| aile | içerik | kural |
|---|---|---|
| kilit · dikdörtgen | 1) kelime (kalın 16) 2) Türkçe (13) 3) okunuş · seviye (11, %70) | tek renk (iOS boyar); uzun kelime `minimumScaleFactor 0.6` |
| kilit · satır | `kelime — anlam` | 1 satır, saat üstünde |
| kilit · daire | artikel büyük (der/die/das) + seviye | artikelsizde 🔤 |
| ana · küçük | artikel renkli degrade, kelime, anlam | 2 satır kelime |
| ana · orta | + okunuş, örnek cümle | örnek en fazla 2 satır |
| ana · büyük | + örnek çevirisi, "Sıradaki" 2 kelime | |
Koyu/açık: ana ekran widget'ları zaten renkli degrade; alt metin her iki modda beyaz.

## Uygulama içi ekranlar
- **S05 Kelime kartı** (`sheet`): seviye·kategori hapı, kelime (`fmt` artikel rengi) + 🔊 / 0.5×, okunuş, anlam, örnek + 🔊, örnek çevirisi, "İlişkili" 3 çip (dokun → o kartın açılması), iki buton: `🔁 Tekrara ekle` (ikincil), `✅ Biliyorum` (yeşil). Durum: yükleniyor / internet yok (toast) / zaten biliniyor (rozet).
- **S10 Kilit ekranı sayfası** (Hazine → "🔒 Kilit ekranı" kutucuğu): telefon önizlemesi (koyu çerçeve, saat 09:41, dikdörtgen widget, dokununca kart), "Sıradaki 3 kelime", seviye seg (A1–C1), sıklık seg (1/2/3/6/12/24 sa), gece sabit seg, eşitleme kartı, 4 adımlı kurulum, "Widget'tan açtıkların" listesi. Boş durum: geçmiş yoksa kısa açıklama.
- Dokunma hedefleri ≥ 44 pt; tüm butonlar mevcut `.btn` basma animasyonunu kullanır.
