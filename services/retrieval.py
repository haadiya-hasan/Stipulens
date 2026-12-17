"""Local lexical retrieval, no external embedding calls."""
import re, math
from collections import Counter
from functools import lru_cache
STOP=set('the a an of to in is are this that it and or for on with be as my me can what how does do i you your'.split())
FOCUS={'charges':'fee fees price pricing payment subscription renewal charge charges cost tax refund billing','privacy':'privacy data personal information collect share retention deletion consent','rental':'rent rental landlord tenant deposit lease repair eviction','cancellation':'cancel cancellation terminate termination refund renewal notice','verify':'source authority publisher date governing law','legal':'rights liability dispute complaint court law remedy indemnity'}
def words(s): return [w for w in re.findall(r'\w+',s.lower()) if w not in STOP]
@lru_cache(maxsize=4)
def index(doc):
    chunks=[]; start=0
    while start<len(doc):
        end=min(len(doc),start+2200)
        if end<len(doc):
            cut=doc.rfind('\n',start+1200,end)
            if cut>start: end=cut
        chunks.append(doc[start:end]); start=max(start+1,end-200) if end<len(doc) else end
    counts=[Counter(words(c)) for c in chunks]; df=Counter(w for c in counts for w in c)
    return chunks,counts,df

def retrieve(doc,q,mode,limit=3):
    chunks,counts,df=index(doc); terms=Counter(words(q+' '+FOCUS.get(mode,'')))
    scores=[sum(min(n,2)*math.log(1+(len(chunks)+1)/(df[w]+1))*c[w]/(c[w]+1) for w,n in terms.items() if c[w]) for c in counts]
    ids=sorted(sorted(range(len(chunks)),key=lambda i:scores[i],reverse=True)[:limit]); return '\n\n'.join(f'[Document section {i+1}]\n{chunks[i]}' for i in ids)
