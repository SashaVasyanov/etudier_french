"""Frequency ranks of the course words -> public/data/word_rank_{fr,ja}.json.

Run after adding words: python3 scripts/build_word_ranks.py
Needs: pip install "wordfreq[mecab]" simplemma ipadic

Each word gets [place in the list, share of everyday text in millionths]. All
forms of a word count for it (suis, est -> etre), and every form counts once.
The hand-set places bring greetings, numbers and the first phrases to the first weeks;
the "frequency" label of the word (high/mid/low) keeps homographs in bounds.
"""
import collections
import json
import os
import re
import subprocess

import ipadic
import MeCab
import simplemma
import wordfreq as wf

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
R = os.path.join(ROOT, 'public', 'data') + os.sep

MANUAL = {'bonjour':1,'merci':4,'oui':5,'non':6,'salut':9,'au revoir':12,"s'il vous plaît":14,'pardon':22,"d'accord":24,'ça va':18,'comment ça va':34,"s'appeler":40,'bonsoir':45,'à bientôt':60,'je ne sais pas':55,'il y a':35,'bonne nuit':80,"excusez-moi":50,'à demain':95,'bonne journée':110,'bien sûr':75,'je comprends':90,'parce que':70,"aujourd'hui":85,'tout le monde':190,'il faut':100,'pas du tout':210,'par exemple':260,'à la maison':150,'en retard':300,'en fait':250,'bon appétit':200,'avoir besoin de':180,'avoir envie de':240,'à droite':170,'à gauche':171,'tout de suite':220}
MJ = {'こんにちは':1,'ありがとう':3,'はい':4,'いいえ':6,'すみません':8,'お願いします':12,'おはようございます':15,'私':5,'これ':10,'ください':20,'下さい':20,'さようなら':30,'こんばんは':35,'はじめまして':28,'ごめんなさい':32,'おやすみなさい':60,'いただきます':80,'ごちそうさまでした':120,'する':9,'ある':13,'居る':14,'行く':16,'来る':18,'見る':21,'食べる':22,'飲む':26,'言う':19,'水':40,'いい':17,'大きい':50,'小さい':52,'日本語':45,'分かる':24,'何':7,'一':62,'二':63,'三':64,'だから':58,'あの':70,'その':42,'この':25,'それ':23,'思う':48,'ああ':260,'さあ':300,'あなた':44}

# Counting, days, family and other first words of any beginner course: written
# text has few of them, so their place is never later than this.
BASIC_PLACE = 330
BASIC = set('''deux trois quatre cinq six sept huit neuf dix lundi mardi mercredi jeudi vendredi samedi dimanche matin soir nuit
mère père frère sœur enfant chat chien eau pain café lait rouge noir blanc bleu vert content fatigué manger boire dormir lire écrire maison école
四 五 六 七 八 九 十 月曜日 火曜日 水曜日 木曜日 金曜日 土曜日 日曜日 朝 昼 夜 母 父 兄 姉 弟 妹 子供 犬 猫 魚 肉 ご飯 パン お茶 赤い 白い 黒い 青い 寝る 起きる 読む 書く 駅 学校'''.split())

# The words exactly as the app loads them, corrections and packs included.
dump = json.loads(subprocess.run(['node', 'scripts/dump-course-words.mjs'], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
lab = {}
jl = {}
for word in dump:
    if word['language'] == 'french':
        lab.setdefault(word['original'].lower().replace('’', "'"), word['frequency'])
    else:
        jl.setdefault(word['original'], {'o': word['original'], 'tr': f"[{word['reading']} · x]", 'f': word['frequency']})

words=set(lab)
D=wf.get_frequency_dict('fr','best')
EL={'l':'le','j':'je','n':'pas','ne':'pas','d':'de','qu':'que','s':'se','m':'me','t':'te','c':'ce','aux':'à','au':'à','du':'de','sa':'son','ses':'son','cette':'ce','ces':'ce','ma':'mon','mes':'mon','ta':'ton','tes':'ton','plaît':'plaire','ouais':'oui','eu':'avoir','été':'être'}
for k,v in {'être':'suis es est sommes êtes sont était étais étaient étions étiez sera serai seras seront serait soit sois','avoir':'ai as a ont avez avons avait avais avaient aura aurai auras aurait ait','aller':'vais va vas allons allez vont ira irai','faire':'fait fais font faites faisait fera','pouvoir':'peux peut pouvez pouvons peuvent pu pourrait pourrais pourra','vouloir':'veux veut voulez voulons veulent voulu voudrais voulais','savoir':'sais sait savez savons savent su','dire':'dis dit dites disent','voir':'vois voit voyez voient vu','venir':'viens vient venez viennent venu','falloir':'faut fallait faudra','devoir':'dois doit devez devons doivent dû','boire':'bois boit','sentir':'sens sent','prendre':'prends prend prenez prennent pris','mettre':'mets met mis','croire':'crois croit croyez'}.items():
    for x in v.split(): EL.setdefault(x,k)
# Words the course teaches as part of a phrase: abord -> d'abord, marie -> se marier.
for x,k in {'abord':"d'abord",'lors':'lors de','afin':'afin de','auprès':'auprès de','propos':'à propos de','quant':'quant à','travers':'à travers','outre':'en outre','tandis':'tandis que','grâce':'grâce à','jusqu':"jusqu'à","jusqu'au":"jusqu'à",'jusque':"jusqu'à",'quelque':'quelques'}.items(): EL.setdefault(x,k)
REFLEXIVE={re.sub("^(se |s')",'',w):w for w in words if re.match("se |s'",w)}
share=collections.Counter(); total=sum(D.values())
for s,c in D.items():
    if s in EL and EL[s] in words: t=EL[s]
    elif s in words: t=s
    else:
        t=None
        if c>1e-7:
            l=simplemma.lemmatize(s,lang='fr').lower(); t=l if l in words else REFLEXIVE[l] if l in REFLEXIVE else (s[:-1] if s.endswith('s') and s[:-1] in words else None)
    if t: share[t]+=c
raw={w:i+1 for i,(w,_) in enumerate(share.most_common())}
def rk(r,f,ce,fl): return min(max(r,fl.get(f,0)),ce.get(f,99999))
def basic(word, r, *bounds): return min(rk(r, *bounds), BASIC_PLACE) if word in BASIC else rk(r, *bounds)
fr={}
for k,f in lab.items():
    r=MANUAL.get(k) or basic(k, raw.get(k) or {'high':500,'mid':1000,'low':1800}.get(f,1300),f,{'high':1400},{'mid':450,'low':1300})
    fr[k]=[r,round(share.get(k,0)/total*1e6)]
# Japanese
tag=MeCab.Tagger(ipadic.MECAB_ARGS)
DJ=wf.get_frequency_dict('ja','best')
hira=lambda s:''.join(chr(ord(c)-0x60) if 'ァ'<=c<='ヶ' else c for c in s)
byread=collections.defaultdict(list)
for o,w in jl.items(): byread[hira(w['tr'].strip('[]').split(' ·')[0])].append(o)
SJ=collections.Counter(); content=0
SKIP=('助詞','助動詞','記号','フィラー')
KANA={'する':'する','ある':'ある','いる':'居る','いい':'いい','よい':'いい','ない':'ない','できる':'出来る','くださる':'下さい','わかる':'分かる','すいません':'すみません'}
for s,c in DJ.items():
    if c<1e-6: continue
    n=tag.parseToNode(s); feats=[]
    while n:
        if n.surface: feats.append((n.surface,n.feature.split(',')))
        n=n.next
    if not feats: continue
    f=feats[0][1]; base=f[6] if len(f)>6 and f[6]!='*' else feats[0][0]
    single=len(feats)==1
    if single and (f[0] in SKIP or (f[0]=='名詞' and f[1]=='数' and s.isdigit()) or s.isascii() or (f[0]=='動詞' and f[1] in('接尾',) ) or (f[1]=='接尾' and s not in jl) or len(s)==1 and re.match('[ぁ-んァ-ヶー]',s)): continue
    if s.isascii() or s.replace('.','').isdigit(): continue
    content+=c
    t=None
    if s in jl: t=s
    elif single and base in jl: t=base
    elif single and base in KANA and KANA[base] in jl: t=KANA[base]
    elif s+'する' in jl: t=s+'する'
    elif single and re.fullmatch('[ぁ-ん]+',base) and len(base)>1 and len(byread.get(base,[]))==1: t=byread[base][0]
    if t: SJ[t]+=c
rawj={w:i+1 for i,(w,_) in enumerate(SJ.most_common())}
ja={}
for o,w in jl.items():
    f=w['f']; r=MJ.get(o) or basic(o, rawj.get(o) or {'high':450,'mid':900,'low':1500}.get(f,1000),f,{'high':1400},{'mid':350,'low':1100})
    ja[o]=[r,round(SJ.get(o,0)/content*1e6)]
for n,d in(('fr',fr),('ja',ja)):
    json.dump(dict(sorted(d.items(),key=lambda x:x[1][0])),open(R+f'word_rank_{n}.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
    s=sorted(d.items(),key=lambda x:x[1][0]); print(n,len(d),'share %.1f%%'%(sum(x[1] for x in d.values())/1e4),' '.join(f'{w}' for w,_ in s[:130]))
