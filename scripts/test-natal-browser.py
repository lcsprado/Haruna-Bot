"""Chromium isolated component test: no real API, player accounts or network."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
app = (ROOT / "web/app.js").read_text()
css = (ROOT / "web/styles.css").read_text()

def section(start, end):
    i = app.index(start)
    return app[i:app.index(end, i + len(start))]

helpers = section("const esc = value", "const rarityClass =")
events = section("function eventCenterPhase(", "function renderActivities(){")
bindings = section("function bind(){", "if(ui.page==='racing')bindRacing") + "}"
state = """
const clock=Date.parse('2026-12-01T12:00:00-03:00');
Date.now=()=>clock;
const products=[
{id:'silver_xp',name:'Ampulheta Prateada de XP',group:'silver',price:35,minutes:60,effects:['xp']},
{id:'gold_xp',name:'Ampulheta Dourada de XP',group:'gold',price:60,minutes:120,effects:['xp']},
{id:'stone_forca',name:'Pedra da Força Épica',group:'stone',family:'forca',price:30,quantity:1}
];
const state={phase:'first',stars:100,earnedToday:15,dailyLimit:20,missions:[{id:'raid50',title:'Raids automáticas (Raidlote) Lv. 50–55',value:6,target:10,stars:2,unit:'vitórias',completed:false},{id:'mining3',title:'Mineração concluída — 3h',value:10800,target:10800,stars:3,unit:'segundos',completed:true}],products,limits:{silver:4,gold:2,stone:4},purchases:{},holdings:{},activations:[],ranking:[{position:1,name:'Líder de Natal',earned:110,balance:40},{position:2,name:'Outro jogador',earned:100,balance:100}]};
const ui={token:'fixture-only',eventTab:'active',natalTab:'shop',eventCenterLoading:false,
eventCenter:{rebootV2:true,natal:state,weeklyBoss:{startsAt:Date.parse('2026-12-04T00:01:00-03:00'),endsAt:Date.parse('2026-12-05T23:59:59.999-03:00'),hp:5000000,atk:180,cashPool:300000},ownerEvents:[{type:'xp',startsAt:clock-10000,endsAt:clock+120000,multiplier:2,scope:'Raids manuais'}]},
data:{events:{}},extras:{},bingoV2:{enabled:true,available:true,phase:'completed',startAt:clock-100000,endAt:clock-10000,drawn:[],price:1000}};
const currentGroup=()=>null;
const requests=[],receipts=new Map();
let failFirst=true;
function toast(message){document.querySelector('#feedback').textContent=message}
async function sync(){}
async function api(path,opts){
  if(path!=='/api/v1/me/natal')throw Error('Unexpected request');
  const body=JSON.parse(opts.body);requests.push(body);
  const {action,id,requestKey}=body;
  if(!receipts.has(requestKey)){
    const p=[...products,...(state.phase2Products||[])].find(p=>p.id===id);
    if(action==='buy'){
      state.stars-=p.price;state.purchases[id]=(state.purchases[id]||0)+1;
      state.holdings[id]=(state.holdings[id]||0)+1;
      if(id==='phase2_noel_blade')state.phase2Products.push({id:'phase2_noel_forge',name:'Forja da Lâmina de Noel',price:10,limit:4,detail:'★1 → ★2 · mantém nível e encantamentos'});
      if(id==='phase2_noel_forge'){const n=state.purchases[id];p.detail=n===4?'Forja máxima ★5 atingida.':'★'+(n+1)+' → ★'+(n+2)+' · mantém nível e encantamentos';}
    }else{
      state.holdings[id]--;state.activations.push({id,startsAt:clock,endsAt:clock+3600000});
    }
    receipts.set(requestKey,true);
  }
  if(failFirst){failFirst=false;throw Error('Resposta perdida (simulação)')}
  return {result:{balance:state.stars},natal:structuredClone(state)};
}
function render(){document.querySelector('#content').innerHTML=renderEvents();bind()}
"""
source = "\n".join((state, helpers, events, bindings, "render();"))
out = ROOT / "artifacts/natal-browser"
out.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for width,height in [(1440,900),(390,844)]:
        page=browser.new_page(viewport={"width":width,"height":height})
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.on("dialog",lambda dialog:dialog.accept())
        def serve(route):
            if route.request.url=="https://natal-alpha.test/":
                route.fulfill(content_type="text/html",body='<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'</style></head><body><main id="content" style="padding:12px;max-width:1200px;margin:auto"></main><div id="feedback"></div><script>'+source+'</script></body></html>')
            elif route.request.url.startswith("https://natal-alpha.test/assets/") and route.request.url.split("?")[0].endswith(".svg"):
                relative=route.request.url.split("https://natal-alpha.test/",1)[1].split("?")[0]
                if relative in ("assets/items/natal_lamina_noel_20261225.svg","assets/pet-portraits/rena_noel_20261225.svg"):
                    route.fulfill(content_type="image/svg+xml",body=(ROOT / "web" / relative).read_text())
                else:
                    route.abort()
            else:
                route.abort()
        page.route("**/*",serve)
        page.goto("https://natal-alpha.test/")
        expect(page.get_by_text("XP do jogador",exact=True)).to_be_visible()
        expect(page.get_by_text("Bingo Alpha 2.0",exact=False)).to_have_count(0)
        page.locator('[data-event-tab="upcoming"]').click()
        expect(page.get_by_text("Superboss 2.0",exact=True)).to_be_visible()
        expect(page.locator("#event-weekly .event-center-schedule")).to_contain_text("05/12")
        page.locator('[data-event-tab="finished"]').click()
        expect(page.get_by_text("Bingo Alpha 2.0",exact=False)).to_be_visible()
        expect(page.locator("[data-bingo-v2-buy]")).to_have_count(0)
        page.locator('[data-event-tab="natal"]').first.click()
        expect(page.get_by_text("Loja natalina",exact=False)).to_be_visible()
        spoiler=page.locator("[data-natal-spoiler]")
        expect(spoiler.get_by_text("Arma especial",exact=False)).to_be_visible()
        expect(spoiler.get_by_text("Pet especial",exact=False)).to_be_visible()
        expect(spoiler.locator("button,img")).to_have_count(0)
        assert not any(v in spoiler.inner_text() for v in ["Lâmina de Noel","Rena de Noel","⭐"])
        expect(page.locator('img[src*="noel_20261225"]')).to_have_count(0)
        page.screenshot(path=str(out/f"loja-{width}.png"),full_page=True)
        page.locator('[data-natal-buy="silver_xp"]').click()
        expect(page.locator("#feedback")).to_contain_text("Resposta perdida")
        page.locator('[data-natal-buy="silver_xp"]').click()
        expect(page.locator("#feedback")).to_contain_text("saldo ⭐ 65")
        assert page.evaluate("requests[0].requestKey===requests[1].requestKey && state.stars===65 && state.holdings.silver_xp===1")
        page.locator('[data-natal-tab="bag"]').click()
        page.locator('[data-natal-activate="silver_xp"]').click()
        expect(page.locator("#feedback")).to_contain_text("Ampulheta ativada")
        expect(page.get_by_text("60 min",exact=True)).to_be_visible()
        expect(page.locator('[data-natal-activate="silver_xp"]')).to_have_count(0)
        page.screenshot(path=str(out/f"ampulhetas-{width}.png"),full_page=True)
        page.locator('[data-natal-tab="rules"]').click()
        expect(page.get_by_text("Como ganhar estrelas",exact=True)).to_be_visible()
        expect(page.get_by_text("6/10",exact=True)).to_be_visible()
        expect(page.get_by_text("180/180 min • Concluída",exact=True)).to_be_visible()
        page.screenshot(path=str(out/f"missoes-{width}.png"),full_page=True)
        page.locator('[data-natal-tab="ranking"]').click()
        expect(page.get_by_text("Ranking de Natal",exact=False)).to_be_visible()
        expect(page.get_by_text("Líder de Natal",exact=False)).to_be_visible()
        expect(page.get_by_text("Saldo disponível: 40 ⭐",exact=True)).to_be_visible()
        expect(page.get_by_text("110 ⭐",exact=True)).to_be_visible()
        page.screenshot(path=str(out/f"ranking-{width}.png"),full_page=True)
        page.evaluate("state.phase='second';state.stars=350;state.phase2Products=[{id:'phase2_noel_blade',name:'Lâmina de Noel',price:60,limit:1,detail:'★1 Lv.1 · cada forja adicional 10 estrelas'},{id:'phase2_noel_reindeer',name:'Rena de Noel',price:250,limit:1,detail:'Coringa Lv.1'}];ui.eventCenter.natal=state;ui.natalTab='shop';render()")
        expect(page.get_by_text('Lâmina de Noel',exact=True)).to_be_visible()
        expect(page.get_by_text('Rena de Noel',exact=True)).to_be_visible()
        expect(page.locator('[data-natal-spoiler]')).to_have_count(0)
        for name in ['Lâmina de Noel','Rena de Noel']:
            portrait=page.get_by_role('img',name=name,exact=True)
            expect(portrait).to_be_visible()
            expect(portrait).to_have_js_property('complete',True)
            assert portrait.evaluate('(img)=>img.naturalWidth>0')
        expect(page.locator('[data-natal-buy="silver_xp"]')).to_have_count(0)
        page.locator('[data-natal-buy="phase2_noel_blade"]').click()
        expect(page.locator('#feedback')).to_contain_text('saldo ⭐ 290')
        expect(page.locator('[data-natal-buy="phase2_noel_blade"]')).to_be_disabled()
        for balance in [280,270,260,250]:
            page.locator('[data-natal-buy="phase2_noel_forge"]').click()
            expect(page.locator('#feedback')).to_contain_text(f'saldo ⭐ {balance}')
        expect(page.locator('[data-natal-buy="phase2_noel_forge"]')).to_be_disabled()
        page.locator('[data-natal-buy="phase2_noel_reindeer"]').click()
        expect(page.locator('#feedback')).to_contain_text('saldo ⭐ 0')
        expect(page.locator('[data-natal-buy="phase2_noel_reindeer"]')).to_be_disabled()
        page.screenshot(path=str(out/f'loja2-{width}.png'),full_page=True)
        page.evaluate("state.phase='closed';delete state.phase2Products;ui.eventCenter.natal=state;render()")
        expect(page.locator('[data-natal-buy]')).to_have_count(0)
        expect(page.get_by_text('Lojas de Natal encerradas.',exact=False)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), "Horizontal overflow"
        assert not errors, errors
        page.close()
        print(f"PASS: Chromium {width}x{height} - navigation, retry, activation, layout")
    browser.close()
