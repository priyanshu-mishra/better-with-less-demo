"""Synthetic merchant-resolution experiment. Not a reproduction of Chase results.
Run: pip install scikit-learn numpy; python demo_baseline.py
"""
import csv, random, re, time
from pathlib import Path
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
SEED=42
rng=random.Random(SEED)
OUT=Path(__file__).parent
PREFIX=['SQ * ','TST* ','POS ','CARD ','']
ROOTS=['Maple','Harbor','Summit','Cedar','Willow','River','Orchid','North','Blue','Silver','Pine','Metro','Amber','Oak','Bright','Urban','Golden','Green','Stone','Clear']
TYPES=['Cafe','Market','Pharmacy','Express','Books','Travel']
ZIPS=['10001','20002','30003','40004','50005','60006','70007','80008']
merchants=[]
for i,root in enumerate(ROOTS):
 for typ in TYPES:
  name=f'{root} {typ}'
  merchants.append({'id':f'M{i*6+TYPES.index(typ):03d}','name':name,'zip':ZIPS[(i+TYPES.index(typ))%len(ZIPS)]})
# Unseen merchants are held out by identity before generating training examples.
ids=list(range(len(merchants)));rng.shuffle(ids);train_ids=set(ids[:96]);test_ids=set(ids[96:])
def noisy(name,mode):
 words=name.upper().split()
 if mode==0: core=' '.join(words)
 elif mode==1: core=' '.join(w[:max(2,len(w)//2)] for w in words)
 elif mode==2: core=' '.join(re.sub('[AEIOU]','',w) or w for w in words)
 else: core=''.join(words)
 suffix=''.join(rng.choices('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',k=5))
 return rng.choice(PREFIX)+core+' '+suffix
train=[];test=[]
for i,m in enumerate(merchants):
 for j in range(12):
  record={'raw':noisy(m['name'],j%4),'merchant_id':m['id'],'name':m['name'],'zip':m['zip'],'split':'train' if i in train_ids and j<8 else ('seen_test' if i in train_ids else 'unseen_test')}
  (train if record['split']=='train' else test).append(record)
# Char n-gram retrieval index uses canonical names only, and is not supervised-trained on held-out descriptors.
vectorizer=TfidfVectorizer(analyzer='char',ngram_range=(2,4),lowercase=True)
mat=vectorizer.fit_transform([m['name'] for m in merchants])
index={m['id']:i for i,m in enumerate(merchants)}
def retrieve(raw,zip_code,filter_zip=True):
 cand=[i for i,m in enumerate(merchants) if not filter_zip or m['zip']==zip_code]
 if not cand:return None,0
 vec=vectorizer.transform([raw]);scores=cosine_similarity(vec,mat[cand]).ravel()
 best=int(np.argmax(scores));return merchants[cand[best]]['id'],float(scores[best])
def rule(raw,zip_code):
 text=re.sub(r'[^A-Z ]',' ',raw.upper());text=' '.join(text.split())
 for m in merchants:
  if m['zip']==zip_code and m['name'].upper() in text:return m['id']
 return None
rows=[]
for rec in test:
 for method in ('rule','char_tfidf','char_tfidf_nozip'):
  start=time.perf_counter()
  if method=='rule':pred=rule(rec['raw'],rec['zip']);score=float(pred is not None)
  else:pred,score=retrieve(rec['raw'],rec['zip'],method!='char_tfidf_nozip')
  latency=(time.perf_counter()-start)*1000
  rows.append({**rec,'method':method,'predicted_id':pred or '', 'correct':int(pred==rec['merchant_id']),'score':round(score,5),'latency_ms':round(latency,4)})
with open(OUT/'synthetic_results.csv','w',newline='') as f:
 writer=csv.DictWriter(f,fieldnames=rows[0].keys());writer.writeheader();writer.writerows(rows)
print('SYNTHETIC CLASSROOM EXPERIMENT - NOT PAPER RESULTS')
print('Merchant identities: 96 train / 24 unseen test; descriptor tests:',len(test))
for method in ('rule','char_tfidf','char_tfidf_nozip'):
 for split in ('seen_test','unseen_test'):
  r=[x for x in rows if x['method']==method and x['split']==split]
  print(f'{method:20} {split:12} n={len(r):4} accuracy={sum(x["correct"] for x in r)/len(r):.3f} mean_latency_ms={np.mean([x["latency_ms"] for x in r]):.3f}')
print('CSV:',OUT/'synthetic_results.csv')
