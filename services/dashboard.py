import sqlite3, time, os
from pathlib import Path
from flask import Blueprint, jsonify, render_template, request
bp=Blueprint('dashboard',__name__)
DB=Path(__file__).resolve().parents[1]/'dashboard.sqlite3'
def connect():
    c=sqlite3.connect(DB,timeout=10); c.row_factory=sqlite3.Row
    c.execute('CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, ts REAL, kind TEXT, status INTEGER, seconds REAL, model TEXT, input_tokens INTEGER, output_tokens INTEGER, mode TEXT, chars INTEGER)')
    c.execute('CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY, ts REAL, title TEXT, mode TEXT, answer TEXT, chars INTEGER)')
    return c
def event(kind,status,seconds=0,model='',input_tokens=None,output_tokens=None,mode='',chars=0):
    with connect() as c: c.execute('INSERT INTO events(ts,kind,status,seconds,model,input_tokens,output_tokens,mode,chars) VALUES(?,?,?,?,?,?,?,?,?)',(time.time(),kind,status,seconds,model,input_tokens,output_tokens,mode,chars))
@bp.get('/dashboard')
def page(): return render_template('dashboard.html')
@bp.get('/api/dashboard')
def data():
    with connect() as c:
        return jsonify(events=[dict(r) for r in c.execute('SELECT * FROM events ORDER BY id DESC LIMIT 500')],reports=[dict(r) for r in c.execute('SELECT * FROM reports ORDER BY id DESC')])
@bp.post('/api/dashboard/reports')
def save_report():
    d=request.get_json(silent=True) or {}
    if not all(isinstance(d.get(k),str) for k in ('title','mode','answer')) or not d['answer'].strip(): return jsonify(error='Invalid report'),400
    with connect() as c: c.execute('INSERT INTO reports(ts,title,mode,answer,chars) VALUES(?,?,?,?,?)',(time.time(),d['title'][:200],d['mode'][:50],d['answer'],int(d.get('chars',0))))
    return jsonify(ok=True)
@bp.delete('/api/dashboard/reports/<int:id>')
def delete_report(id):
    with connect() as c: c.execute('DELETE FROM reports WHERE id=?',(id,))
    return jsonify(ok=True)
