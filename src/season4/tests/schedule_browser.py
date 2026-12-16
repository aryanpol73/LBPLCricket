import asyncio, json, re
from urllib.parse import urlparse, parse_qs
from pathlib import Path
from playwright.async_api import async_playwright, expect

async def main():
 async with async_playwright() as p:
  browser = await p.chromium.launch(headless=True)
  for width, height in [(390,844),(1280,1800)]:
   context = await browser.new_context(viewport={'width':width,'height':height}, timezone_id='America/New_York')
   page = await context.new_page()
   errors=[]; queries=[]
   page.on('pageerror', lambda e: errors.append(str(e)))
   teams=[dict(id='t1',name='Schedule Test A',short_name='STA',logo_url=None,display_order=1,players=[]),dict(id='t2',name='Schedule Test B',short_name='STB',logo_url=None,display_order=2,players=[])]
   matches=[dict(id='m1',match_no=1,match_date='2027-01-03T16:15:00+05:30',team_a_id='t1',team_b_id='t2',status='upcoming',group_name='A',round_no=1,team_a_score=None,team_b_score=None,winner_id=None),dict(id='m2',match_no=2,match_date='2027-01-02T08:00:00+05:30',team_a_id='t1',team_b_id='t2',status='upcoming',group_name=None,round_no=1,team_a_score=None,team_b_score=None,winner_id=None)]
   players=[dict(id=f'p{i}',name='Uncapped MVP Winner' if i==249 else f'Test Player {i}',role='Batsman',team_id='t1',runs_scored=1000 if i==249 else 1,batting_average=10,strike_rate=100,wickets_taken=0,bowling_average=0,economy_rate=0,catches=0,stumpings=0,matches_played=1,teams={'name':'Schedule Test A'}) for i in range(250)]
   async def handler(route):
    q=parse_qs(urlparse(route.request.url).query); table=urlparse(route.request.url).path.split('/')[-1]; data=[]
    if table=='s4_teams': data=teams
    elif table=='s4_matches':
     data=matches
     if 'match_no' in q: data=[m for m in data if str(m['match_no'])==q['match_no'][0].split('.')[-1]]
     if q.get('status')==['eq.live']: data=[]
    elif table=='s4_players':
     queries.append(q); data=players
     if 'limit' in q: data=data[:int(q['limit'][0])]
    if 'application/vnd.pgrst.object+json' in route.request.headers.get('accept',''): data=data[0] if data else None
    await route.fulfill(status=200, content_type='application/json',body=json.dumps(data))
   await page.route('**/rest/v1/s4_*',handler)
   try:
    await page.goto('http://localhost:8080/matches',wait_until='domcontentloaded')
    await expect(page.get_by_role('tab',name='Day 1 · Sat 2 Jan',exact=True)).to_be_visible()
    await page.get_by_role('tab',name='Day 2 · Sun 3 Jan',exact=True).click()
    await expect(page.get_by_role('button',name='4:15 PM: Schedule Test A versus Schedule Test B. Open scorecard',exact=True)).to_be_visible()
    await page.get_by_role('button',name='4:15 PM: Schedule Test A versus Schedule Test B. Open scorecard',exact=True).click()
    await expect(page.get_by_text('Sun 3 Jan · 4:15 PM',exact=True)).to_be_visible()
    await page.get_by_role('button',name='Back',exact=True).click()
    await page.goto('http://localhost:8080/',wait_until='domcontentloaded')
    await expect(page.get_by_role('heading',name='Match Timeline',exact=True)).to_be_visible()
    await expect(page.get_by_text('Group A · Sun 3 Jan · 4:15 PM',exact=True)).to_be_visible()
    fixtures=page.get_by_role('tablist').filter(has=page.get_by_role('tab',name='Day 2 Fixtures',exact=True))
    await fixtures.get_by_role('tab',name='Day 2 Fixtures',exact=True).click()
    await expect(page.get_by_text('Sun 3 Jan · 4:15 PM',exact=True)).to_be_visible()
    stats=page.get_by_role('tablist').filter(has=page.get_by_role('tab',name='MVP',exact=True))
    await stats.get_by_role('tab',name='MVP',exact=True).click()
    await expect(page.get_by_text('Uncapped MVP Winner',exact=True)).to_be_visible()
    assert any('limit' not in q for q in queries),'Home MVP query still capped'
    queries.clear()
    await page.goto('http://localhost:8080/stats',wait_until='domcontentloaded')
    await page.get_by_role('tab',name='MVP',exact=True).click()
    await expect(page.get_by_text('Uncapped MVP Winner',exact=True)).to_be_visible()
    assert any('limit' not in q for q in queries),'Stats MVP query still capped'
    await page.goto('http://localhost:8080/teams',wait_until='domcontentloaded')
    await page.get_by_role('heading',name='Schedule Test A',exact=True).click()
    dialog=page.get_by_role('dialog')
    await dialog.get_by_role('tab',name='Matches',exact=True).click()
    await expect(dialog.get_by_text('Day 2 · Sun 3 Jan',exact=True)).to_be_visible()
    await expect(dialog.get_by_text('4:15 PM',exact=True)).to_be_visible()
    assert not errors,errors
    print(f'PASS {width}px: moved date/time on Matches, dialog, home and team; player 250 ranked in both MVP lists; no page errors. Mocked reads only, no stored data changed.')
   except Exception:
    print(await page.locator('body').aria_snapshot()); raise
   await context.close()
  await browser.close()
asyncio.run(main())
