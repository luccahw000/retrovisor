"""Regras: funções puras  Signals -> list[Event].

Nenhuma regra abre vídeo. Trocar o modelo de visão não mexe aqui;
mexer aqui não reprocessa vídeo (é o `rv replay`).
"""
from __future__ import annotations

from typing import Callable

import numpy as np
import pandas as pd

from .contracts import Event, tracks

# Limiares iniciais. Ajustar com `rv replay --set chave=valor`.
DEFAULTS = {
    "parado_kmh": 3.0,        # abaixo disto o carro conta como parado
    "pare_conf_min": 0.6,
    "pare_cresce": 2.0,       # bbox da placa precisa crescer 2x (carro chegou perto)
    "pare_janela_s": 3.0,     # olha até 3 s depois de a placa sair de vista
    "ped_s": 0.5,             # pessoa no corredor à frente por mais de 0,5 s
    "ped_conf_min": 0.5,
    "vermelho_s": 1.0,
    "olhar_s": 2.0,           # cabeça fora da frente por mais de 2 s
    "olhos_s": 1.0,           # olhos fechados por mais de 1 s
}

RULES: dict[str, Callable] = {}


def rule(name: str):
    def deco(fn):
        RULES[name] = fn
        return fn
    return deco


def _area(o: dict) -> float:
    return max(0.0, o["x2"] - o["x1"]) * max(0.0, o["y2"] - o["y1"])


def _em_corredor(o: dict, w: int = 1280, h: int = 720) -> bool:
    """Pessoa/objeto na faixa central à frente do carro (heurística v0)."""
    cx = (o["x1"] + o["x2"]) / 2
    return 0.30 * w < cx < 0.70 * w and o["y2"] > 0.55 * h


@rule("stop_sign")
def stop_sign(df: pd.DataFrame, cfg: dict) -> list[Event]:
    """Viu a placa PARE, chegou perto e nunca parou. Precisa de GPS."""
    if df["speed_kmh"].isna().all():
        return []  # sem GPS não há como julgar: não inventa
    out: list[Event] = []
    for tid, obs in tracks(df, "stop_sign", cfg["pare_conf_min"]).items():
        if len(obs) < 3:
            continue
        a0, a1 = _area(obs[0]), _area(obs[-1])
        if a0 <= 0 or a1 / a0 < cfg["pare_cresce"]:
            continue  # placa nunca chegou perto: não era a nossa
        t0, t1 = obs[0]["t"], obs[-1]["t"] + cfg["pare_janela_s"]
        janela = df[(df["t"] >= t0) & (df["t"] <= t1)]
        vmin = float(janela["speed_kmh"].min())
        if vmin > cfg["parado_kmh"]:
            conf = float(np.mean([o["conf"] for o in obs]))
            out.append(Event(
                id="", type="stop_sign", categoria="eliminatoria",
                t=(t0, t1), confianca=round(conf, 2),
                evidencia={"speed_min_kmh": round(vmin, 1),
                           "limiar_parado_kmh": cfg["parado_kmh"],
                           "track": tid},
            ))
    return out


@rule("pedestrian_in_path")
def pedestrian_in_path(df: pd.DataFrame, cfg: dict) -> list[Event]:
    """Pessoa no corredor à frente com o carro em movimento. Só vídeo."""
    out: list[Event] = []
    for tid, obs in tracks(df, "person", cfg["ped_conf_min"]).items():
        movendo = df.set_index("t")["ego_moving"]
        dentro = [o for o in obs if _em_corredor(o) and bool(movendo.get(o["t"], False))]
        if len(dentro) < 2:
            continue
        dur = dentro[-1]["t"] - dentro[0]["t"]
        if dur >= cfg["ped_s"]:
            out.append(Event(
                id="", type="pedestrian_in_path", categoria="grave",
                t=(dentro[0]["t"], dentro[-1]["t"]),
                confianca=round(float(np.mean([o["conf"] for o in dentro])), 2),
                evidencia={"duracao_s": round(dur, 1), "track": tid},
            ))
    return out


@rule("red_light")
def red_light(df: pd.DataFrame, cfg: dict) -> list[Event]:
    """Semáforo vermelho à frente por > 1 s e carro em movimento. Só vídeo, v0."""
    d = df[(df["light_state"] == "RED") & (df["ego_moving"])]
    if d.empty:
        return []
    out: list[Event] = []
    ts = d["t"].to_numpy()
    ini = ts[0]
    prev = ts[0]
    for t in list(ts[1:]) + [None]:
        if t is None or t - prev > 0.35:
            if prev - ini >= cfg["vermelho_s"]:
                out.append(Event(
                    id="", type="red_light", categoria="eliminatoria",
                    t=(float(ini), float(prev)), confianca=0.5,
                    evidencia={"duracao_s": round(float(prev - ini), 1),
                               "obs": "vermelho + carro em movimento; sem linha de retenção"},
                ))
            if t is not None:
                ini = t
        if t is not None:
            prev = t
    return out


def _trechos(df: pd.DataFrame, cond: pd.Series, min_s: float, gap_s: float = 0.35):
    """Trechos contínuos de tempo em que `cond` é verdadeira por pelo menos `min_s`."""
    ts = df.loc[cond, "t"].to_numpy()
    if len(ts) == 0:
        return
    ini = prev = ts[0]
    for t in list(ts[1:]) + [None]:
        if t is None or t - prev > gap_s:
            if prev - ini >= min_s:
                yield float(ini), float(prev)
            if t is not None:
                ini = t
        if t is not None:
            prev = t


@rule("gaze_off_road")
def gaze_off_road(df: pd.DataFrame, cfg: dict) -> list[Event]:
    """Cabeça virada para fora da frente por > 2 s. Precisa da câmera do rosto.
    Gravidade da falta não conferida com a norma [?verificar]: sai como 'info'."""
    if "gaze_zone" not in df.columns:
        return []
    cond = df["face_found"] & (df["gaze_zone"] != "FRONT")
    out = []
    for a, b in _trechos(df, cond, cfg["olhar_s"]):
        zona = df[(df["t"] >= a) & (df["t"] <= b)]["gaze_zone"].mode().iat[0]
        out.append(Event(id="", type="gaze_off_road", categoria="info", t=(a, b), confianca=0.6,
                         evidencia={"duracao_s": round(b - a, 1), "zona": zona,
                                    "obs": "cabeça fora da frente; sem calibração por aluno"}))
    return out


@rule("eyes_closed")
def eyes_closed(df: pd.DataFrame, cfg: dict) -> list[Event]:
    """Olhos fechados por > 1 s (sonolência). Precisa da câmera do rosto."""
    if "eyes_closed" not in df.columns:
        return []
    out = []
    for a, b in _trechos(df, df["face_found"] & df["eyes_closed"], cfg["olhos_s"]):
        out.append(Event(id="", type="eyes_closed", categoria="info", t=(a, b), confianca=0.6,
                         evidencia={"duracao_s": round(b - a, 1)}))
    return out


def run_rules(df: pd.DataFrame, overrides: dict | None = None) -> list[Event]:
    cfg = {**DEFAULTS, **(overrides or {})}
    events: list[Event] = []
    for name, fn in RULES.items():
        events.extend(fn(df, cfg))
    events.sort(key=lambda e: e.t[0])
    for i, e in enumerate(events, 1):
        e.id = f"evt_{i:04d}"
    return events
