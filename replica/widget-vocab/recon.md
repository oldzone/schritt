# Widget Vocabulary recon map (Dilbaz Almanca için) — 5 Ara 2026

Orijinal: **Widget Vocabulary: Learn Words** — Orbit Studios Teknoloji Ltd. Şti., iOS (App Store id6775767149), Android paketi `io.orbitstudios.widgetvocabulary`.
Kaynak: yalnızca herkese açık mağaza sayfaları. Hesap, kod, özel API, ekran görüntüsü indirme yok.

## Kapsam (Adım 1)
1. **Uygulama / platform:** Orijinal native iOS. Klon: Dilbaz web uygulamasına modül (GitHub Pages) + kilit/ana ekran için **Scriptable** script'i (ücretsiz iOS uygulaması). Native WidgetKit kullanılmıyor (kullanıcı kararı).
2. **Dilim:** çekirdek döngü = "telefona bak → kilit ekranında kelime gör → dokun → kartı aç → dinle → öğrendim/tekrar". Sınav paketleri (IELTS/TOEFL/GRE/SAT) İngilizceye özgü → kapsam dışı.
3. **Kimin için:** Mahsun'un kendisi ve eşi; Dilbaz herkese açık ve ücretsiz.

## Kaynaklar (Adım 2)
| kaynak | URL | verdiği |
|---|---|---|
| App Store sayfası (MWM özeti) | https://mwm.ai/apps/widget-vocabulary-learn-words/6775767149 | özellik listesi, 8 ekran görüntüsü açıklaması, abonelik, puan, yorumlar, sürüm 3.2.2 |
| APKCombo Android sayfası | https://apkcombo.com/widget-vocabulary-learn-words/io.orbitstudios.widgetvocabulary/ | açıklama metni, "sadece bak, öğren" konumlandırması, diller |
| Gizlilik / şartlar | https://orbitstudios.io/widget-vocabulary/privacy-policy | (okunmadı; klonda hesap yok) |
| Benzer uygulamalar (desen kontrolü) | Lingo Widget, Bloo, LingLock, Glancealot (App Store) | yenileme aralığı seçimi, widget'tan dinleme, tekrarsız sıra, uyku saatinde durma |

## Ekranlar (Adım 3)
| ID | ekran | nasıl ulaşılır | amaç | bileşenler | durumlar |
|---|---|---|---|---|---|
| S01 | Kilit ekranı widget'ı | iOS kilit ekranı | bakınca kelime | kelime, kısa anlam | dar (inline) / dikdörtgen / dairesel; içerik yok (ilk kurulum) |
| S02 | Ana ekran widget'ı | ana ekran | kelime + anlam + örnek | küçük / orta / büyük, tema | açık / koyu; yenilenmedi |
| S03 | Dil seçimi | onboarding / ayarlar | hedef dil | dil listesi (EN, IT, FR, DE…) | seçili |
| S04 | Seviye seçimi | onboarding | A1–C2 | seviye kartları | — |
| S05 | Kelime kartı (flashcard) | widget'a dokun / liste | derin öğrenme | kelime, okunuş, ses, anlam, örnek, gerçek kullanım, ilişkili kelimeler | ses çalıyor; öğrenildi |
| S06 | Seviye yolu | ana sekme | oyunlaştırılmış ilerleme (1000+ seviye) | düğümler 1–5, quiz | kilitli / açık / bitmiş |
| S07 | Quiz | S06 düğümü | pekiştirme | çoktan seçmeli, ilerleme | doğru / yanlış / sonuç |
| S08 | Kelime listesi | sekme | anlam+örnek listesi | satırlar, arama | boş |
| S09 | Nadir kelime / sınav paketleri | sekme | tematik desteler | deste kartları | premium kilidi |
| S10 | Widget özelleştirme | ayarlar | tema, yazı, yenileme | önizleme, renk seçici | — |
| S11 | Paywall | açılışta / kilitli içerik | haftalık / yıllık abonelik | plan kartları | yorumlarda: "içeriği görmeden ödeme istendi" |

## Akışlar (Adım 4)
- **F01 Bak-öğren (çekirdek):** S01 → (dokun) S05 → ses → "öğrendim". Mutlu yol: 1 dokunuş + 1 dinleme. Widget'ta okumak için 0 dokunuş.
  edge: widget yenilenmedi, internet yok, aynı kelime tekrar geliyor, gece kelime değişiyor
- **F02 Kurulum:** S03 → S04 → S11 (paywall) → widget ekleme talimatı. edge: kullanıcı widget eklemeyi bilmiyor
- **F03 Pekiştirme:** S06 → S07 → sonuç. edge: yeterli kelime görülmedi
- **F04 Liste/tekrar:** S08 → S05.
- **F05 Özelleştirme:** S10 → widget yeniden çizilir.

Sayı: çekirdek döngü 1 dokunuş. Hedef: Dilbaz'da da 1 dokunuş (widget → kart).

## Bileşenler (Adım 5)
widget kartı (3 kilit ekranı + 3 ana ekran boyutu, açık/koyu), kelime kartı, ses butonu, seviye düğümü, quiz seçenek butonu, liste satırı, deste kartı, renk/tema seçici, paywall plan kartı, alt sekme çubuğu.
Dilbaz'da zaten olanlar: kelime kartı (Hazine), ses (say()), quiz/oyunlar, liste (Sözlük), alt sekmeler, tema.

## Çıkarılan veri modeli (Adım 6)
```
Word     text, meaning, pronunciation, example, example_tr, related[], level(A1–C2), lang, deck
         kanıt: ekran görüntüsü 3 ("picturesque" kartı), açıklama "meanings, examples, pronunciation, related words" — güven: yüksek
Deck     id, title, words[], premium  — kanıt: nadir kelime + sınav paketleri ekranları — güven: orta
Progress learned[word], level_node, quiz scores  — kanıt: seviye yolu ekranı — güven: orta (tahmin)
WidgetConfig theme, font, refresh_interval, family — kanıt: "customizable widgets" — güven: orta; yenileme aralığı benzer uygulamalardan (tahmin)
Subscription weekly/yearly — kanıt: mağaza metni — güven: yüksek
```

## Dilbaz'daki karşılık (Almanca)
- Hazine: 157 kategori, **3.897 kelime** (A1 361, A2 348, B1 928, B2 1246, C1 1014), biçim `kelime|tr|okunuş`.
- Ders kelimeleri: **864**, biçim `[kelime, tr, okunuş, örnek, örnekTr]`.
- Ses: `say()` (Web Speech / native köprü). İlerleme: `localStorage` `schritt-v1` (SRS durumları `S`).

## Kopyalanamayan / atlanan (Adım 8)
| şey | neden |
|---|---|
| Orbit'in kelime listeleri, tanımları, örnekleri | telifli içerik → Dilbaz'ın kendi verisi kullanılır |
| Marka, ikon, ekran tasarımı | marka → Dilbaz kimliği |
| Native ses kayıtları | lisanslı → cihaz TTS |
| Sınav paketleri (IELTS/TOEFL/GRE/SAT) | İngilizceye özgü; Almanca karşılığı (Goethe/telc) ileride |
| C2 seviyesi | Dilbaz C1'de bitiyor |
| Abonelik / paywall | Dilbaz ücretsiz (bilerek yok) |
| Native WidgetKit | kullanıcı Scriptable'ı seçti |

## Boyut (Adım 9)
Ekran 11 (klonda 6: S01, S02, S05, S06/S07 → mevcut Oyunlar, S08 → mevcut Sözlük, S10), akış 5, varlık 4.
Zor kısımlar: (1) Scriptable widget'ı ile web uygulamasının aynı kelimeyi göstermesi (ortak backend yok), (2) widget'tan gelen kelimenin Dilbaz ilerlemesine işlenmesi, (3) iOS widget yenileme bütçesi (iOS zamanlamayı garanti etmez).
Boyut: **S** (veri hazır; modül + script).
