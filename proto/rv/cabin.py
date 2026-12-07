"""Percepção da cabine: vídeo do rosto -> sinais (olhar, cabeça, olhos, mãos) + vídeo com malha.

MediaPipe FaceLandmarker (478 pontos + pose da cabeça + piscar) e HandLandmarker.
Só sinais. Quem julga é rules.py.
"""
from __future__ import annotations

import json
import math
import time
from pathlib import Path

import cv2
import numpy as np
import pandas as pd

from .contracts import objs_to_json

HZ = 10
MODELS = Path(__file__).resolve().parent.parent / "models"


def gaze_zone(yaw: float, pitch: float) -> str:
    """Zona do olhar pela cabeça (sem calibração por aluno: aproximação)."""
    if pitch < -22:
        return "DASH"       # olhando para baixo (painel, celular no colo)
    if yaw < -28:
        return "LEFT"
    if yaw > 28:
        return "RIGHT"
    return "FRONT"


def head_angles(matrix: np.ndarray) -> tuple[float, float]:
    """Yaw/pitch em graus a partir da matriz de transformação facial do MediaPipe."""
    R = np.asarray(matrix)[:3, :3]
    fwd = R @ np.array([0.0, 0.0, 1.0])          # para onde o nariz aponta
    yaw = math.degrees(math.atan2(fwd[0], fwd[2]))
    pitch = math.degrees(math.atan2(fwd[1], math.hypot(fwd[0], fwd[2])))
    return yaw, pitch


def run(video: str, out_dir: str, start: float = 0.0, dur: float | None = None,
        roi: tuple | None = None) -> dict:
    """roi = (x0, y0, x1, y1) normalizado: só rostos e mãos com centro dentro dele contam
    (ex.: lado da aluna, para não confundir com o instrutor)."""
    import mediapipe as mp
    from mediapipe.tasks import python as mpp
    from mediapipe.tasks.python import vision

    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    cap = cv2.VideoCapture(video)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    stride = max(1, round(fps / HZ))
    f0 = int(start * fps)
    f1 = total if dur is None else min(total, f0 + int(dur * fps))
    cap.set(cv2.CAP_PROP_POS_FRAMES, f0)

    face = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
        base_options=mpp.BaseOptions(model_asset_path=str(MODELS / "face_landmarker.task")),
        running_mode=vision.RunningMode.VIDEO, num_faces=2,
        output_face_blendshapes=True, output_facial_transformation_matrixes=True))
    hands = vision.HandLandmarker.create_from_options(vision.HandLandmarkerOptions(
        base_options=mpp.BaseOptions(model_asset_path=str(MODELS / "hand_landmarker.task")),
        running_mode=vision.RunningMode.VIDEO, num_hands=2))

    def em_roi(cx: float, cy: float) -> bool:
        return roi is None or (roi[0] <= cx <= roi[2] and roi[1] <= cy <= roi[3])

    rows, draw = [], []
    t_start = time.time()
    idx = f0
    while idx < f1:
        ok, frame = cap.read()
        if not ok:
            break
        if (idx - f0) % stride == 0:
            t = round((idx - f0) / fps + start, 2)
            h, w = frame.shape[:2]
            img = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
            ts = int(t * 1000)
            fr = face.detect_for_video(img, ts)
            hr = hands.detect_for_video(img, ts)
            maos_ok = [lm for lm in hr.hand_landmarks
                       if em_roi(float(np.mean([p.x for p in lm])), float(np.mean([p.y for p in lm])))]
            row = {"t": t, "speed_kmh": np.nan, "ego_moving": True, "light_state": "NONE",
                   "objs": objs_to_json([]), "face_found": False, "head_yaw": np.nan,
                   "head_pitch": np.nan, "gaze_zone": "NONE", "eyes_closed": False,
                   "hands": len(maos_ok)}
            pts_draw = None
            # o "motorista" é o maior rosto dentro da região da aluna (ou do quadro, sem roi)
            cand = []
            for j, lm in enumerate(fr.face_landmarks):
                xs = [p.x for p in lm]; ys = [p.y for p in lm]
                if em_roi(float(np.mean(xs)), float(np.mean(ys))):
                    cand.append((j, (max(xs) - min(xs)) * (max(ys) - min(ys))))
            if cand:
                k = max(cand, key=lambda c: c[1])[0]
                yaw, pitch = head_angles(fr.facial_transformation_matrixes[k])
                bs = {b.category_name: b.score for b in fr.face_blendshapes[k]}
                blink = (bs.get("eyeBlinkLeft", 0) + bs.get("eyeBlinkRight", 0)) / 2
                row.update(face_found=True, head_yaw=round(yaw, 1), head_pitch=round(pitch, 1),
                           gaze_zone=gaze_zone(yaw, pitch), eyes_closed=bool(blink > 0.5))
                pts_draw = [[(p.x * w, p.y * h) for p in lm] for lm in fr.face_landmarks]
                row["_k"] = k
            hand_pts = [[(p.x * w, p.y * h) for p in lm] for lm in maos_ok]
            draw.append({"face": pts_draw, "k": row.pop("_k", 0), "hands": hand_pts})
            rows.append(row)
        idx += 1
    cap.release()
    elapsed = time.time() - t_start
    df = pd.DataFrame(rows)
    df.to_parquet(out / "signals.parquet", index=False)
    pd.to_pickle(draw, out / "_draw.pkl")
    return {"frames_processados": len(df), "segundos_de_video": round(len(df) / HZ, 1),
            "segundos_de_processamento": round(elapsed, 1),
            "fps_processamento": round(len(df) / elapsed, 2) if elapsed else None,
            "rosto_encontrado_pct": round(float(df["face_found"].mean()) * 100, 1),
            "video": str(video)}


COR_ZONA = {"FRONT": (80, 200, 80), "LEFT": (0, 165, 255), "RIGHT": (0, 165, 255),
            "DASH": (0, 0, 230), "NONE": (160, 160, 160)}


def render(video: str, data_dir: str, start: float = 0.0, out_path: str | None = None) -> str:
    d = Path(data_dir)
    df = pd.read_parquet(d / "signals.parquet")
    draw = pd.read_pickle(d / "_draw.pkl")
    events = json.loads((d / "events.json").read_text(encoding="utf-8")) if (d / "events.json").exists() else []
    cap = cv2.VideoCapture(video)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    w, h = int(cap.get(3)), int(cap.get(4))
    out_path = out_path or str(d / "rosto_anotado.mp4")
    vw = cv2.VideoWriter(out_path, cv2.VideoWriter_fourcc(*"mp4v"), 10, (w, h))
    stride = max(1, round(fps / 10))
    cap.set(cv2.CAP_PROP_POS_FRAMES, int(float(df["t"].iloc[0]) * fps))
    for i, row in enumerate(df.itertuples()):
        for _ in range(stride - 1 if i else 0):
            cap.read()
        ok, frame = cap.read()
        if not ok:
            break
        dr = draw[i]
        cor = COR_ZONA.get(row.gaze_zone, COR_ZONA["NONE"])
        if dr["face"]:
            for j, pts in enumerate(dr["face"]):
                principal = j == dr["k"]
                for (x, y) in pts[::2]:
                    cv2.circle(frame, (int(x), int(y)), 1, cor if principal else (140, 140, 140), -1)
                if principal:
                    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
                    cv2.rectangle(frame, (int(min(xs)) - 6, int(min(ys)) - 6),
                                  (int(max(xs)) + 6, int(max(ys)) + 6), cor, 2)
                    cv2.putText(frame, f"{row.gaze_zone}  yaw {row.head_yaw:+.0f}  pitch {row.head_pitch:+.0f}",
                                (int(min(xs)), max(18, int(min(ys)) - 12)), cv2.FONT_HERSHEY_SIMPLEX, 0.6, cor, 2)
        for pts in dr["hands"]:
            for (x, y) in pts:
                cv2.circle(frame, (int(x), int(y)), 3, (255, 0, 255), -1)
        cv2.rectangle(frame, (0, 0), (w, 34), (0, 0, 0), -1)
        estado = "OLHOS FECHADOS" if row.eyes_closed else ("rosto ok" if row.face_found else "sem rosto")
        cv2.putText(frame, f"t={row.t:5.1f}s  {estado}  maos={row.hands}", (10, 24),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        ativos = [e for e in events if e["t"][0] <= row.t <= e["t"][1]]
        for k, e in enumerate(ativos):
            cv2.rectangle(frame, (0, 40 + 36 * k), (560, 72 + 36 * k), (0, 0, 200), -1)
            cv2.putText(frame, f'ALERTA {e["type"]} ({e["categoria"]})', (10, 64 + 36 * k),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        vw.write(frame)
    vw.release(); cap.release()
    return out_path
