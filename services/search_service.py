import os, requests
from urllib.parse import urlparse

def search(query):
    key=os.getenv('TAVILY_API_KEY')
    if not key: return [], 'Web search is not configured.'
    try:
        r=requests.post('https://api.tavily.com/search',json={'api_key':key,'query':query[:400],'max_results':5,'search_depth':'basic'},timeout=20); r.raise_for_status()
        sources=[]
        for item in r.json().get('results',[]):
            url=item.get('url','')
            if urlparse(url).scheme in ('http','https') and urlparse(url).netloc:
                sources.append({'title':str(item.get('title','Source'))[:300],'url':url,'content':str(item.get('content',''))[:1800],'status':'Search result · not independently verified'})
        return sources, 'Search results retrieved; snippets may be incomplete.' if sources else 'No search results found.'
    except requests.RequestException: return [], 'Web search failed; live information is unavailable.'
