# Widget Vocabulary'ye göre durum (replica-diff) — 5 Ara 2026

Parite (features.csv, skip hariç): **must 8/8**, **should 7/9 tam + 2 kısmi**, **could 3/3**.
Kısmi: koyu/açık için ayrı tema yok (renkli degrade iki modda da okunur); dil seçimi yok (yalnız Almanca).

Orijinalden farklı / fazlası: ücretsiz, hesapsız, ödeme duvarı yok; kart doğrudan Hazine tekrar sistemine yazıyor; "Biliyorum" dediğin kelime widget'ta atlanıyor; gece kelime sabit; widget'tan açılanların geçmişi; artikel renkleri.
Orijinalde olup burada olmayan: sınav paketleri, C2, native ses kayıtları, 1000+ seviyelik ayrı yol (Dilbaz'ın Öğren yolu bunun yerini tutuyor).

Testler: `node src/tests/twv.js` (çekirdek + Scriptable taklidi, 18 kontrol), `python3 src/tests/twv_ui.py` (Playwright, 15 kontrol) — hepsi geçti.
5 Ara güncellemesi: Almanca Kursu sözlüğü eklendi → 8.772 kelime (önce 4.550), örnek cümle %86, çoğul/fiil biçimleri; yeni **Kalıp** destesi (1.276: deyimler, isim-fiil kalıpları, fiil+edat, günlük konuşma cümleleri).
Bilinen sınırlar: widget'ın gerçek iPhone'da Scriptable ile denenmesi kullanıcıda.
Karar: yayınlanabilir.
