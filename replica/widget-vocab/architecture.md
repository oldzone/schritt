# Widget Vocabulary (Almanca) — mimari

Girdi: `replica/widget-vocab/recon.md`, `features.csv`. Hedef: Dilbaz'a "Widget" modülü + Scriptable kilit/ana ekran widget'ı.

## 1. Yığın
| katman | seçim | neden |
|---|---|---|
| uygulama | mevcut Dilbaz tek dosya `index.html` (motor `src/engine.html` + `PACK.de`) | kullanıcı zaten her gün kullanıyor; yeni uygulama değil, modül |
| widget | **Scriptable** (ücretsiz iOS uygulaması), tek JS dosyası `wv/widget.js` | web sayfası iOS kilit ekranına widget koyamaz; Xcode istemiyor |
| veri | statik JSON: `wv/de_A1.json` … `de_C1.json` (build sırasında `PACK.de`'den üretilir) | backend yok, ücret yok; seviye başına dosya → widget hafıza sınırının altında kalır |
| durum (uygulama) | mevcut `localStorage` `schritt-v1` → yeni alan `S.wv` | ilerleme, yedek ve senkron zaten bu nesneyi taşıyor |
| durum (widget) | Scriptable `FileManager.local()` → `dilbaz-wv.json` | çevrimdışı önbellek + bilinen kelimeler |
| barındırma | GitHub Pages `oldzone.github.io/schritt` | mevcut yayın yolu |
| ödeme, e-posta, auth | yok | Dilbaz ücretsiz ve hesapsız |

Veritabanı yok, bu yüzden SQL yerine `schema.json` (JSON Schema) yazıldı. Yetki kontrolü gerekmiyor: veri herkese açık, kullanıcı durumu yalnızca cihazda.

## 2. Veri şeması (özet; tamamı `schema.json`)
**Kelime dosyası** `wv/de_<LV>.json`
```json
{ "v":1, "lang":"de", "lv":"B1", "n":928,
  "w":[ ["die Umwelt","çevre","di: umvelt","Wir müssen die Umwelt schützen.","Çevreyi korumalıyız.","Çevre ve bilim",[12,40,77]] ] }
```
Sütunlar: kelime, tr, okunuş, örnek, örnekTr, kategori, ilişkili kelime indeksleri. İndeks = kalıcı kimlik (build kelime sırasını değiştirmez; yeni kelime sona eklenir).
- Örnek cümle: ders kelimesinde kendi örneği; Hazine kelimesinde `X[...]` ve kitap cümlelerinden kelimeyi içeren en kısa cümle (build'de). Bulunamazsa boş.
- `ilişkili`: aynı kategoriden 3 kelime.

**Uygulama durumu** `S.wv`
```json
{ "lv":"B1", "h":3, "night":true, "seen":{"B1:12":1733400000}, "from":["B1:12","B1:40"], "synced":1733400000 }
```
Öğrenme durumu ayrı tutulmaz: kart "Öğrendim/Tekrar" mevcut Hazine SRS'ine yazar (çift kayıt yok).

**Widget durumu** `dilbaz-wv.json`: `{lv, h, known:[idx], cacheTs}` + önbellekteki seviye dosyası.

## 3. Ortak kural: hangi kelime şu an gösterilir
Backend olmadan uygulama ile widget'ın aynı kelimeyi göstermesi için **deterministik döngü**; aynı JS fonksiyonu iki tarafa da kopyalanır:
```
slot  = floor((yerelZaman_ms) / (h * 3600000))      // gece modu: 23:00–07:00 arası slot sabitlenir
sıra  = karıştır(0..n-1, tohum = hash("de"+lv))      // mulberry32, kalıcı
aday  = sıra[(slot + k) mod n], k=0.. ilk "bilinmeyen"
```
Widget kelimeyi her çizimde yeniden hesaplar → iOS yenilemeyi geciktirse bile yanlış kelime değil, en fazla eski kelime görünür.

## 4. "API" (statik yollar ve URL'ler)
| yöntem / yol | ne yapar | kim | girdi | çıktı | akış |
|---|---|---|---|---|---|
| GET `/wv/de_<LV>.json` | seviye kelimeleri | herkes | — | kelime dosyası | F01, F02 |
| GET `/wv/widget.js` | Scriptable kaynağı (kopyala) | herkes | — | JS metni | F02 |
| GET `/?lang=de&wv=<LV>:<idx>&src=w` | uygulamayı o kelimenin kartıyla açar, `S.wv.from`'a ekler | widget dokunuşu | lv, idx | S05 kartı | F01 |
| GET `/?lang=de&tab=wv` | Widget sekmesi | uygulama içi | — | S10 | F02, F05 |
| OUT `scriptable:///run/Dilbaz?lv=..&h=..&known=<b64>&x-success=<dilbaz url>` | ayarları ve bilinen kelimeleri widget'a aktarır, sonra Dilbaz'a döner | "Widget'ı eşitle" butonu | bitset (base64, ≈170 karakter/1000 kelime) | widget durumu | F05 |
| iş: Scriptable `refreshAfterDate` | sonraki slot başında yenileme ipucu | iOS | h | — | F01 |
| iş: haftalık önbellek | JSON'u 7 günde bir tazeler, hata olursa eskisini kullanır | widget | — | — | — |

Yalnızca kendi sayfalarımız ve Scriptable'ın belgelenmiş URL şeması; orijinal uygulamanın hiçbir uç noktası yok.

## 5. Isıran kısımlar
- **Saat dilimi / yaz saati:** slot yerel saatle hesaplanır; Türkiye'de DST yok, ama seyahatte (Belçika, İtalya) slot kayabilir → yalnızca o gün bir kelime erken/geç değişir, kabul.
- **iOS yenileme bütçesi:** zamanlama garanti değil; çizimde yeniden hesaplama bunu tolere eder.
- **Kilit ekranı alanı:** dikdörtgen ≈ 3 kısa satır; uzun Almanca bileşik kelimeler (`die Arbeitslosenversicherung`) → `minimumScaleFactor 0.6`, satır 1 kelime, satır 2 anlam, satır 3 artikel/okunuş.
- **Artikel:** kilit ekranı tek renk; artikel metinle gösterilir (der/die/das), renk yalnızca ana ekranda.
- **Hafıza:** Scriptable widget ≈30 MB; seviye başına dosya (en büyük B2 ≈ 200 KB) sorun değil.
- **Çevrimdışı:** önbellek yoksa "Bir kez internetle aç" mesajı (boş durum).
- **Umlaut / URL kodlama:** kelime değil indeks taşınır (`B1:12`).
- **Kalıcı kimlik:** build kelimeleri silmez/yeniden sıralamaz; aksi hâlde widget'taki bilinen listesi bozulur → build testi.
- **Senkron gecikmesi:** "Öğrendim" uygulamada anında, widget'ta "eşitle"ye kadar görünmez → eşitleme ayarlar değiştiğinde ve 20 yeni "öğrendim"de bir önerilir.
- **Gizlilik:** veri cihazdan çıkmaz; JSON yalnızca okunur.
- Yok: ödeme, webhook, yarış durumu, çok kiracılık.

## 6. Yapım sırası
1. **Dikey dilim:** build → `wv/de_A1.json`; minimal `widget.js` (dikdörtgen kilit ekranı); dokununca `?wv=` ile Dilbaz'da kart açılır. Ekranlar S01, S05. Yollar: JSON, `?wv`.
2. **Must:** tüm seviyeler + seviye seçimi, ana ekran küçük/orta/büyük (S02), kart: örnek + ses + Öğrendim/Tekrar (SRS'e), kurulum rehberi + script kopyala (S10).
3. **Should:** inline kilit ekranı, tema, yenileme aralığı, ilişkili kelimeler, "Widget'tan" geçmişi, eşitleme (scriptable:// + x-success), çevrimdışı önbellek.
4. **Could:** dairesel widget, gece modu; ardından EN/FR/IT (aynı build, dil parametresi).
5. replica-entrepreneur'ün bulduğu düzeltmeler (yorumlar: önce ödeme duvarı, reklamla uyuşmayan içerik → Dilbaz'da zaten yok).
