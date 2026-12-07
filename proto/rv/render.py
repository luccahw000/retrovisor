"""Visualizador: devolve o vídeo com caixas e faltas marcadas (para ver a IA trabalhando)."""
from __future__ import annotations

import json
from pathlib import Path

import cv2
import pandas as pd

CORES = {"person": (60, 60, 255), "car": (80, 200, 80), "truck": (80, 200, 80),
         "bus": (80, 200, 80), "motorcycle": (80, 200, 200), "bicycle": (80, 200, 200),
         "traffic_light": (0, 165, 255), "stop_sign": (0, 0, 220), "cell_phone": (255, 0, 255)}
LUZ = {"RED": (0, 0, 255), "GREEN": (0, 200, 0), "YELLOW": (0, 220, 255), "NONE": (160, 160, 160)}


def render(video: str, data_dir: str, out_path: str | None = None) -> str:
    d = Path(data_dir)
    df = pd.read_parquet(d / "signals.parquet")
    events = json.loads((d / "events.json").read_text(encoding="utf-8")) if (d / "events.json").exists() else []
    cap = cv2.VideoCapture(video)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    w, h = int(cap.get(3)), int(cap.get(4))
    out_path = out_path or str(d / "anotado.mp4")
    vw = cv2.VideoWriter(out_path, cv2.VideoWriter_fourcc(*"mp4v"), 10, (w, h))
    t0 = float(df["t"].iloc[0])
    cap.set(cv2.CAP_PROP_POS_FRAMES, int(t0 * fps))
    stride = max(1, round(fps / 10))
    for i, row in enumerate(df.itertuples()):
        for _ in range(stride - 1 if i else 0):
            cap.read()
        ok, frame = cap.read()
        if not ok:
            break
        for o in json.loads(row.objs):
            c = CORES.get(o["cls"], (255, 255, 255))
            p1, p2 = (int(o["x1"]), int(o["y1"])), (int(o["x2"]), int(o["y2"]))
            cv2.rectangle(frame, p1, p2, c, 2)
            cv2.putText(frame, f'{o["cls"]} #{o["id"]} {o["conf"]:.2f}', (p1[0], max(14, p1[1] - 6)),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, c, 2)
        cv2.rectangle(frame, (0, 0), (w, 34), (0, 0, 0), -1)
        cv2.putText(frame, f"t={row.t:5.1f}s  carro {'ANDANDO' if row.ego_moving else 'parado'}",
                    (10, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        cv2.circle(frame, (w - 30, 17), 11, LUZ.get(row.light_state, LUZ["NONE"]), -1)
        ativos = [e for e in events if e["t"][0] <= row.t <= e["t"][1]]
        for k, e in enumerate(ativos):
            cv2.rectangle(frame, (0, 40 + 36 * k), (520, 72 + 36 * k), (0, 0, 200), -1)
            cv2.putText(frame, f'FALTA {e["type"]} ({e["categoria"]})', (10, 64 + 36 * k),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        vw.write(frame)
    vw.release()
    cap.release()
    return out_path
