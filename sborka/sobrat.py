#!/usr/bin/env python3
"""Собрать новый выпуск glowrim.lovelyfriendly.com из прежнего и коммита portfolio-site. Ничего не выкладывает.
python3 sobrat.py <клон portfolio-site> <прежний выпуск> <новая папка>"""
import re, shutil, subprocess, sys
from pathlib import Path
OLD, NEW = '03d0263', '737cc3b96fafbc389d29e40731ae5a1d8a727c49'
repo, prev, out = (Path(a).expanduser().resolve() for a in sys.argv[1:4])
LANGS = [('en','English',''),('ru','Русский','ru/'),('kk','Қазақша','kk/'),('de','Deutsch','de/'),('es','Español','es/'),('fr','Français','fr/'),('it','Italiano','it/'),('pl','Polski','pl/'),('pt-BR','Português (Brasil)','pt-br/'),('ja','日本語','ja/'),('zh-Hans','简体中文','zh-hans/'),('zh-Hant','繁體中文','zh-hant/')]
COUNT = b'<script type="module" src="/app/count.js"></script>'
def git(*a): return subprocess.run(['git','-C',str(repo),*a],capture_output=True,check=True).stdout
def show(c,p): return git('show',f'{c}:glowrim/{p}')
def one(s,a,b,what):
    assert s.count(a)==1, f'{what}: ожидалось одно место, нашлось {s.count(a)}. Стоп, разобрать руками.'
    return s.replace(a,b)
assert prev.is_dir() and (prev/'site').is_dir() and not out.exists(), 'нет прежнего выпуска или новая папка уже есть'
# 1. прежний выпуск должен быть коммитом OLD плюс вставки перед </head>
changed = git('diff','--name-status',OLD,NEW,'--','glowrim').decode().splitlines()
rows = [(l.split('\t')[0],l.split('\t')[-1][len('glowrim/'):]) for l in changed]
assert all(k in 'AM' for k,_ in rows), 'в наборе есть удаления или переименования'
for p in git('ls-tree','-r','--name-only','-z',OLD,'glowrim').decode().split('\0'): # весь прежний сайт, а не только меняющиеся файлы
    if not p: continue
    p=p[len('glowrim/'):]; f=prev/'site'/p
    assert f.is_file(), f'{p}: нет в прежнем выпуске'
    if not p.endswith('index.html'): assert f.read_bytes()==show(OLD,p), f'{p}: на Mac не та версия, что в {OLD}'
cj=(prev/'site/app/count.js').read_text(); assert 'document.documentElement.lang' in cj, 'count.js берет язык не из html lang, проверить руками'
wt=(prev/'wrangler.toml').read_text(); assert prev.name not in wt and '/Users/' not in wt, 'в wrangler.toml записан путь к прежней папке'
insert = {}
for kind,p in rows:
    f = prev/'site'/p
    if kind=='A': assert not f.exists(), f'{p} уже есть в прежнем выпуске'; continue
    base, mac = show(OLD,p), f.read_bytes()
    if p.endswith('index.html'):
        i = mac.index(COUNT); n = 0
        rest = mac.replace(b'\r\n',b'\n')
        # все, что добавлено на Mac, стоит одним куском перед </head>
        head, tail = base.split(b'</head>'); assert rest.startswith(head) and rest.endswith(b'</head>'+tail), f'{p}: на Mac отличается не только вставкой перед </head>'
        insert[p] = rest[len(head):len(rest)-len(b'</head>'+tail)]
    else: assert mac==base, f'{p}: на Mac не та версия, что в {OLD}'
common = insert['ru/index.html']; assert common.strip()==COUNT, common
assert COUNT in insert['index.html']
# 2. копия и замена: сборка идет в папке .sborka, имя получает только проверенный выпуск
final, out = out, out.with_name(out.name+'.sborka'); assert not out.exists(), f'осталась недособранная {out}, удалить ее и повторить'
shutil.copytree(prev,out,symlinks=True,ignore=shutil.ignore_patterns('.wrangler','.DS_Store'))
for kind,p in rows:
    b = show(NEW,p); f = out/'site'/p; f.parent.mkdir(parents=True,exist_ok=True)
    if p.endswith('index.html'): b = one(b,b'</head>',insert.get(p,common)+b'</head>',p)
    f.write_bytes(b)
# 3. счетчик, заголовки, проверка, llms.txt
def edit(p,fn): f=out/p; f.write_text(fn(f.read_text()))
edit('worker.js',lambda s: one(s,"['en','ru','de','es','ja']",'['+','.join(f"'{c}'" for c,_,_ in LANGS)+']','worker.js'))
edit('test.py',lambda s: one(s,"'/ru/','/de/','/es/','/ja/',",''.join(f"'/{p}'," for _,_,p in LANGS if p),'test.py'))
blk='/ru/\n  Cache-Control: public, max-age=0, must-revalidate, no-transform\n'
def headers(s):
    assert s.count('/ru/\n')==1 and '/ru/*' not in s and s.rstrip().count(blk.rstrip())==1, '_headers записан иначе, поправить руками'
    add=[p for _,_,p in LANGS if p and f'\n/{p}\n' not in s]
    return s.rstrip('\n')+'\n'+''.join('\n'+blk.replace('/ru/','/'+p) for p in add)
edit('site/_headers',headers)
B='https://glowrim.lovelyfriendly.com/'
def llms(s):
    a=f'- [English]({B})\n- [Русский]({B}ru/)\n'
    return one(s,a,''.join(f'- [{n}]({B}{p})\n' for _,n,p in LANGS),'llms.txt')
edit('site/llms.txt',llms)
# 4. сверка: вне списка ничего не изменилось
allowed={'site/'+p for _,p in rows}|{'worker.js','test.py','site/_headers','site/llms.txt'}
skip=lambda f:any(x in ('.wrangler','.DS_Store') for x in f.parts)
A={str(f.relative_to(prev)):f for f in prev.rglob('*') if f.is_file() and not skip(f.relative_to(prev))}; Z={str(f.relative_to(out)):f for f in out.rglob('*') if f.is_file()}
diff={p for p in A.keys()|Z.keys() if p not in A or p not in Z or A[p].read_bytes()!=Z[p].read_bytes()}
assert diff==allowed, diff^allowed
for _,_,p in LANGS:
    t=(out/'site'/p/'index.html').read_bytes(); assert t.count(COUNT)==1 and t.count(b'hreflang="zh-Hant"')>=2, p
for q in ('de','es','ja'): assert (out/'worker.js').read_text().count(f"'{q}'")==1, 'в worker.js есть еще один список языков'
out.rename(final)
print('Собрано:',final,'из коммита',NEW[:7]); print('Измененных и новых файлов:',len(diff),'| файлов в site:',sum(p.startswith('site/') for p in Z)); print('README.md скопирован прежний, его переписать.')
