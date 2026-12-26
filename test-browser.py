from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as p:
    browser=p.chromium.launch(channel='msedge', headless=True)
    page=browser.new_page(viewport={"width":1200,"height":900})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:4182/')
    page.locator('[data-action=quickcall]').click()
    form=page.locator('dialog form')
    assert form.is_visible()
    form.locator('[name=source]').fill('https://krisha.kz/a/show/999000001')
    form.locator('[name=phone]').fill('7000000000')
    form.locator('[name=complex]').fill('Ne')
    assert form.locator('datalist option[value="Nexpo Union"]').count()==1
    form.locator('[name=complex]').fill('Nexpo Union')
    form.locator('[name=ownerName]').fill('TEST OWNER')
    form.locator('[name=propertyTitle]').fill('TEST property')
    form.locator('[name=next]').fill('TEST follow-up')
    form.locator('[name=due]').fill('2026-12-27')
    form.locator('button.primary').click()
    page.wait_for_function("JSON.parse(localStorage.getItem('estateos-v2.workspace')||'{}').records?.length===3")
    data=page.evaluate("JSON.parse(localStorage.getItem('estateos-v2.workspace'))")
    assert sorted(r['type'] for r in data['records'])==['call','contact','property']
    contact=next(r for r in data['records'] if r['type']=='contact')
    prop=next(r for r in data['records'] if r['type']=='property')
    call=next(r for r in data['records'] if r['type']=='call')
    assert call['contact']==contact['id'] and call['property']==prop['id'] and prop['contact']==contact['id']
    assert prop['permission']=='none'
    page.locator('#skip-call').click()
    assert page.evaluate("JSON.parse(localStorage.getItem('estateos-v2.workspace')).records.length")==3
    page.locator('dialog [data-action=close]').click()
    page.locator('[data-action=nav][data-value=complexes]').click()
    page.locator('#search').fill('Nexpo')
    assert page.locator('.complex-grid').get_by_text('Nexpo Union',exact=True).count()==1
    page.locator('[data-action=complex-add]').click()
    page.locator('dialog [name=title]').fill('TEST COMPLEX')
    page.locator('dialog button.primary').click()
    page.wait_for_function("JSON.parse(localStorage.getItem('estateos-v2.workspace')).records.length===4")
    page.locator('[data-action=quickcall]').click()
    assert page.locator('dialog datalist option[value="TEST COMPLEX"]').count()==1
    assert not errors, errors
    browser.close()
    print('PASS browser: V2 renders, quick call links 3 records, skip is silent, directory search, add custom ЖК and autocomplete. Test used isolated browser storage.')
