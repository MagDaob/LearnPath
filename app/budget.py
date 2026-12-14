"""Shared per-user local estimate, in millionths of a yuan."""
from pathlib import Path
from contextlib import closing,contextmanager
import sqlite3,os
CAP=5_000_000
HOLD=70_000
class BudgetError(Exception):pass
class Ledger:
    def __init__(self,path=None):
        self.path=path or Path(os.getenv('LOCALAPPDATA') or Path.home())/'LearnPath'/'requests.sqlite3'
    @contextmanager
    def db(self):
        try:
            self.path.parent.mkdir(parents=True,exist_ok=True)
            with closing(sqlite3.connect(self.path,timeout=5)) as conn,conn:
                conn.execute('BEGIN IMMEDIATE')
                conn.execute('CREATE TABLE IF NOT EXISTS calls(id INTEGER PRIMARY KEY, cost INTEGER NOT NULL, pending INTEGER NOT NULL)')
                yield conn
        except (OSError,sqlite3.Error) as e:
            raise BudgetError('无法更新本地预算记录，请检查磁盘空间和权限。') from e
    def reserve(self):
        with self.db() as db:
            if self.total(db)+HOLD>CAP:raise BudgetError('本机估算预算不足，已阻止请求。可继续使用本地讲义。')
            return db.execute('INSERT INTO calls(cost,pending) VALUES (?,1)',(HOLD,)).lastrowid
    def total(self,db):
        return db.execute('SELECT COALESCE(SUM(cost),0) FROM calls').fetchone()[0]
    def status(self):
        with self.db() as db:
            return dict(left=max(0,CAP-self.total(db)),pending=db.execute('SELECT COUNT(*) FROM calls WHERE pending=1').fetchone()[0])
    def settle(self,row,usage):
        inp,out,n=(usage.get(k) for k in ('prompt_tokens','completion_tokens','total_tokens'))
        if not all(type(v) is int and v>=0 for v in (inp,out,n)) or inp+out!=n or not inp:return
        with self.db() as db:
            db.execute('UPDATE calls SET cost=?,pending=0 WHERE id=? AND pending=1',(2*inp+8*out,row))

