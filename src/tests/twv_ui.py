# python3 src/tests/twv_ui.py — repo kökü http://localhost:8765 üzerinden sunulmalı
from playwright.sync_api import sync_playwright
U="http://localhost:8765/";errs=[];fail=0
def ok(c,m):
    global fail
    print(("✓ " if c else "✗ ")+m); fail+=0 if c else 1
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg=b.new_page(viewport={"width":390,"height":844})
    pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.add_init_script('if(!localStorage.getItem("schritt-v1"))localStorage.setItem("schritt-v1",JSON.stringify({onb:true,lv:"B1",pass:{"A1-1":1}}))')
    # 1) widget dokunuşu → kart
    pg.goto(U+"?lang=de&wv=B1:5&src=w");pg.wait_for_selector(".wvcard",timeout=5000)
    ok("Bundeskanzler" in pg.inner_text(".wvcard"),"widget bağlantısı kartı açıyor: "+pg.inner_text(".wvcard .word"))
    ok("wv=" not in pg.url,"adres temizlendi")
    pg.screenshot(path="/tmp/wv_card.png")
    pg.click("#wvok");pg.wait_for_timeout(300)
    st=pg.evaluate("JSON.parse(localStorage.getItem('schritt-v1')).wv")
    ok(st["k"].get("B1")==[5] and st["from"]==["B1:5"],"Biliyorum → bilinen + geçmiş kaydı")
    ok(pg.evaluate("!!JSON.parse(localStorage.getItem('schritt-v1')).items['der Bundeskanzler']"),"Hazine SRS'ine yazıldı")
    # 2) Hazine'deki kutucuk → sayfa
    pg.goto(U+"?lang=de");pg.wait_for_timeout(600)
    pg.evaluate("tab='bank';render()");pg.wait_for_timeout(300)
    ok(pg.query_selector("#wvt") is not None,"Hazine'de 🔒 Kilit ekranı kutucuğu")
    pg.click("#wvt");pg.wait_for_selector("#wvpage",timeout=5000);pg.wait_for_timeout(300)
    txt=pg.inner_text("#wvpage")
    ok("Bundeskanzler" in txt,"geçmişte widget'tan açılan kelime")
    ok(pg.query_selector(".wvrect") is not None and len(pg.query_selector_all(".wvsq"))==2,"önizleme + sıradaki 2 kelime")
    pg.screenshot(path="/tmp/wv_page.png",full_page=True)
    # 3) ayar değiştir
    pg.click('[data-wk="lv"][data-wv="A2"]');pg.wait_for_timeout(500)
    pg.click('[data-wk="h"][data-wv="6"]');pg.wait_for_timeout(500)
    st=pg.evaluate("JSON.parse(localStorage.getItem('schritt-v1')).wv")
    ok(st["lv"]=="A2" and st["h"]==6,"seviye ve sıklık kaydedildi")
    # 4) önizlemedeki kelime = çekirdek hesabı
    cur=pg.evaluate("(async()=>{const d=wvSt(),F=await wvLoad(d.lv);return F.w[wvPick(F.n,'de',d.lv,wvSlot(Date.now(),d.h,d.night),d.k[d.lv]||[])][0]})()")
    ok(cur in pg.inner_text(".wvrect"),"önizleme doğru kelime: "+cur)
    # 5) eşitleme adresi
    u=pg.evaluate("wvSyncUrl()")
    ok(u.startswith("scriptable:///run/Dilbaz?lv=A2&h=6&n=1&k=") and "tab%3Dwv" in u,"eşitleme adresi: "+u[:70])
    # 6) script kopyala (pano)
    pg.context.grant_permissions(["clipboard-read","clipboard-write"],origin=U[:-1])
    pg.click("#wvcp");pg.wait_for_timeout(800)
    clip=pg.evaluate("navigator.clipboard.readText()")
    ok("Scriptable" in clip and "WV-CORE" in clip,"script panoya kopyalandı (%d karakter)"%len(clip))
    # 7) ilişkili kelimeye geçiş + tab=wv bağlantısı
    pg.click(".wvrect");pg.wait_for_selector(".wvcard");w1=pg.inner_text(".wvcard .word")
    r=pg.query_selector("[data-wvr]")
    if r: r.click();pg.wait_for_timeout(500);ok(pg.inner_text(".wvcard .word")!=w1 and len(pg.query_selector_all(".sheetbg"))==1,"ilişkili kelime kartı açıldı")
    pg.goto(U+"?lang=de&tab=wv");pg.wait_for_selector("#wvpage",timeout=5000);ok(True,"?tab=wv sayfayı açıyor")
    # 7b) kalıp destesi + biçimler
    pg.goto(U+"?lang=de&wv=KL:0&src=w");pg.wait_for_selector(".wvcard",timeout=5000)
    ok("ein bisschen" in pg.inner_text(".wvcard") and "Kalıp" in pg.inner_text(".wvcard .pill"),"Kalıp destesi kartı: ein bisschen")
    pg.goto(U+"?lang=de&wv=B1:2043");pg.wait_for_selector(".wvcard",timeout=5000)
    ok("Biçimler: nostrifiziert" in pg.inner_text(".wvcard"),"Kurs sözlüğünden kelime + fiil biçimleri")
    pg.goto(U+"?lang=de&tab=wv");pg.wait_for_selector("#wvpage");pg.click('[data-wk="lv"][data-wv="KL"]');pg.wait_for_timeout(600)
    ok("kalıp ve günlük cümle" in pg.inner_text("#wvpage"),"Deste seçici: Kalıp");pg.screenshot(path="/tmp/wv_kl.png")
    # 8) diğer dilde görünmez
    pg.goto(U+"?lang=en");pg.wait_for_timeout(600);pg.evaluate("tab='bank';render()");pg.wait_for_timeout(300)
    ok(pg.query_selector("#wvt") is None,"İngilizcede kutucuk yok (henüz veri yok)")
    ok(not errs,"sayfa hatası yok "+str(errs[:2]))
    b.close()
print("HEPSİ GEÇTİ" if not fail else f"{fail} HATA")
