"""Demo ao vivo com a webcam: rosto, cabeça, olhos e mãos em tempo real.

  python -m rv.cli live            (tecla Q ou Esc fecha)

Tudo roda local, nada é gravado nem enviado. Alerta de tela:
  cabeça fora da frente por > 2 s, ou olhos fechados por > 1 s.
"""
from __future__ import annotations

import time

import cv2
import mediapipe as mp
import numpy as np
from mediapipe.tasks import python as mpp
from mediapipe.tasks.python import vision

from .cabin import COR_ZONA, MODELS, gaze_zone, head_angles


def main(camera: int = 0, olhar_s: float = 2.0, olhos_s: float = 1.0):
    face = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
        base_options=mpp.BaseOptions(model_asset_path=str(MODELS / "face_landmarker.task")),
        running_mode=vision.RunningMode.VIDEO, num_faces=1,
        output_face_blendshapes=True, output_facial_transformation_matrixes=True))
    hands = vision.HandLandmarker.create_from_options(vision.HandLandmarkerOptions(
        base_options=mpp.BaseOptions(model_asset_path=str(MODELS / "hand_landmarker.task")),
        running_mode=vision.RunningMode.VIDEO, num_hands=2))
    cap = cv2.VideoCapture(camera, cv2.CAP_DSHOW)
    if not cap.isOpened():
        raise SystemExit("Não consegui abrir a webcam.")
    t0 = time.time()
    fora_desde = olhos_desde = None
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        frame = cv2.flip(frame, 1)                       # espelho: mais natural para quem demonstra
        h, w = frame.shape[:2]
        now = time.time() - t0
        img = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
        fr = face.detect_for_video(img, int(now * 1000))
        hr = hands.detect_for_video(img, int(now * 1000))
        zona, yaw, pitch, fechados = "NONE", 0.0, 0.0, False
        if fr.face_landmarks:
            lm = fr.face_landmarks[0]
            yaw, pitch = head_angles(fr.facial_transformation_matrixes[0])
            bs = {b.category_name: b.score for b in fr.face_blendshapes[0]}
            fechados = (bs.get("eyeBlinkLeft", 0) + bs.get("eyeBlinkRight", 0)) / 2 > 0.5
            zona = gaze_zone(yaw, pitch)
            cor = COR_ZONA[zona]
            for p in lm[::2]:
                cv2.circle(frame, (int(p.x * w), int(p.y * h)), 1, cor, -1)
            xs = [p.x * w for p in lm]; ys = [p.y * h for p in lm]
            cv2.rectangle(frame, (int(min(xs)) - 8, int(min(ys)) - 8), (int(max(xs)) + 8, int(max(ys)) + 8), cor, 2)
            cv2.putText(frame, f"{zona}  yaw {yaw:+.0f}  pitch {pitch:+.0f}", (int(min(xs)), max(20, int(min(ys)) - 14)),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, cor, 2)
        for lm in hr.hand_landmarks:
            for p in lm:
                cv2.circle(frame, (int(p.x * w), int(p.y * h)), 4, (255, 0, 255), -1)
        fora_desde = (fora_desde or now) if zona not in ("FRONT",) else None
        olhos_desde = (olhos_desde or now) if fechados else None
        alertas = []
        if fora_desde and now - fora_desde > olhar_s:
            alertas.append(f"ALERTA: olhar fora da frente ({now - fora_desde:.1f} s)")
        if olhos_desde and now - olhos_desde > olhos_s:
            alertas.append(f"ALERTA: olhos fechados ({now - olhos_desde:.1f} s)")
        cv2.rectangle(frame, (0, 0), (w, 34), (0, 0, 0), -1)
        cv2.putText(frame, f"{'rosto ok' if fr.face_landmarks else 'sem rosto'}  maos={len(hr.hand_landmarks)}   Q = sair",
                    (10, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        for k, a in enumerate(alertas):
            cv2.rectangle(frame, (0, 40 + 40 * k), (w, 76 + 40 * k), (0, 0, 200), -1)
            cv2.putText(frame, a, (10, 68 + 40 * k), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)
        cv2.imshow("Retrovisor ao vivo", frame)
        if cv2.waitKey(1) & 0xFF in (ord("q"), 27):
            break
    cap.release()
    cv2.destroyAllWindows()
