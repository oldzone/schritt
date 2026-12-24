# 3D Gezi

Roma, Floransa ve Venedik'in 3D sokakları, iPhone uygulaması. İnternetsiz çalışır; telefondaki konumunla seni sokakta gösterir ve yol tarif eder.

## Telefona kurmak

1. `3D Gezi.xcodeproj` dosyasını Xcode ile aç.
2. iPhone'u kabloyla bağla, üstteki cihaz listesinden seç.
3. Solda mavi proje simgesi > Gezi3D > Signing & Capabilities: Team olarak kendi Apple hesabın seçili olsun.
4. ▶ düğmesine bas. İlk kurulumda telefonda Ayarlar > Genel > VPN ve Aygıt Yönetimi bölümünden geliştiriciye güven.
5. Uygulama konum sorunca "Uygulamayı Kullanırken" ve "Kesin Konum: Açık" seç.

Ücretsiz Apple hesabıyla kurulan uygulama 7 gün çalışır. Süre dolunca yeniden kur (▶ yeterli, kayıtların silinmez).

## Kullanmak

- **Sol başparmak:** parmağını koyduğun yerde kumanda kolu belirir. Az itince yürür, tam itince koşar. Turuncu simgeye kadar itip bırakırsan koşu kilitlenir; çubuğa dokununca durur.
- **Sağ başparmak:** ekranın sağında sürükleyerek etrafa bak. Sağ alttaki düğmeler: zıpla, eğil, koş, göz (yürürken yönünü bozmadan bak). Vespa ve bisiklette fren ve korna çıkar.
- **Ara sokaklar:** her sokağa girebilirsin. Gezdiklerin haritada altın rengine boyanır. Saat düğmesi > "Ara sokaklardan götür" yol tarifini dar sokaklardan geçirir.
- **Vatikan:** açılış ekranından doğrudan meydana inersin.
- **Bina içleri:** San Pietro, Pantheon, Kolezyum, Floransa Katedrali ve San Marco açık. Kapısından yürü ya da haritadaki kartında "İçine gir"e dokun.
- **Isınma:** telefon ılıklaşınca oyun kendiliğinden saniyede 30 kareye iner. Saate dokunup "Kare hızı"ndan bunu sürekli yapabilirsin.
- **Karakter ve bakış hızı:** saat düğmesine dokun, aşağıda.
- **Mavi hedef düğmesi:** İtalya'daysan seni gerçek yerinde gösterir. Değilsen "Sanki oradaymışım gibi yürü" ve prova çıkar.
- **Kamera düğmesi:** arkadan takip, kuş bakışı, göz hizası.
- **Görüntü:** Yüksek ile açılır. Telefon yetişemezse ayrıntıyı kendisi biraz azaltır.
- **Yemek, Pasaport, Otelim:** önceki gibi.

## Masada denemek

Xcode'da uygulama çalışırken alttaki konum oku > Add GPX File to Project ile `Deneme konumlari` klasöründeki dosyalardan birini seç. Telefon ya da simülatör kendini Roma'da yürüyor sanır.

## Dosyalar

| Yer | Ne |
|---|---|
| `Gezi3D/GeziApp.swift` | Uygulamanın girişi |
| `Gezi3D/GameView.swift` | Oyunu gösteren pencere, dosyaları içeriden sunar |
| `Gezi3D/GameBridge.swift` | Oyun ile telefon arasındaki köprü, titreşim, ses, paylaşma |
| `Gezi3D/Feeds.swift` | GPS, pusula, adım |
| `Web/` | Oyunun kendisi (three.js). Yemek listesi `Web/js/food-data.js`, gezilecek yerler `Web/js/places.js` |

## Bilmen gerekenler

- Dar sokakta GPS 10-30 metre kayabilir. Uygulama seni en olası sokağa oturtur ama yanılabilir; emin olamazsan kartlardaki "Haritalar" düğmesi yeri Apple Haritalar'da açar.
- Roma'daki yemek yerlerinin konumu yaklaşıktır. İnternet varken uygulama kapıların yerini ve çalışma saatlerini OpenStreetMap'ten alıp düzeltir. "Çevremdeki öbür yerleri getir" düğmesi bulunduğun noktayı OpenStreetMap sorgu sunucusuna gönderir; onun dışında konumun telefondan çıkmaz.
- Floransa'nın sokakları gerçek, binaları üretilmiştir. Anıtlar yerli yerinde.

## Kaynaklar

Roma ve Venedik: © OpenStreetMap katkıcıları (ODbL). Floransa sokakları ve Arno: Comune di Firenze (CC BY 4.0). Venedik kapı numaraları: Comune di Venezia. three.js: MIT. Yazı tipleri: SIL OFL 1.1. Hava: open-meteo.com.

## Kullanılan açık kaynaklar

İnsan modelleri Microsoft Rocketbox (MIT), hareketler Rocketbox ve Quaternius (CC0), taş, sıva ve ahşap dokuları Poly Haven ve ambientCG (CC0), yapraklar ez-tree (MIT), uzak eşyaların hafif biçimleri meshoptimizer (MIT), harita OpenStreetMap katkıcıları (ODbL), Vatikan sınırı OpenStreetMap. Çizim motoru three.js (MIT). Lisans metinleri `Lisanslar` klasöründe.
