"""Exporta uma aula processada para o painel (retrovisor-hq): clipes de 30 s + JSON.

Entrada : data/PROVA_BR_rua e data/PROVA_BR_cabine (events.json) + saidas/prova-real-br/teste_lado_a_lado.mp4
Saída   : retrovisor-hq/public/aulas/<id>/{aula.mp4, clipes/*.mp4, posters/*.jpg}
          retrovisor-hq/data/aulas/<id>.json
Tudo no D:. Os vídeos mostram pessoas identificáveis: ficam locais (public/aulas está no .gitignore).

Uso: .venv/Scripts/python.exe scripts/exportar_aula.py
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

PROTO = Path(__file__).resolve().parents[1]
APP = PROTO.parent / "retrovisor-hq"
AULA_ID = "aula-001"
LADO_A_LADO = PROTO / "saidas/prova-real-br/teste_lado_a_lado.mp4"
META = json.loads((PROTO / "saidas/prova-real-br/meta.json").read_text(encoding="utf-8"))
OFFSET_RUA = float(META["road_offset_s"])  # a rua começa neste instante do relógio da cabine
DURACAO = 600.0
JANELA = 30.0       # clipe de 30 s
GAP_AGRUPAR = 4.0   # eventos a menos de 4 s entre si viram uma ocorrência


def carregar_eventos() -> list[dict]:
    out: list[dict] = []
    rua = json.loads((PROTO / "data/PROVA_BR_rua/events.json").read_text(encoding="utf-8"))
    for e in rua:  # tempos da rua -> relógio da cabine
        out.append({**e, "t": [e["t"][0] + OFFSET_RUA, e["t"][1] + OFFSET_RUA], "camera": "rua"})
    cab = json.loads((PROTO / "data/PROVA_BR_cabine/events.json").read_text(encoding="utf-8"))
    for e in cab:
        out.append({**e, "camera": "cabine"})
    return sorted(out, key=lambda e: e["t"][0])


def agrupar(eventos: list[dict]) -> list[list[dict]]:
    """Agrupa por proximidade, sem misturar rua e cabine."""
    grupos: list[list[dict]] = []
    for cam in ("rua", "cabine"):
        atual: list[dict] = []
        fim = -1e9
        for e in (x for x in eventos if x["camera"] == cam):
            if atual and e["t"][0] <= fim + GAP_AGRUPAR:
                atual.append(e)
                fim = max(fim, e["t"][1])
            else:
                if atual:
                    grupos.append(atual)
                atual, fim = [e], e["t"][1]
        if atual:
            grupos.append(atual)
    return sorted(grupos, key=lambda g: g[0]["t"][0])


def rotulo(g: list[dict]) -> tuple[str, str]:
    tipos = {e["type"] for e in g}
    if "red_light" in tipos:
        return ("Possível avanço de sinal vermelho",
                "Semáforo vermelho com o carro em movimento. Sem linha de retenção visível: confira o clipe.")
    if tipos == {"gaze_off_road", "eyes_closed"}:
        return ("Olhar fora da frente + olhos fechados",
                "A câmera leu cabeça fora da frente e olhos fechados. Pode ser a aluna olhando para baixo.")
    if tipos == {"gaze_off_road"}:
        return ("Olhar fora da frente", "Cabeça fora da frente da pista. Sem calibração por aluna.")
    return ("Olhos fechados", "A câmera leu olhos fechados. Pode ser a aluna olhando para baixo.")


def ffmpeg(*args: str) -> None:
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True)


def main() -> int:
    if not LADO_A_LADO.exists():
        print("falta", LADO_A_LADO)
        return 1
    pub = APP / "public/aulas" / AULA_ID
    (pub / "clipes").mkdir(parents=True, exist_ok=True)
    (pub / "posters").mkdir(parents=True, exist_ok=True)
    (APP / "data/aulas").mkdir(parents=True, exist_ok=True)

    grupos = agrupar(carregar_eventos())
    ocorrencias = []
    for i, g in enumerate(grupos, 1):
        t0, t1 = min(e["t"][0] for e in g), max(e["t"][1] for e in g)
        meio = (t0 + t1) / 2
        ini = max(0.0, min(DURACAO - JANELA, meio - JANELA / 2))
        fim = ini + JANELA
        oid = f"oc-{i:03d}"
        titulo, desc = rotulo(g)
        eh_falta = any(e["type"] == "red_light" for e in g)
        clipe = pub / "clipes" / f"{oid}.mp4"
        poster = pub / "posters" / f"{oid}.jpg"
        ffmpeg("-ss", f"{ini:.2f}", "-t", f"{JANELA:.0f}", "-i", str(LADO_A_LADO),
               "-vf", "scale=1280:-2:flags=lanczos", "-c:v", "libx264", "-preset", "veryfast",
               "-crf", "28", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", str(clipe))
        ffmpeg("-ss", f"{meio:.2f}", "-i", str(LADO_A_LADO), "-frames:v", "1",
               "-vf", "scale=960:-2", "-q:v", "4", str(poster))
        ocorrencias.append({
            "id": oid,
            "tipo": sorted({e["type"] for e in g}),
            "titulo": titulo,
            "descricao": desc,
            "categoria": "falta" if eh_falta else "atencao",
            "gravidade": "gravissima" if eh_falta else None,
            "camera": g[0]["camera"],
            "t": [round(t0, 1), round(t1, 1)],
            "confianca": min(e["confianca"] for e in g),
            "origem": "IA",
            "status": "pendente",
            "clipe": {"arquivo": f"/aulas/{AULA_ID}/clipes/{oid}.mp4", "inicio": round(ini, 1),
                      "fim": round(fim, 1), "poster": f"/aulas/{AULA_ID}/posters/{oid}.jpg"},
        })
        print(f"{oid} {titulo:<40} t={t0:6.1f}-{t1:6.1f}  clipe {ini:.0f}-{fim:.0f}s")

    print("aula completa (reduzida)...")
    ffmpeg("-i", str(LADO_A_LADO), "-vf", "scale=1280:-2:flags=lanczos", "-c:v", "libx264",
           "-preset", "veryfast", "-crf", "30", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
           "-an", str(pub / "aula.mp4"))

    aula = {
        "id": AULA_ID,
        "titulo": "Aula de demonstração (prova real BR)",
        "aluno": "Aluna (demonstração)",
        "instrutor": "Instrutor (demonstração)",
        "veiculo": "Carro de autoescola",
        "duracao_s": DURACAO,
        "rua_a_partir_de_s": OFFSET_RUA,
        "rua_ate_s": OFFSET_RUA + 500,
        "video": f"/aulas/{AULA_ID}/aula.mp4",
        "gps": None,
        "observacoes": ["Sem GPS: a regra do PARE não roda.", "Cabine e rua vêm do mesmo vídeo."],
        "ocorrencias": ocorrencias,
    }
    (APP / "data/aulas" / f"{AULA_ID}.json").write_text(
        json.dumps(aula, ensure_ascii=False, indent=2), encoding="utf-8")
    print("ok:", len(ocorrencias), "ocorrências")
    return 0


if __name__ == "__main__":
    sys.exit(main())
