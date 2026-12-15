"""Run after building index.html with Python Playwright and Google Chrome installed."""
from pathlib import Path
from playwright.sync_api import sync_playwright

# Ignore tiny gradient dithering. Blank PNGs can decode successfully.
CHECK_ART = """async images => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  for (const image of images) {
    await image.decode();
    ctx.drawImage(image,0,0);
    const pixels = ctx.getImageData(0,0,96,96).data;
    let ink = 0;
    for (let i=0; i<pixels.length; i+=4) {
      if (Math.abs(pixels[i]-pixels[i-i%384])>15) ink++;
    }
    if (ink < 100) throw Error('Blank artwork: '+image.parentElement.innerText);
  }
  return images.length;
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    for width, height in [(320,568), (360,740), (390,844)]:
        page = browser.new_page(viewport=dict(width=width, height=height),
                                is_mobile=True, has_touch=True, device_scale_factor=3)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.route('https://**/*', lambda route: route.abort())
        page.add_init_script("""const draw = CanvasRenderingContext2D.prototype.fillText;
          CanvasRenderingContext2D.prototype.fillText = function(text,...args) {
            if (/^[ -~]+$/.test(text)) draw.call(this,text,...args);
          }""")
        page.goto(Path(__file__).resolve().parents[1].joinpath('index.html').as_uri())
        page.tap('#btnDeck')
        page.tap('#dbTabs [data-f="spell"]')
        count = page.locator('.dbc img').evaluate_all(CHECK_ART)
        assert count == page.evaluate("Object.values(Sim.C).filter(c=>c.t==='spell').length")
        page.tap('#dbDone')
        # Force the two reported cards into the opening hand and next-card tray.
        page.evaluate("""() => {
          const start = Sim.newGame;
          Sim.newGame = decks => {
            const g = start(decks);
            g.hand[0] = ['barbarian-barrel','giant-snowball','zap','arrows'];
            g.queue[0][0] = 'goblin-barrel';
            return g;
          };
        }""")
        page.tap('#btnBot')
        page.wait_for_selector('.cardBtn img')
        assert page.locator('#bar img').evaluate_all(CHECK_ART) == 5
        for index in (0,1):
            page.locator('.cardBtn').nth(index).tap()
            arena = page.locator('#cv').bounding_box()
            page.touchscreen.tap(arena['x']+arena['width']*.3, arena['y']+arena['height']*.6)
        page.wait_for_function('document.querySelector("#elixNum").textContent === "1"', timeout=2500)
        assert not errors, errors
        print(width, height, count, 'spell portraits, tray and both casts passed')
        page.close()
    browser.close()
