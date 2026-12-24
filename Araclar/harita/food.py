# Places to eat, district by district. Venice: exact civic numbers (open data). Florence: snapped to the named street. Rome: address point, approximate.
import json, math, re
V='/home/claude/maximosovsky/venice-by-building/web/data/enrichment-public/addresses.json'
ST=json.load(open('/home/claude/app/data/florence-streets.json'))
civ={}
for r in json.load(open(V))['records']: civ.setdefault((r['sestiere'],r['number']),(r['x'],r['z']))
C=lambda d:math.cos(math.radians(d))
P={'rome':(41.8960,12.4823,111320*C(41.8960),111320),'florence':(43.7731,11.2560,111320*C(43.7731),111100)}
def xz(c,la,lo): a=P[c]; return (lo-a[1])*a[2], -(la-a[0])*a[3]
# kind: t trattoria, z pizza, s sandviç/sokak, g dondurma, k kahve/tatlı, b bacaro/şarap, m pazar  | price 1-3 | df = usually dairy-free thing to order
R=[
('Monti',[
 ('Ai Tre Scalini','b',2,41.8959,12.4912,'Via Panisperna 251','Sarmaşıklı şarap evi. Kadeh şarap, köfte, peynir ve şarküteri tabağı.',''),
 ('La Carbonara','t',2,41.8961,12.4921,'Via Panisperna 214','Semtin eski lokantası; adını taşıdığı makarna için gidilir.','Kızarmış enginar'),
 ('Taverna Romana','t',2,41.8944,12.4904,'Via della Madonna dei Monti 79','Amatriciana ve carbonara; eski usul, makul fiyat.','Et ve sakatat yemekleri'),
 ('La Taverna dei Fori Imperiali','t',2,41.8939,12.4886,'Via della Madonna dei Monti 9','Forum’un arkasında aile lokantası. Günün makarnası. Yer ayırt.',''),
 ('Trattoria Monti','t',3,41.8959,12.5007,'Via di San Vito 13','Marche mutfağı; yumurta sarılı büyük tortello ünlü. Yer ayırt.','Fırında tavşan, kuzu'),
 ('Fatamorgana','g',1,41.8952,12.4934,'Piazza degli Zingari 5','Alışılmadık tatlar, bir kısmı bitkisel.','Meyveli sorbe'),
]),
('Celio (Kolezyum)',[
 ('Trattoria Luzzi','t',1,41.8893,12.4959,'Via di San Giovanni in Laterano 88','Kolezyum’a birkaç dakika. Kalabalık, hızlı, ucuz: makarna ve pizza.','Pizza marinara'),
 ('Li Rioni','z',1,41.8886,12.4961,'Via dei Santi Quattro 24','İncecik, çıtır Roma pizzası. Akşamları açık.','Pizza marinara'),
 ('Taverna dei Quaranta','t',2,41.8878,12.4945,'Via Claudia 24','Kolezyum’a üç dakika, mevsimlik Roma mutfağı.','Izgara et'),
]),
('Pantheon ve Navona',[
 ('Armando al Pantheon','t',3,41.8991,12.4762,'Salita de’ Crescenzi 31','1961’den beri aynı aile. Gricia, amatriciana. Haftalar önce yer ayırt.','Roma usulü enginar'),
 ('Sant’Eustachio Il Caffè','k',1,41.8983,12.4754,'Piazza di Sant’Eustachio 82','1938’den beri odun ateşinde kavrulan kahve. Ayakta iç, daha ucuz.','Espresso'),
 ('Tazza d’Oro','k',1,41.8996,12.4773,'Via degli Orfani 84','Kahveli granita; kremasız istersen “senza panna” de.','Granita, kremasız'),
 ('Giolitti','g',1,41.9010,12.4772,'Via degli Uffici del Vicario 40','1900’den beri dondurmacı.','Meyveli sorbe'),
 ('Pizzeria da Baffetto','z',1,41.8984,12.4703,'Via del Governo Vecchio 114','Sıra olur ama hızlı ilerler. İnce hamur.','Pizza marinara'),
 ('Lo Zozzone','s',1,41.8988,12.4712,'Via del Teatro Pace 32','İçi doldurulmuş sıcak pizza bianca; malzemeyi sen seçersin.','Peynirsiz doldurt'),
 ('Cul de Sac','b',2,41.8977,12.4722,'Piazza di Pasquino 73','Uzun şarap listesi, tabakta küçük yemekler.','Köfte, ezmeler'),
 ('Supplizio','s',1,41.8975,12.4668,'Via dei Banchi Vecchi 143','Roma’nın kızarmış pirinç topu supplì; klasik ve carbonara’lı.',''),
]),
('Campo de’ Fiori ve Getto',[
 ('Antico Forno Roscioli','z',1,41.8944,12.4741,'Via dei Chiavari 34','Dilim pizza: bianca ve rossa. Ayakta, kâğıtta.','Pizza rossa, pizza bianca'),
 ('Roscioli Salumeria','t',3,41.8942,12.4740,'Via dei Giubbonari 21','Şehrin en çok adı geçen carbonara’sı. Yer ayırt.','Cantabria ançüezi, şarküteri'),
 ('Forno Campo de’ Fiori','z',1,41.8957,12.4717,'Campo de’ Fiori 22','Meydanın köşesinde fırın, sıcak dilim pizza.','Pizza bianca, rossa'),
 ('Dar Filettaro','s',1,41.8947,12.4734,'Largo dei Librari 88','Tek iş: kızarmış morina filetosu. Akşamları.','Morina kızartması'),
 ('Nonna Betta','t',2,41.8927,12.4775,'Via del Portico d’Ottavia 16','Getto’nun Yahudi usulü çıtır enginarı.','Carciofo alla giudia'),
 ('Boccione','k',1,41.8932,12.4771,'Via del Portico d’Ottavia 1','Yüzyıllık fırın: kuru meyveli “Yahudi pizzası”, vişneli turta.',''),
]),
('Trevi ve İspanyol Merdivenleri',[
 ('Pastificio Guerra','t',1,41.9063,12.4808,'Via della Croce 8','Taze makarna, tabağı birkaç avro, ayakta. Günde iki çeşit.',''),
 ('Antica Birreria Peroni','t',2,41.8992,12.4820,'Via di San Marcello 19','Gün boyu açık, 1906’dan kalma salon. Bira, sosis, makarna.','Sosis ve ızgara'),
 ('Piccolo Arancio','t',2,41.9012,12.4846,'Vicolo Scanderbeg 112','Trevi’nin kalabalığından iki sokak ötede.','Kızarmış enginar'),
]),
('Termini ve Repubblica',[
 ('Mercato Centrale Roma','m',1,41.8995,12.5030,'Via Giolitti 36','İstasyonun içinde yemek hali: trapizzino, pizza, et, balık. Tren öncesi ideal.','Izgara et, balık'),
 ('Come il Latte','g',1,41.9072,12.4950,'Via Silvio Spaventa 24','Yoğun, bol malzemeli dondurma.','Meyveli sorbe'),
]),
('Trastevere',[
 ('Da Enzo al 29','t',2,41.8881,12.4777,'Via dei Vascellari 29','Rezervasyon yok, açılmadan yarım saat önce sıraya gir. Cacio e pepe, amatriciana.','Carciofo alla giudia'),
 ('Trattoria Da Teo','t',2,41.8881,12.4763,'Piazza dei Ponziani 7','Enzo’nun sakin komşusu. Mevsiminde enginar.','Trippa, kuzu pirzola'),
 ('Tonnarello','t',2,41.8893,12.4690,'Via della Paglia 1','Büyük, gün boyu açık. Tavada gelen tonnarelli.','Köfte'),
 ('Osteria der Belli','t',2,41.8894,12.4704,'Piazza di Sant’Apollonia 11','Sardinya usulü balık.','Izgara balık, midye'),
 ('I Supplì','s',1,41.8875,12.4708,'Via di San Francesco a Ripa 137','Supplì ve dilim pizza, elde yenir.','Pizza marinara'),
 ('Trapizzino Trastevere','s',1,41.8917,12.4705,'Piazza Trilussa 46','Pizza hamurundan cep, içinde Roma yahnisi.','Tavuk cacciatora, köfteli'),
 ('Fatamorgana Trastevere','g',1,41.8866,12.4698,'Via Roma Libera 11','Bitkisel tatları bol dondurmacı.','Meyveli sorbe'),
]),
('Testaccio',[
 ('Flavio al Velavevodetto','t',2,41.8762,12.4752,'Via di Monte Testaccio 97','Amfora tepesine oyulmuş salon. Gricia, rigatoni.','Polpette, coda alla vaccinara'),
 ('Felice a Testaccio','t',2,41.8790,12.4773,'Via Mastro Giorgio 29','1936’dan beri. Masada karıştırılan cacio e pepe. Yer ayırt.','Kuzu fırın'),
 ('Mercato di Testaccio','m',1,41.8767,12.4738,'Via Aldo Manuzio 66','Öğlene kadar pazar: haşlanmış etli sandviç, 22 numarada dilim pizza.','Allesso di scottona sandviçi'),
 ('Pizzeria Da Remo','z',1,41.8799,12.4752,'Piazza di Santa Maria Liberatrice 44','Gürültülü, ucuz, incecik pizza. Akşamları.','Pizza marinara'),
 ('Trapizzino Testaccio','s',1,41.8798,12.4759,'Via Giovanni Branca 88','Trapizzino’nun doğduğu dükkân.','Tavuk cacciatora'),
]),
('Prati',[
 ('L’Arcangelo','t',3,41.9072,12.4696,'Via Giuseppe Gioachino Belli 59','İyi malzemeyle özenli Roma mutfağı.',''),
 ('Gelateria dei Gracchi','g',1,41.9094,12.4645,'Via dei Gracchi 272','Az şekerli, doğal dondurma.','Meyveli sorbe'),
]),
]
F=[
('Duomo ve Signoria',[
 ('I Fratellini','s',1,43.7705,11.2556,'Via dei Cimatori','38r','1875’ten beri duvarda bir pencere: küçük sandviç ve bardakta şarap.','Prosciutto’lu, peynirsiz'),
 ('L’Antico Trippaio','s',1,43.7709,11.2566,'Via Dante Alighieri','Piazza dei Cimatori','Lampredotto arabası: suyuna batırılmış ekmekte dana işkembesi, yeşil sos.','Lampredotto'),
 ('Perché No!','g',1,43.7712,11.2553,'Via dei Tavolini','19r','1939’dan beri dondurmacı.','Meyveli sorbe'),
 ('I’ Girone De’ Ghiotti','s',1,43.7707,11.2563,'Via dei Cimatori','23r','Sıcak schiacciata sandviç; Vinaio sırasına iyi seçenek.','Peynirsiz doldurt'),
 ('Caffè Gilli','k',2,43.7717,11.2543,'Via Roma','1r','1733’ten beri kafe. Barda ayakta iç, masada fiyat katlanır.','Espresso'),
]),
('San Lorenzo',[
 ('Trattoria Mario','t',1,43.7768,11.2546,'Via Rosina','2r','Pazarcılarla ortak masada öğle yemeği. Erken git.','Bistecca, ribollita'),
 ('Trattoria Sergio Gozzi','t',2,43.7752,11.2546,'Piazza di San Lorenzo','8r','1915’ten beri, yalnızca öğlen. Menü her gün değişir.','Pappa al pomodoro, peposo'),
 ('Da Nerbone','s',1,43.7764,11.2533,'Via dell’Ariento','Mercato Centrale, alt kat','1872’den beri halin içinde lampredotto ve haşlama sandviçi. Öğlene kadar.','Lampredotto, bollito'),
 ('Mercato Centrale','m',1,43.7768,11.2535,'Piazza del Mercato Centrale','üst kat','Üst katta gece geç saate kadar tezgâh tezgâh yemek.','Izgara et, balık'),
 ('Palle d’Oro','t',2,43.7758,11.2526,'Via Sant’Antonino','43r','Pazarın yanında gösterişsiz lokanta.','Ribollita'),
]),
('Santa Maria Novella',[
 ('Trattoria Sostanza','t',3,43.7722,11.2471,'Via del Porcellana','25r','1869’dan beri. Bistecca; tereyağlı tavuk ünlü ama tereyağlı. Yer ayırt.','Bistecca alla fiorentina'),
 ('Trattoria 13 Gobbi','t',2,43.7717,11.2475,'Via del Porcellana','9r','Tencerede gelen mozzarella’lı rigatoni.','Bistecca'),
]),
('Santa Croce',[
 ('All’Antico Vinaio','s',1,43.7685,11.2574,'Via dei Neri','65r','Dev schiacciata sandviç. Sıra uzun, hızlı akar.','Peynirsiz, kremasız iste'),
 ('Gelateria dei Neri','g',1,43.7682,11.2589,'Via dei Neri','9r','Yoğun tatlar; sorbe seçeneği bol.','Meyveli sorbe'),
 ('Vivoli','g',1,43.7701,11.2600,'Via Isola delle Stinche','7r','1929’dan beri şehrin en eski dondurmacısı.','Meyveli sorbe'),
]),
('Sant’Ambrogio',[
 ('Trattoria Cibrèo (Cibreino)','t',2,43.7711,11.2664,'Via dei Macci','122r','Makarna yok: polpettine, pappa al pomodoro. Sırayla girilir.','Pappa al pomodoro'),
 ('Semel','s',1,43.7704,11.2672,'Piazza Lorenzo Ghiberti','44r','Pazarın karşısında küçük sandviçler: ançüez, yaban domuzu.','Ançüezli panino'),
 ('Mercato di Sant’Ambrogio','m',1,43.7707,11.2669,'Piazza Lorenzo Ghiberti','','Mahalle pazarı, içinde öğle yemeği tezgâhı. Öğlene kadar.','Günün et yemeği'),
 ('Trattoria Il Giova','t',1,43.7714,11.2688,'Borgo la Croce','73r','Öğrenci mahallesinde neşeli, ucuz.','Peposo'),
]),
('Santo Spirito ve Pitti',[
 ('Gelateria della Passera','g',1,43.7671,11.2505,'Via Toscanella','15r','Küçük meydanda az ama öz çeşit.','Meyveli sorbe'),
 ('Trattoria 4 Leoni','t',2,43.7673,11.2507,'Via dei Vellutini','1r','Armutlu fiocchetti ile ünlü (peynirli).','Bistecca'),
 ('Trattoria Cammillo','t',3,43.7683,11.2496,'Borgo San Iacopo','57r','Beyaz örtülü klasik. Yer ayırt.','Tavuk, enginar kızartması'),
 ('Gusta Panino','s',1,43.7672,11.2475,'Via dei Michelozzi','13r','Meydanda ye: porchetta’lı panino.','Porchetta, peynirsiz'),
]),
('San Frediano',[
 ('Trattoria Sabatino','t',1,43.7701,11.2394,'Via Pisana','2r','Ortak masa, el yazısı menü, mahalle fiyatı.','Günün eti'),
 ('I’ Trippaio di San Frediano','s',1,43.7699,11.2434,'Piazza dei Nerli','','Mahallenin lampredotto arabası.','Lampredotto'),
 ('I’ Brindellone','t',2,43.7690,11.2434,'Piazza Piattellina','10r','Mahallelinin lokantası: domates soslu fasulye ve sosis.','Salsiccia e fagioli'),
 ('Gelateria La Carraia','g',1,43.7698,11.2468,'Piazza Nazario Sauro','25r','Köprü başında; dondurmanı alıp Arno’ya bak.','Meyveli sorbe'),
]),
('San Niccolò',[
 ('Il Rifrullo','b',2,43.7650,11.2602,'Via di San Niccolò','55r','Michelangelo Tepesi’ne çıkmadan aperitivo.',''),
 ('Hostaria del Bricco','t',2,43.7656,11.2573,'Via di San Niccolò','8r','Kemerli salonda Toskana mutfağı.','Izgara et'),
]),
]
E=[
('San Polo (Rialto)',[
 ('All’Arco','b',1,'SP',436,'Calle dell’Arco, San Polo 436','Pazarın yanında tek oda. Baccalà ve sarde in saor’lu crostini. Öğleden sonra kapanır.','Sarde in saor'),
 ('Cantina Do Mori','b',1,'SP',429,'San Polo 429','Şehrin en eski bacaro’larından. “Francobolli”: pul kadar sandviç.','Ançüezli, prosciutto’lu'),
 ('Cantina Do Spade','b',2,'SP',860,'San Polo 860','Kızarmış cicchetti ve köfte; istersen otur.','Kalamar, polpette'),
 ('Al Mercà','b',1,'SP',213,'Campo Bella Vienna, San Polo 213','Minik sandviç ve spritz, meydanda ayakta.','Prosciutto’lu'),
 ('Osteria ai Storti','t',2,'SP',819,'San Polo 819','Sokakta masalar, iki avroluk kızartmalar.','Kızarmış balık'),
 ('Acqua e Mais','s',1,'SP',1411,'Campiello dei Meloni, San Polo 1411','Külahta kızarmış deniz ürünü ve polenta. Yürürken ye.','Fritto misto'),
 ('Pasticceria Rizzardini','k',1,'SP',1415,'Campiello dei Meloni, San Polo 1415','1742’den beri köşe pastanesi.','Espresso'),
]),
('Santa Croce',[
 ('Bacareto da Lele','b',1,'SC',183,'Campo dei Tolentini, Santa Croce 183','Gara ve Piazzale Roma’ya yakın. Bir iki avroya sandviç ve şarap, kilise basamaklarında.','Salamlı, porchetta’lı'),
 ('La Zucca','t',2,'SC',1762,'Santa Croce 1762','Sebze ağırlıklı küçük lokanta. Yer ayırt.','Sebzeler'),
 ('Al Nono Risorto','z',2,'SC',2338,'Santa Croce 2338','Bahçeli pizzacı.','Pizza marinara'),
 ('Gelateria Alaska','g',1,'SC',1159,'Calle Larga dei Bari, Santa Croce 1159','Alışılmadık tatlar, el yapımı.','Meyveli sorbe'),
]),
('Dorsoduro',[
 ('Cantine del Vino già Schiavi','b',1,'DD',992,'Fondamenta Nani, Dorsoduro 992','“Al Bottegon”. Uzun tezgâhta crostini, kanal kenarında ye.','Baccalà’lı, ton balıklı'),
 ('Osteria al Squero','b',1,'DD',943,'Dorsoduro 943','Gondol tersanesinin tam karşısı. Crostini ve spritz.','Baccalà’lı'),
 ('Pizza al Volo','z',1,'DD',2944,'Campo Santa Margherita, Dorsoduro 2944','Öğrenci meydanında dev dilim.','Marinara'),
 ('Gelateria Nico','g',1,'DD',922,'Zattere, Dorsoduro 922','Su kenarında gianduiotto (sütlü).','Meyveli sorbe'),
]),
('San Marco',[
 ('Rosticceria Gislon','s',1,'SM',5424,'Calle de la Bissa, San Marco 5424','Tepside Venedik yemekleri, ayakta ya da üst katta.','Baccalà, kızarmış balık'),
 ('Suso','g',1,'SM',5453,'Calle della Bissa, San Marco 5453','Rialto’nun dibinde, kremalı tatlar.','Meyveli sorbe'),
 ('Enoteca al Volto','b',2,'SM',4081,'Calle Cavalli, San Marco 4081','Tavanı şarap etiketleriyle kaplı. Cicchetti.','Baccalà, sarde'),
 ('Rosa Salva','k',1,'SM',950,'Calle Fiubera, San Marco 950','Yüz elli yıllık pastane; barda kahve.','Espresso'),
]),
('Castello',[
 ('Osteria al Portego','b',2,'CS',6014,'Calle della Malvasia, Castello 6014','Önde cicchetti tezgâhı, arkada masalar. Akşam yedide git.','Sarde, polpette'),
 ('Al Mascaron','t',2,'CS',5225,'Calle Lunga Santa Maria Formosa 5225','Deniz ürünlü makarna, iki kişilik porsiyon.','Spaghetti allo scoglio'),
 ('Dal Moro’s','s',1,'CS',5324,'Calle della Casseleria, Castello 5324','Kutuda taze makarna, elde yenir.','Domates soslu'),
 ('Bacaro Risorto','b',1,'CS',4700,'Campo San Provolo, Castello 4700','San Marco’ya iki dakika, uygun fiyatlı cicchetti.','Ton balıklı'),
]),
('Cannaregio',[
 ('Ca’ d’Oro alla Vedova','b',2,'CN',3912,'Ramo Ca’ d’Oro, Cannaregio 3912','Etli polpette için tezgâhta dur.','Baccalà'),
 ('Al Timon','b',2,'CN',2754,'Fondamenta dei Ormesini, Cannaregio 2754','Kanalda bağlı teknede otur, crostini ye.','Et tabağı'),
 ('Vino Vero','b',2,'CN',2497,'Fondamenta della Misericordia 2497','Doğal şarap, özenli crostini.','Balıklı crostini'),
 ('Paradiso Perduto','t',2,'CN',2540,'Fondamenta della Misericordia 2540','Büyük tepsilerde deniz ürünü, gürültü, bazen canlı müzik.','Fritto misto'),
 ('Vecia Carbonera','b',1,'CN',2329,'Cannaregio 2329','Eski kömür deposu; tekne tahtasından tezgâh.','Balıklı crostini'),
 ('Osteria alla Frasca','t',2,'CN',5176,'Cannaregio 5176','Fondamente Nove yakınında asmalı küçük avlu.','Balık'),
 ('Pasticceria Dal Mas','k',1,'CN',150,'Lista di Spagna, Cannaregio 150','Gara çıkışında kahvaltı.','Espresso'),
]),
]
norm=lambda s:re.sub(r'[^a-z]','',s.lower().replace("’","'").replace("dell'",'').replace('della','').replace('delle','').replace('dei','').replace('degli','').replace('del','').replace('di','').replace("de'",'').replace("'",''))
idx={}
for s in ST['s']: idx.setdefault(norm(ST['n'][s[0]]),[]).append(s[1:])
def snap(name,x,z):
    k=norm(name); b=None
    for s in idx.get(k,[]):
        for i in range(0,len(s)-3,2):
            ax,az,bx,bz=s[i:i+4]; dx,dz=bx-ax,bz-az; l=dx*dx+dz*dz or 1; t=max(0,min(1,((x-ax)*dx+(z-az)*dz)/l)); q=(ax+dx*t,az+dz*t); d=math.hypot(q[0]-x,q[1]-z)
            if b is None or d<b[0]: b=(d,)+q
    return b
out={}; import unicodedata
slug=lambda s:re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower()).strip('-')
L=[]
for c,A in (('rome',R),('florence',F),('venice',E)):
    o=[]
    for d,ps in A:
        for p in ps:
            if c=='venice':
                n,k,pr,se,num,ad,eat,df=p; q=civ.get((se,num)); ex=1
                if not q:
                    near=min((abs(k2[1]-num),v) for k2,v in civ.items() if k2[0]==se); print('civic yok',n,se,num,'fark',near[0]); q=near[1]
                x,z=q
            elif c=='florence':
                n,k,pr,la,lo,st,num,eat,df=p; x,z=xz(c,la,lo); s=snap(st,x,z); ex=0
                if s is None: print('sokak yok',n,st)
                else:
                    print(f'{n:32s} {s[0]:6.1f} m') if s[0]>25 else None
                    ex=1 if s[0]<60 else 0; k_=min(1,max(0,(s[0]-5)/s[0])) if s[0]>5 else 0; x,z=x+(s[1]-x)*k_,z+(s[2]-z)*k_
                ad=(st+' '+num).strip() if num[:1].isdigit() or not num else num if num.startswith('Piazza') else f'{st}, {num}'
            else:
                n,k,pr,la,lo,ad,eat,df=p; x,z=xz(c,la,lo); ex=0
            o.append([slug(n),n,k,pr,d,ad,eat,df,round(x,1),round(z,1),ex])
    out[c]=o; print(c,len(o),'yer,',len(A),'bölge')
js='// Places to eat, by district: [id, name, kind, price 1-3, district, address, what to eat, usually without milk, x, z, exact address point]\n// Compiled from food guides and address lists; positions in Venice from the city’s civic numbers.\nexport const FOOD_RAW = '+json.dumps(out,ensure_ascii=False,separators=(',',':')).replace('],[','],\n[')+';\n'
open('/home/claude/app/js/food-data.js','w').write(js); print(len(js))
