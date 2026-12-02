from pathlib import Path
import json
root=Path(__file__).resolve().parent
d=root/'frontend-slides';d.mkdir(exist_ok=True)
base=(root/'skills/frontend-slides/viewport-base.css').read_text(encoding='utf-8')
css=r'''
:root{--stage-bg:#e3e4e2;--slide-bg:#fbfaf7;--ink:#222528;--muted:#646b71;--accent:#a32131;--line:#bfc4c6;--body:"Noto Sans SC","Source Han Sans SC",sans-serif;--display:"Noto Serif SC","Source Han Serif SC",serif}
*{box-sizing:border-box;margin:0}body{font-family:var(--body);color:var(--ink)}.slide{padding:70px 100px}.mast{display:flex;justify-content:space-between;font-size:25px;padding-bottom:25px;border-bottom:2px solid var(--line)}h1{font:600 112px/1.3 var(--display);letter-spacing:0;margin:90px 0 38px;max-width:1650px}.lede{font-size:34px;line-height:1.8;max-width:1400px;color:var(--muted)}.triad{display:grid;grid-template-columns:repeat(3,1fr);gap:45px;margin-top:65px}.triad div{border-top:6px solid var(--accent);padding-top:22px}.triad b{font-size:36px;display:block;margin-bottom:12px}.triad p{font-size:26px;color:var(--muted);line-height:1.7}.foot{position:absolute;bottom:60px;left:100px;right:100px;font-size:23px;border-top:2px solid var(--line);padding-top:20px;display:flex;justify-content:space-between;color:var(--muted)}.blue{--stage-bg:#e0dfd0;--slide-bg:#fdfae7;--ink:#171717;--muted:#606069;--accent:#1e2bfa;--line:#cdcdf4;--display:"Space Grotesk","Noto Sans SC",sans-serif;--body:"Inter","Noto Sans SC",sans-serif}.blue h1{font-size:120px;max-width:1600px;margin-top:82px;color:var(--accent)}.blue .triad div{background:rgba(30,43,250,.04);border:2px solid rgba(30,43,250,.2);border-radius:14px;padding:25px}.green{--stage-bg:#081e26;--slide-bg:#0e3440;--ink:#eef3e9;--muted:#c2d5d6;--accent:#d3e995;--line:#65878d;--display:"Manrope","Noto Sans SC",sans-serif}.green h1{font-weight:700;font-size:108px;max-width:1100px;margin-top:85px}.green .lede{max-width:1120px}.green .triad{grid-template-columns:1fr;position:absolute;right:100px;top:210px;width:390px;gap:35px;margin:0}.green .triad b{font-size:34px}.green .triad p{font-size:25px}.green .triad div{border-top:2px solid var(--line)}a:focus-visible,button:focus-visible{outline:4px solid var(--accent);outline-offset:5px}@media(prefers-reduced-motion:no-preference){h1{animation:settle .4s ease-out}@keyframes settle{from{opacity:.7;transform:translateY(10px)}to{opacity:1;transform:none}}}
'''
titles=[
('style-a','Paper & Ink','paper','把工作目标，<br>推进到交付。','Super-Agent 负责组织上下文与安排执行；首版先用一条真实研发任务验证完整链路。'),
('style-b','Blue Professional','blue','一个目标。一个入口。<br>一条完整工作链路。','建议以 OpenCode 为默认执行器，先验证任务识别、执行、验收与中断恢复。'),
('style-c','任务主线','green','任务在这里延续。<br>交付在这里核验。','Super-Agent 面向个人工作：用户表达目标，系统组织资源、安排执行并核验结果。')]
js="""(()=>{const stage=document.getElementById('deckStage');function fit(){const s=Math.min(innerWidth/1920,innerHeight/1080);stage.style.transform='translate('+((innerWidth-1920*s)/2)+'px,'+((innerHeight-1080*s)/2)+'px) scale('+s+')';}addEventListener('resize',fit);fit();})();"""
for key,name,theme,title,lede in titles:
 html='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Super-Agent 汇报</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600;700&family=Noto+Serif+SC:wght@600&family=Space+Grotesk:wght@500;600&family=Inter:wght@400;500&family=Manrope:wght@700&display=swap"><style>'+base+css+'</style></head><body class="'+theme+'"><div class="deck-viewport"><main id="deckStage" class="deck-stage"><section class="slide active visible"><header class="mast"><span>Cimi Super-Agent</span><span>产品方向与首版验证 / 2026.11.16</span></header><h1>'+title+'</h1><p class="lede">'+lede+'</p><div class="triad"><div><b>减少协调工作</b><p>用户不必手工选项目、拼资料、管理执行会话。</p></div><div><b>首版聚焦研发</b><p>从真实任务出发，用变更与验证证据判断结果。</p></div><div><b>当前处于设计</b><p>默认执行器已选定，接口与恢复能力待验证。</p></div></div><footer class="foot"><span>建议：先选定首个任务、资源边界与验收结果</span><span>01</span></footer></section></main></div><script>'+js+'</script></body></html>'
 (d/(key+'.html')).write_text(html,encoding='utf-8')
gallery='''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Frontend Slides / 三个真实首屏初稿</title><style>:root{font-family:"Segoe UI","Microsoft YaHei",sans-serif;color:#192d3b;background:#edf1f2}body{max-width:1400px;margin:auto;padding:30px}h1{font-size:32px}p{line-height:1.8;color:#5b6d77}.items{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px}a{color:inherit;text-decoration:none;background:white;display:block}img{width:100%;aspect-ratio:16/9;display:block}h2,.caption{margin:20px}h2{font-size:21px}.caption{font-size:14px;line-height:1.8}.status{padding:16px 0;border-top:1px solid #c7d2d7;margin-top:25px}@media(max-width:760px){body{padding:18px}.items{grid-template-columns:1fr}}</style></head><body><h1>Frontend Slides：选一个汇报方向</h1><p>三张都使用真实的 Super-Agent 内容。选定后扩展为完整演示，结论在第一页，后面展开场景、职责、范围和决策。</p><div class="items">'''
for key,name,theme,title,lede in titles:gallery+='<a href="'+key+'.html"><img src="'+key+'.png" alt="'+name+' 首屏"><h2>'+name+'</h2><p class="caption">'+{'paper':'纸面陈述；适合提前阅读与正式汇报。','blue':'咨询式蓝色；适合业务决策与评审。','green':'任务主线；适合讲清产品运作逻辑。'}[theme]+'</p></a>'
gallery+='</div><p class="status">当前为风格初稿。依 Frontend Slides 的流程，等待选择后制作完整演示。</p><a href="../index.html">返回五 Skill 对比</a></body></html>'
(d/'index.html').write_text(gallery,encoding='utf-8')
(root/'product-facts.md').write_text('''# Super-Agent 汇报共同事实
依据：README.md 与 docs/plans/2026-11-09-super-agent-design.md（本轮重新读取）。
已确认：面向个人工作的统一入口；首版先验证软件研发；任务关联零个、一个或多个项目；默认 OpenCode；执行层可替换。
建议：独立协调层和执行器适配器；任务记录独立于聊天及执行器会话；以真实任务验证交付、后续修改和恢复。
当前：设计阶段，尚无可运行实现。
待验证：具体入口、运行位置、授权资源、首个真实任务、OpenCode 来源版本与接口、恢复语义、持久化与并发设计。
禁止把效率收益、实际客户、预算、交付日期、执行器已适配范围写成事实。
示意流程须明确标注为设计目标；页面交互仅用于阅读汇报。
''',encoding='utf-8')
print('Created three Frontend Slides style previews.')

