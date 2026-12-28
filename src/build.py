from pathlib import Path
import base64,json
src=Path(__file__).parent.resolve()
bank=src.parent/'audio'
sequence=json.loads((bank/'bank.json').read_text())
ids=sequence['snaps']+[v['id'] for v in sequence['voices']]
sounds={n:base64.b64encode((bank/(n+'.wav')).read_bytes()).decode('ascii') for n in ids}
lines=json.loads((src.parent/'lines.json').read_text())
spoken={}
for lang in ['zh','en']:
 for i in range(len(lines)):
  fn=bank/f'{lang}{i}.wav'
  if fn.exists():spoken[lang+str(i)]=base64.b64encode(fn.read_bytes()).decode('ascii')
data='const clips='+json.dumps(sounds)+'; const reactions='+json.dumps(sequence)+'; const words='+json.dumps(lines)+'; const spoken='+json.dumps(spoken)+';'
cards=[]
for code,zh,en in zip('ABCDEF',['白瓷','星环','黑曜','终端','竞速','声波'],['Porcelain','Orbit','Onyx','Terminal','Racer','Pulse']):
 thumb=base64.b64encode((src.parent/'art'/f'skin-{code}.png').read_bytes()).decode('ascii')
 cards.append(f'''<button type="button" class="skinTile" data-choice="{code}" data-zh="{zh}" data-en="{en}" aria-keyshortcuts="{code}">
 <span class="skinTick"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10l4 4 8-9" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg></span>
 <img src="data:image/png;base64,{thumb}" alt="" draggable="false">
 <span class="skinName"><b>{code}</b><span>{zh}</span></span></button>''')
panel=(src/'skins.html').read_text().replace('<!--CARDS-->',''.join(cards))
(src.parent/'out').mkdir(exist_ok=True)
html=(src/'index.html').read_text().replace('</style>',(src/'booth.css').read_text()+(src/'skins.css').read_text()+'</style>').replace('</main>','</main>'+panel+(src/'booth.html').read_text()).replace('<!-- SCENE -->',(src/'scene.svg').read_text()).replace('/* SOUND */',data).replace('/* ACTION */',(src/'action.js').read_text())
(src.parent/'out'/'Codex-Whip.html').write_text(html)
print('HTML',len(html),'lines',len(spoken))
