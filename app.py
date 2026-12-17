import os
from pathlib import Path
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
load_dotenv(Path(__file__).resolve().parent / ".env", override=True)
from services.decoder import respond
from services.document_service import extract
app=Flask(__name__)
from services.dashboard import bp, event
import time
app.register_blueprint(bp)
@app.before_request
def dashboard_start():
    from flask import g
    g.started=time.monotonic()
@app.after_request
def dashboard_track(response):
    from flask import g
    if request.path in ("/api/chat", "/api/upload"):
        try:
            d=request.get_json(silent=True) or {} if request.is_json else {}
            event("chat" if request.path.endswith("chat") else "upload",response.status_code,time.monotonic()-g.started,mode=str(d.get("mode","")),chars=len(d.get("document", "")) if isinstance(d.get("document"),str) else 0)
        except Exception: app.logger.exception("Dashboard tracking failed")
    return response
# Local application: no fixed upload size cap.
app.config['MAX_CONTENT_LENGTH']=None
@app.get('/')
def home(): return render_template('index.html')
@app.errorhandler(413)
def too_large(e): return jsonify(error='Request rejected as too large by the server.'),413
@app.post('/api/upload')
def upload():
    try:
        if 'file' not in request.files: raise ValueError('Choose a file.')
        return jsonify(text=extract(request.files['file']))
    except ValueError as e: return jsonify(error=str(e)),400
    except Exception:
        app.logger.exception('Document extraction failed')
        return jsonify(error='Unable to extract this document. Check its format.'),400
@app.post('/api/chat')
def chat():
    d=request.get_json(silent=True)
    if not isinstance(d,dict): return jsonify(error='Invalid request.'),400
    doc,q,mode,region=[d.get(k,'') for k in ('document','question','mode','region')]
    h=d.get('history',[])
    if not all(isinstance(x,str) for x in (doc,q,mode,region)) or not q.strip() or len(q)>4000 or len(region)>100 or len(mode)>50 or not isinstance(h,list): return jsonify(error='Invalid input or length limit exceeded.'),400
    if any(not isinstance(m,dict) or m.get('role') not in ('user','assistant') or not isinstance(m.get('content'),str) for m in h): return jsonify(error='Invalid history.'),400
    h=[{'role':m['role'],'content':m['content'][:6000]} for m in h[-12:]]
    try: return jsonify(respond(doc,q,mode,h,d.get('live') is True,region,d.get('intelligence','balanced')))
    except ValueError as e: return jsonify(error=str(e)),400
    except Exception:
        app.logger.exception('Chat request failed')
        return jsonify(error='AI request failed. Check Groq credentials, model availability, connection and usage limits.'),502
if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.getenv("PORT", 5003)),
        debug=False
    )
