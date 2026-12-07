"""Aula SINTÉTICA para teste e demo. Nunca apresentar como dado real.

Duas passagens por uma placa PARE:
  - t=40..46: chega a 11,2 km/h no mínimo, "rolou" a placa  -> deve gerar falta
  - t=90..96: para de verdade (0 km/h)                      -> não gera falta
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from .contracts import objs_to_json


def _placa(tid: int, t: float, t0: float, t1: float, conf: float = 0.85) -> dict:
    k = (t - t0) / (t1 - t0)            # 0 -> 1: a placa cresce conforme o carro chega
    w = 30 + 150 * k ** 2
    cx, cy = 900, 300
    return {"id": tid, "cls": "stop_sign", "conf": conf,
            "x1": cx - w / 2, "y1": cy - w / 2, "x2": cx + w / 2, "y2": cy + w / 2}


def build(duracao_s: float = 120.0, hz: int = 10) -> pd.DataFrame:
    ts = np.round(np.arange(0, duracao_s, 1 / hz), 2)
    speed = np.full(len(ts), 38.0)
    rows = []
    for i, t in enumerate(ts):
        objs = []
        # passagem 1: reduz até 11.2 e volta a acelerar
        if 40 <= t <= 46:
            k = (t - 40) / 6
            speed[i] = 11.2 + abs(k - 0.5) * 40 if 0 < k < 1 else 38
            objs.append(_placa(7, t, 40, 46))
        # passagem 2: para de verdade
        if 90 <= t <= 96:
            k = (t - 90) / 6
            speed[i] = max(0.0, 38 * abs(k - 0.5) * 2 - 6) if 0 < k < 1 else 38
            objs.append(_placa(9, t, 90, 96))
        rows.append({"t": float(t), "speed_kmh": float(speed[i]),
                     "ego_moving": bool(speed[i] > 3), "light_state": "NONE",
                     "objs": objs_to_json(objs)})
    return pd.DataFrame(rows)
