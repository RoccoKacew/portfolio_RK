"""Run with Python, Playwright and Chromium installed."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

source = Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parent/'index.html'
cases = [
    ('stock', '86', 'A,5,30,6,2', '3'),
    ('viajes', '6', 'Norte,Sur,12', '1'),
    ('cobros', '118.500', '1,A,10,5,3', '5'),
    ('rutas', '7', 'A,D,18', '18'),
]
with sync_playwright() as tools:
    browser = tools.chromium.launch(headless=True)
    for width in (1280,390):
        page = browser.new_page(viewport={'width':width,'height':870})
        page.set_default_timeout(3000)
        errors = []
        page.on('pageerror',lambda err: errors.append(str(err)))
        page.goto(source.resolve().as_uri())
        for key, initial, custom, expected in cases:
            page.locator(f'a[href="#{key}"]').click()
            page.wait_for_selector('a[aria-current=page][href="#'+key+'"]')
            assert page.inner_text('#metric') == initial, (key,page.inner_text('#metric'))
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            header = page.input_value('#input').splitlines()[0]
            page.fill('#input',header+'\n'+custom)
            page.click('[type=submit]')
            assert page.inner_text('#metric') == expected
            with page.expect_download() as download:
                page.click('#download')
            assert len(download.value.path().read_text(encoding='utf-8-sig').splitlines()) >= 2
            page.fill('#input','error')
            page.click('[type=submit]')
            assert page.inner_text('#error') and page.is_hidden('#result')
            page.click('#reset')
            assert page.inner_text('#metric') == initial
        assert not errors, errors
        page.close()
        print(width,'OK')
    browser.close()
