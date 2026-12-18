"""Run against the local portfolio or pass the deployed URL as an argument."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else Path(__file__).with_name('index.html').resolve().as_uri()


def check(page, case):
    page.goto(url + '#' + case)
    stats = page.locator('#stats')
    stats.wait_for()
    initial = stats.inner_text()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    click = lambda action: page.locator(f'[data-action="{action}"]').last.click()
    if case == 'stock':
        click('preset:2')
    elif case == 'viajes':
        click('suggest')
        click('move')
        assert '26' in stats.inner_text()
    elif case == 'cobros':
        page.locator('[data-action^="pay:"]').first.click()
        page.locator('#amount').fill('10.25')
        page.get_by_text('Aplicar pago').click()
    else:
        click('toggle:1')
        assert stats.locator('b').first.inner_text() == '53 ms'
    assert stats.inner_text() != initial
    click('base')
    assert stats.inner_text() == initial
    click('edit')
    click('switch')
    page.locator('#raw').fill('invalid')
    click('save')
    assert page.locator('#editError').inner_text()
    click('close')
    with page.expect_download() as download:
        click('export')
    assert download.value.path().stat().st_size > 10


with sync_playwright() as tools:
    browser = tools.chromium.launch()
    for width in (1280, 390):
        tab = browser.new_page(viewport={'width': width, 'height': 880})
        errors = []
        tab.on('pageerror', lambda error: errors.append(str(error)))
        for key in ('stock', 'viajes', 'cobros', 'rutas'):
            check(tab, key)
            print(width, key, 'OK')
        assert not errors, errors
        tab.close()
    browser.close()
