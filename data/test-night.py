from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge',headless=True,args=['--disable-background-networking'])
    page=browser.new_page(viewport={'width':1100,'height':650})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m: errors.append(m.text[:1200]) if m.type=='error' else None)
    page.context.set_offline(True)
    page.goto((root/'index.html').as_uri())
    page.wait_for_function('typeof last !== "undefined" && last>0',timeout=90000)
    for mode in ['walk','car','flight']:
        if mode=='car':page.keyboard.press('e')
        if mode=='flight':
            page.keyboard.press('e')
            page.keyboard.press('Space')
            page.keyboard.press('Space')
            page.evaluate('()=>{airY=height(person.x,person.z)+34;pitch=-.49}')
        assert page.evaluate('()=>driving?"car":flying?"flight":"walk"')==mode
        for dark in [True,False]:
            page.keyboard.down('n')
            page.keyboard.down('n')
            page.keyboard.up('n')
            page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
            assert page.evaluate('()=>[nightMode.value,sun.intensity]')==[int(dark),0 if dark else 2.64]
            page.screenshot(path=root/'data'/'checks'/(mode+('-night' if dark else '-day')+'.jpg'),quality=92)
        print(mode,'OK')
    browser.close()
    assert not errors,errors[:2]
