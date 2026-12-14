from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':960,'height':540})
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(Path('index.html').resolve().as_uri())
 p.wait_for_function('typeof last !== "undefined" && last>0')
 def view(expected):
  p.wait_for_timeout(350)
  assert p.evaluate('avatar.visible')==expected, errors
 press=p.keyboard.press
 view(False);press('v');view(True)
 p.screenshot(path='data/checks/person.jpg')
 press('e');view(False);press('e');view(True)
 press('Space');press('Space')
 p.wait_for_function('flying')
 p.keyboard.down('Space');p.wait_for_function('airY>20');p.keyboard.up('Space')
 view(True);p.screenshot(path='data/checks/person-air.jpg')
 press('v');view(False);press('v');view(True)
 press('Space');press('Space');p.wait_for_function('!flying && airY===null')
 view(True);press('v');view(False)
 print('Passed',errors)
 assert not errors
 b.close()
