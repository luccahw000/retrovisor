"""Os dois contratos do sistema: Signals (tabela) e Event (JSON).

Mudar algo aqui exige ADR. É o que não pode mudar entre demo e MVP.
"""
from __future__ import annotations

import json
from typing import Literal

import pandas as pd
from pydantic import BaseModel, Field

SCHEMA_VERSION = 1

# Colunas da tabela Signals (10 Hz, uma linha por instante).
SIGNAL_COLUMNS = [
    "t",             # s, relógio da câmera da rua
    "speed_kmh",     # float, NaN se não há GPS
    "ego_moving",    # bool (GPS > 3 km/h, ou fluxo óptico quando não há GPS)
    "light_state",   # RED | GREEN | YELLOW | NONE (semáforo mais relevante)
    "objs",          # JSON: [{id, cls, conf, x1, y1, x2, y2}]
]


class Event(BaseModel):
    id: str
    type: str
    categoria: Literal["eliminatoria", "grave", "media", "leve", "info"]
    t: tuple[float, float]
    confianca: float = Field(ge=0, le=1)
    evidencia: dict
    clipe: str | None = None
    revisao: Literal["pendente", "confirmada", "descartada"] = "pendente"


def objs_to_json(objs: list[dict]) -> str:
    return json.dumps(objs, separators=(",", ":"))


def read_signals(path) -> pd.DataFrame:
    df = pd.read_parquet(path)
    missing = set(SIGNAL_COLUMNS) - set(df.columns)
    if missing:
        raise ValueError(f"signals sem colunas: {sorted(missing)}")
    return df


def tracks(df: pd.DataFrame, cls: str, conf_min: float = 0.0) -> dict[int, list[dict]]:
    """Agrupa as observações de uma classe por track id, em ordem de tempo."""
    out: dict[int, list[dict]] = {}
    for t, raw in zip(df["t"], df["objs"]):
        for o in json.loads(raw):
            if o["cls"] == cls and o["conf"] >= conf_min:
                out.setdefault(o["id"], []).append({"t": float(t), **o})
    return out
