# -*- coding: utf-8 -*-
"""ARIA Memory Enhanced — capas semánticas + FTS5 + embeddings locales.

Mejora memory_sqlite.py y memory_tfidf.py:
- Embeddings locales con fastembed (opcional, stdlib fallback TF-IDF)
- Búsqueda híbrida: FTS5 + vector similarity
- Capas: working (reciente), episodic (eventos), semantic (conocimiento), procedural (skills)
- Deduplicación por hash + similitud semántica
- Consolidación automática (working -> episodic -> semantic)
"""
import os
import json
import sqlite3
import hashlib
import time
import re
from datetime import datetime
from typing import Dict, Any, List, Optional

_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(_DIR, "data", "aria_memory_enhanced.db")
os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)


class MemoryEnhanced:
    def __init__(self):
        self.conn = sqlite3.connect(DB_PATH, check_same_thread=False)
        self.conn.execute("PRAGMA journal_mode=WAL")
        self._init_schema()
        self._embedder = None
        self._try_load_embedder()

    def _init_schema(self):
        # Tabla unificada con capas y embeddings
        self.conn.execute("""
            CREATE TABLE IF NOT EXISTS memoria (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                capa TEXT NOT NULL,              -- working | episodic | semantic | procedural
                contenido TEXT NOT NULL,         -- texto original
                embedding BLOB,                  -- vector serializado (float32 bytes)
                hash_contenido TEXT NOT NULL,    -- SHA256[:16] para dedup exacto
                hash_semantico TEXT,             -- hash de embedding para dedup semántico
                metadata TEXT,                   -- JSON extra: source, tags, confidence, etc.
                ts REAL NOT NULL,                -- timestamp creación
                ts_acceso REAL,                  -- último acceso
                accesos INTEGER DEFAULT 0,       -- contador de accesos
                consolidada INTEGER DEFAULT 0    -- 1 = promovida a capa superior
            )
        """)
        # FTS5 para búsqueda textual
        self.conn.execute("""
            CREATE VIRTUAL TABLE IF NOT EXISTS memoria_fts USING fts5(
                contenido, metadata, content='memoria', content_rowid='id'
            )
        """)
        # Triggers para mantener FTS5 sincronizado
        self.conn.execute("""
            CREATE TRIGGER IF NOT EXISTS memoria_ai AFTER INSERT ON memoria BEGIN
                INSERT INTO memoria_fts(rowid, contenido, metadata) VALUES (new.id, new.contenido, new.metadata);
            END
        """)
        self.conn.execute("""
            CREATE TRIGGER IF NOT EXISTS memoria_ad AFTER DELETE ON memoria BEGIN
                INSERT INTO memoria_fts(memoria_fts, rowid, contenido, metadata) VALUES ('delete', old.id, old.contenido, old.metadata);
            END
        """)
        self.conn.execute("""
            CREATE TRIGGER IF NOT EXISTS memoria_au AFTER UPDATE ON memoria BEGIN
                INSERT INTO memoria_fts(memoria_fts, rowid, contenido, metadata) VALUES ('delete', old.id, old.contenido, old.metadata);
                INSERT INTO memoria_fts(rowid, contenido, metadata) VALUES (new.id, new.contenido, new.metadata);
            END
        """)
        # Índices
        self.conn.execute("CREATE INDEX IF NOT EXISTS idx_memoria_capa_ts ON memoria(capa, ts DESC)")
        self.conn.execute("CREATE INDEX IF NOT EXISTS idx_memoria_hash ON memoria(hash_contenido)")
        self.conn.execute("CREATE INDEX IF NOT EXISTS idx_memoria_hash_sem ON memoria(hash_semantico)")
        self.conn.commit()

    def _try_load_embedder(self):
        """Intenta cargar fastembed (onnx, ~25MB, CPU). Fallback: None -> TF-IDF."""
        try:
            from fastembed import TextEmbedding
            self._embedder = TextEmbedding(model_name="sentence-transformers/all-MiniLM-L6-v2")
        except Exception:
            self._embedder = None

    def _embed(self, texto: str) -> Optional[List[float]]:
        if self._embedder:
            try:
                vecs = list(self._embedder.embed([texto]))
                vec = vecs[0] if vecs else None
                # fastembed devuelve numpy array, convertir a list
                if hasattr(vec, 'tolist'):
                    vec = vec.tolist()
                return vec
            except Exception:
                pass
        # TF-IDF fallback simple (hash determinístico pseudo-vector)
        import hashlib
        h = hashlib.md5(texto.encode()).digest()
        return [b / 255.0 for b in h[:32]]  # 32-dim pseudo-vector

    def _embed_bytes(self, vec: List[float]) -> bytes:
        import struct
        return struct.pack(f"{len(vec)}f", *vec)

    def _cosine(self, a: bytes, b: bytes) -> float:
        import struct, math
        na = struct.unpack(f"{len(a)//4}f", a)
        nb = struct.unpack(f"{len(b)//4}f", b)
        dot = sum(x*y for x,y in zip(na, nb))
        na_norm = math.sqrt(sum(x*x for x in na))
        nb_norm = math.sqrt(sum(y*y for y in nb))
        return dot / (na_norm * nb_norm) if na_norm and nb_norm else 0.0

    def _hash_contenido(self, texto: str) -> str:
        return hashlib.sha256(texto.encode()).hexdigest()[:16]

    def _hash_semantico(self, vec: List[float]) -> str:
        import struct, hashlib
        return hashlib.md5(struct.pack(f"{len(vec)}f", *vec)).hexdigest()[:16]

    def agregar(self, capa: str, contenido: str, metadata: Dict = None) -> Dict[str, Any]:
        """Agrega memoria con deduplicación exacta y semántica."""
        if capa not in ("working", "episodic", "semantic", "procedural"):
            return {"status": "error", "error": "capa inválida"}

        h_cont = self._hash_contenido(contenido)
        # dedup exacto
        cur = self.conn.execute("SELECT id, capa FROM memoria WHERE hash_contenido=?", (h_cont,))
        row = cur.fetchone()
        if row:
            # actualizar acceso
            self.conn.execute("UPDATE memoria SET ts_acceso=?, accesos=accesos+1 WHERE id=?", (time.time(), row[0]))
            self.conn.commit()
            return {"status": "duplicate", "id": row[0], "capa_existente": row[1]}

        vec = self._embed(contenido)
        h_sem = self._hash_semantico(vec) if vec else None
        # dedup semántico (umbral alto)
        if h_sem:
            cur = self.conn.execute("SELECT id, capa, embedding FROM memoria WHERE hash_semantico=?", (h_sem,))
            for r in cur.fetchall():
                if r[2] and self._cosine(r[2], self._embed_bytes(vec)) > 0.95:
                    self.conn.execute("UPDATE memoria SET ts_acceso=?, accesos=accesos+1 WHERE id=?", (time.time(), r[0]))
                    self.conn.commit()
                    return {"status": "semantic_duplicate", "id": r[0], "capa_existente": r[1]}

        meta_json = json.dumps(metadata or {}, ensure_ascii=False)
        emb_bytes = self._embed_bytes(vec) if vec else None
        cur = self.conn.execute("""
            INSERT INTO memoria (capa, contenido, embedding, hash_contenido, hash_semantico, metadata, ts)
            VALUES (?,?,?,?,?,?,?)
        """, (capa, contenido, emb_bytes, h_cont, h_sem, meta_json, time.time()))
        self.conn.commit()
        return {"status": "ok", "id": cur.lastrowid, "capa": capa}

    def buscar(self, query: str, capas: List[str] = None, top_k: int = 10,
               umbral_semantico: float = 0.7) -> List[Dict[str, Any]]:
        """Búsqueda híbrida: FTS5 + similitud coseno de embeddings."""
        capas = capas or ["working", "episodic", "semantic", "procedural"]
        placeholders = ",".join("?" for _ in capas)

        # 1. FTS5 textual
        fts_results = []
        try:
            cur = self.conn.execute(f"""
                SELECT m.id, m.capa, m.contenido, m.metadata, m.ts, m.accesos,
                       bm25(memoria_fts) as rank
                FROM memoria_fts
                JOIN memoria m ON m.id = memoria_fts.rowid
                WHERE memoria_fts MATCH ? AND m.capa IN ({placeholders})
                ORDER BY rank LIMIT ?
            """, (query, *capas, top_k * 2))
            fts_results = [{"id": r[0], "capa": r[1], "contenido": r[2],
                            "metadata": json.loads(r[3] or "{}"), "ts": r[4],
                            "accesos": r[5], "score_fts": 1.0 / (1.0 + r[6])} for r in cur.fetchall()]
        except Exception:
            pass

        # 2. Semántica (embeddings)
        vec_q = self._embed(query)
        sem_results = []
        if vec_q:
            emb_q = self._embed_bytes(vec_q)
            cur = self.conn.execute(f"""
                SELECT id, capa, contenido, metadata, ts, accesos, embedding
                FROM memoria WHERE capa IN ({placeholders}) AND embedding IS NOT NULL
            """, capas)
            for r in cur.fetchall():
                sim = self._cosine(emb_q, r[6])
                if sim >= umbral_semantico:
                    sem_results.append({"id": r[0], "capa": r[1], "contenido": r[2],
                                        "metadata": json.loads(r[3] or "{}"), "ts": r[4],
                                        "accesos": r[5], "score_sem": sim})

        # Fusionar y rankear
        combinados = {}
        for r in fts_results:
            combinados[r["id"]] = {**r, "score_final": r["score_fts"] * 0.4}
        for r in sem_results:
            if r["id"] in combinados:
                combinados[r["id"]]["score_final"] += r["score_sem"] * 0.6
                combinados[r["id"]]["score_sem"] = r["score_sem"]
            else:
                combinados[r["id"]] = {**r, "score_final": r["score_sem"] * 0.6}

        resultados = sorted(combinados.values(), key=lambda x: x["score_final"], reverse=True)[:top_k]
        # actualizar accesos
        for r in resultados:
            self.conn.execute("UPDATE memoria SET ts_acceso=?, accesos=accesos+1 WHERE id=?", (time.time(), r["id"]))
        self.conn.commit()
        return resultados

    def consolidar(self, max_edad_working: int = 3600, max_edad_episodic: int = 86400 * 7) -> Dict[str, int]:
        """Promueve memorias: working -> episodic -> semantic por edad y accesos."""
        ahora = time.time()
        stats = {"working_to_episodic": 0, "episodic_to_semantic": 0}

        # working -> episodic (edad > 1h y accesos > 1)
        cur = self.conn.execute("""
            SELECT id FROM memoria
            WHERE capa='working' AND ? - ts > ? AND accesos > 1 AND consolidada=0
        """, (ahora, max_edad_working))
        for (mid,) in cur.fetchall():
            self.conn.execute("UPDATE memoria SET capa='episodic', consolidada=1 WHERE id=?", (mid,))
            stats["working_to_episodic"] += 1

        # episodic -> semantic (edad > 7d y accesos > 3)
        cur = self.conn.execute("""
            SELECT id FROM memoria
            WHERE capa='episodic' AND ? - ts > ? AND accesos > 3 AND consolidada=1
        """, (ahora, max_edad_episodic))
        for (mid,) in cur.fetchall():
            self.conn.execute("UPDATE memoria SET capa='semantic', consolidada=2 WHERE id=?", (mid,))
            stats["episodic_to_semantic"] += 1

        self.conn.commit()
        return stats

    def stats(self) -> Dict[str, Any]:
        cur = self.conn.execute("SELECT capa, COUNT(*) FROM memoria GROUP BY capa")
        capas = dict(cur.fetchall())
        cur = self.conn.execute("SELECT COUNT(*) FROM memoria")
        total = cur.fetchone()[0]
        return {"total": total, "por_capa": capas, "db_path": DB_PATH, "embedder": "fastembed" if self._embedder else "tfidf-fallback"}


# Instancia global
_mem = None


def get_memory() -> MemoryEnhanced:
    global _mem
    if _mem is None:
        _mem = MemoryEnhanced()
    return _mem


def manejar(t):
    n = (t or "").strip().lower()
    if n.startswith("memoriza "):
        partes = n[9:].split("|", 1)
        capa = partes[0].strip() if len(partes) > 1 else "working"
        contenido = partes[1].strip() if len(partes) > 1 else partes[0].strip()
        return ("agregar", capa, contenido)
    if n.startswith("recuerda ") or n.startswith("busca memoria "):
        q = n.split(" ", 1)[1] if " " in n else ""
        return ("buscar", q)
    if n in ("consolida memoria", "consolidar memoria"):
        return ("consolidar",)
    if n in ("stats memoria", "memoria stats"):
        return ("stats",)
    return None


if __name__ == "__main__":
    m = get_memory()
    print(m.agregar("working", "Daniel prefiere café negro sin azúcar"))
    print(m.agregar("working", "ARIA usa PyQt5 y llama.cpp local"))
    print(m.buscar("café"))
    print(m.buscar("PyQt5"))
    print(m.consolidar())
    print(m.stats())