"""Percepção da rua: vídeo -> signals.parquet (10 Hz).

YOLO11 + ByteTrack acham e seguem carro, pessoa, semáforo, placa PARE.
Fluxo óptico na faixa da estrada diz se o carro está em movimento (sem GPS).
Nenhum julgamento aqui: só sinais.
"""
from __future__ import annotations

import time
from pathlib import Path

import cv2
import numpy as np
import pandas as pd

from .contracts import objs_to_json

# Classes COCO que importam para a v0.
COCO = {0: "person", 1: "bicycle", 2: "car", 3: "motorcycle", 5: "bus",
        7: "truck", 9: "traffic_light", 11: "stop_sign", 67: "cell_phone"}
HZ = 10


def light_color(frame_bgr: np.ndarray, box) -> str:
    """Cor do semáforo no recorte: conta pixels vermelhos/amarelos/verdes brilhantes."""
    x1, y1, x2, y2 = [int(v) for v in box]
    crop = frame_bgr[max(y1, 0):y2, max(x1, 0):x2]
    if crop.size == 0 or crop.shape[0] < 6 or crop.shape[1] < 3:
        return "NONE"
    hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    luz = (s > 90) & (v > 150)
    red = luz & ((h < 8) | (h > 170))
    yel = luz & (h >= 15) & (h <= 35)
    grn = luz & (h >= 45) & (h <= 95)
    n = {"RED": int(red.sum()), "YELLOW": int(yel.sum()), "GREEN": int(grn.sum())}
    cor, qtd = max(n.items(), key=lambda kv: kv[1])
    return cor if qtd >= 3 else "NONE"


class EgoMotion:
    """Estima se o carro anda, pelo fluxo óptico no chão à frente. Heurística de reserva."""

    def __init__(self, roi=(0.55, 0.85, 0.25, 0.75)):
        self.prev = None
        self.r = roi  # (y0, y1, x0, x1) em fração do quadro

    def step(self, frame_bgr: np.ndarray) -> bool:
        h, w = frame_bgr.shape[:2]
        y0, y1, x0, x1 = self.r
        roi = frame_bgr[int(h * y0):int(h * y1), int(w * x0):int(w * x1)]
        g = cv2.cvtColor(cv2.resize(roi, (160, 56)), cv2.COLOR_BGR2GRAY)
        moving = False
        if self.prev is not None:
            flow = cv2.calcOpticalFlowFarneback(self.prev, g, None, .5, 2, 15, 2, 5, 1.1, 0)
            moving = float(np.median(np.linalg.norm(flow, axis=2))) > 0.35
        self.prev = g
        return moving


def pick_device(device: str = "auto") -> str:
    if device != "auto":
        return device
    try:
        import torch
        return "0" if torch.cuda.is_available() else "cpu"
    except Exception:
        return "cpu"


def _hood(o: dict, w: int, h: int) -> bool:
    """Caixa de carro que nasce no último quarto da imagem = capô do próprio carro."""
    return o["cls"] in ("car", "truck", "bus") and o["y1"] > 0.78 * h


def run(video: str, out_dir: str, start: float = 0.0, dur: float | None = None,
        model: str = "yolo11n.pt", imgsz: int = 640, device: str = "cpu",
        id_offset: int = 0, mask_hood: bool = True, layout: str | None = None) -> dict:
    """layout='pip': vídeo composto (cabine em tela cheia + quadrinho da rua); só processa
    quando o quadrinho está visível. Caixas voltam em coordenadas do quadro inteiro."""
    from ultralytics import YOLO
    from .layout import pip_crop, pip_present
    device = pick_device(device)

    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    cap = cv2.VideoCapture(video)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    stride = max(1, round(fps / HZ))
    f0 = int(start * fps)
    f1 = total if dur is None else min(total, f0 + int(dur * fps))
    cap.set(cv2.CAP_PROP_POS_FRAMES, f0)

    yolo = YOLO(model)
    ego = EgoMotion(roi=(0.30, 0.55, 0.15, 0.85) if layout in ("pip", "pip-crop")
                    else (0.55, 0.85, 0.25, 0.75))
    rows: list[dict] = []
    t_start = time.time()
    idx = f0
    while idx < f1:
        ok, frame = cap.read()
        if not ok:
            break
        if (idx - f0) % stride == 0:
            t_row = round((idx - f0) / fps + start, 2)
            img, ox, oy, road_ok = frame, 0, 0, True
            if layout == "pip":
                road_ok = pip_present(frame)
                if road_ok:
                    img, ox, oy = pip_crop(frame)
            if not road_ok:
                # sem quadrinho não há rua: não inventa objetos nem movimento
                rows.append({"t": t_row, "speed_kmh": np.nan, "ego_moving": False, "light_state": "NONE",
                             "objs": objs_to_json([]), "road_visible": False})
                idx += 1
                continue
            res = yolo.track(img, persist=True, tracker="bytetrack.yaml", imgsz=imgsz,
                             classes=list(COCO), conf=0.25, device=device, verbose=False)[0]
            objs, light = [], "NONE"
            best_light_area = 0.0
            if res.boxes is not None and len(res.boxes):
                ids = res.boxes.id.int().tolist() if res.boxes.id is not None else [-1] * len(res.boxes)
                for b, tid in zip(res.boxes, ids):
                    cls = COCO[int(b.cls)]
                    x1, y1, x2, y2 = [round(float(v), 1) for v in b.xyxy[0]]
                    o = {"id": tid + id_offset if tid >= 0 else tid, "cls": cls,
                         "conf": round(float(b.conf), 3), "x1": x1 + ox, "y1": y1 + oy,
                         "x2": x2 + ox, "y2": y2 + oy}
                    if mask_hood and _hood({**o, "y1": y1}, img.shape[1], img.shape[0]):
                        continue
                    objs.append(o)
                    if cls == "traffic_light":
                        a = (x2 - x1) * (y2 - y1)
                        if a > best_light_area:
                            best_light_area = a
                            light = light_color(img, (x1, y1, x2, y2))
            rows.append({"t": t_row, "speed_kmh": np.nan,
                         "ego_moving": ego.step(img), "light_state": light,
                         "objs": objs_to_json(objs), "road_visible": True})
        idx += 1
    cap.release()
    elapsed = time.time() - t_start
    df = pd.DataFrame(rows)
    df.to_parquet(out / "signals.parquet", index=False)
    stats = {"frames_processados": len(df), "segundos_de_video": round(len(df) / HZ, 1),
             "segundos_de_processamento": round(elapsed, 1),
             "fps_processamento": round(len(df) / elapsed, 2) if elapsed else None,
             "modelo": model, "device": device, "video": str(video)}
    return stats
