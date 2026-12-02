import json, pathlib, runpy, copy, tempfile, re
root=pathlib.Path(r'D:\cc\cimi-super-agent\output\html-report-skill')
skill=root/'build-html-report'
module=runpy.run_path(str(skill/'scripts/build_report.py'),run_name='skill_test')
load=module['load_config']
source=skill/'assets/example/report.json'
original=json.loads(source.read_text(encoding='utf-8'))
for section in original['sections']: section['file']=str((source.parent/section['file']).resolve())
original['custom_css']=str((source.parent/'custom.css').resolve())
results=[]
qa=root/'qa'; qa.mkdir(exist_ok=True)
for name,mutate in [('unknown-source',lambda d:d['sections'][0].update(sources=['MISSING'])),('duplicate-section',lambda d:d['sections'][1].update(id='summary'))]:
    config=copy.deepcopy(original); mutate(config); p=qa/(name+'.json'); p.write_text(json.dumps(config),encoding='utf-8')
    try: load(p); raise AssertionError(name+' was accepted')
    except ValueError as e: results.append({'case':name,'rejected':True,'reason':str(e)})
config=copy.deepcopy(original);config['title']='A <script>alert(1)</script> & B';config['sections'][0]['notes']='</script><b>plain note</b>';p=qa/'escaped-text.json';p.write_text(json.dumps(config),encoding='utf-8')
doc=module['build'](load(p),'paper');assert '&lt;script&gt;alert(1)&lt;/script&gt;' in doc;assert '\\u003c/script\\u003e' in doc
results.append({'case':'metadata-and-note-escaping','passed':True})
missing=[]
for p in skill.rglob('*.md'):
    for target in re.findall(r'\]\(([^)]+)\)',p.read_text(encoding='utf-8')):
        if not target.startswith(('https:','http:','#')) and not (p.parent/target.split('#')[0]).exists():missing.append(str(p)+':'+target)
assert not missing,missing
results.append({'case':'skill-reference-links','passed':True})
(qa/'authoring-checks.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(results,ensure_ascii=False))
