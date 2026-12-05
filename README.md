# Schritt für Schritt

Almanca, İngilizce, Fransızca ve İtalyanca öğrenme uygulaması (A1–C1).

Adres: https://oldzone.github.io/schritt/

## Kilit ekranı widget'ı (Almanca)
Dilbaz → Hazine → 🔒 Kilit ekranı. Widget ücretsiz Scriptable uygulamasıyla çalışır (`wv/widget.js`).
Kelimeler Dilbaz Hazine + Almanca Kursu sözlüğünden (kurs/src/lex) gelir; Kalıp destesi wv/de_KL.json.
Güncelleme: `node src/wv_build.js de && python3 src/wv_assemble.py` · Test: `node src/tests/twv.js`, `python3 src/tests/twv_ui.py`
