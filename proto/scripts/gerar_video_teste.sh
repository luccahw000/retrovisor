#!/usr/bin/env bash
# Gera o VÍDEO DE TESTE do Retrovisor a partir de um vídeo composto (cabine + quadrinho da rua).
# Passo a passo: second-brain/03-PROJECTS/retrovisor/07-apresentacao/t5-passo-a-passo-video-teste.md
# Tudo no D: (nunca SSD).
#   bash scripts/gerar_video_teste.sh            -> versão LIMPA (sem IA): road.mp4, cabin.mp4, lado a lado
#   COM_IA=1 bash scripts/gerar_video_teste.sh   -> além disso, roda a IA e gera o lado a lado ANOTADO
set -e
cd "D:/lucca-os/autoescola/proto"
source ../_ambiente/env-d.sh
PY=".venv/Scripts/python.exe"
SRC="videos/brutos/prova-real-br/videoplayback.mp4"
OUT="saidas/prova-real-br"
FONTE='C\:/Windows/Fonts/arialbd.ttf'
mkdir -p "$OUT"
t() { date +%s; }

# janela em que o quadrinho da rua existe (medida com rv.layout.pip_present, 2 amostras/s)
RUA_INI=82; RUA_DUR=500; CAB_DUR=600

echo "== 1/3 SEPARAR: road.mp4 (quadrinho recortado e ampliado) =="; T0=$(t)
# recorte interno do quadrinho: 388x218 em (859,490), ampliado para 1280 de largura.
# (resta uma linha verde fina na borda; aceito pelo Lucca)
ffmpeg -v error -y -ss $RUA_INI -t $RUA_DUR -i "$SRC" \
  -vf "crop=388:218:859:490,scale=1280:-2:flags=lanczos" -c:v libx264 -crf 22 -pix_fmt yuv420p -an "$OUT/road.mp4"
echo "   $(( $(t)-T0 )) s"

echo "== 2/3 SEPARAR: cabin.mp4 (tela cheia, quadrinho coberto de preto) =="; T0=$(t)
ffmpeg -v error -y -t $CAB_DUR -i "$SRC" \
  -vf "drawbox=x=840:y=474:w=440:h=246:color=black:t=fill:enable='between(t,80,584)'" \
  -c:v libx264 -crf 20 -pix_fmt yuv420p -an "$OUT/cabin.mp4"
echo "   $(( $(t)-T0 )) s"
echo "{\"road_offset_s\": $RUA_INI, \"fonte\": \"$SRC\", \"obs\": \"road.mp4 comeca no instante $RUA_INI s do relogio da cabine\"}" > "$OUT/meta.json"

echo "== 3/3 LADO A LADO LIMPO (cabine | rua), divisória vertical, sem IA =="; T0=$(t)
# rua: encaixada em 1280x720 e atrasada 82 s (tpad) para alinhar com a cabine; 18 s de preto no fim
ffmpeg -v error -y -i "$OUT/cabin.mp4" -i "$OUT/road.mp4" -f lavfi -i "color=c=white:s=6x720:d=$CAB_DUR:r=30" \
  -filter_complex "[1:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:black,tpad=start_duration=$RUA_INI:stop_mode=add:stop_duration=$((CAB_DUR-RUA_INI-RUA_DUR)):color=black,fps=30[r];[0:v]fps=30[c];[c][2:v][r]hstack=inputs=3,drawtext=fontfile='$FONTE':text='CABINE':x=20:y=20:fontsize=34:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=8,drawtext=fontfile='$FONTE':text='RUA':x=1306:y=20:fontsize=34:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=8" \
  -t $CAB_DUR -c:v libx264 -preset medium -crf 24 -pix_fmt yuv420p -movflags +faststart "$OUT/teste_lado_a_lado.mp4"
echo "   $(( $(t)-T0 )) s"
echo "FIM (limpo): $OUT/teste_lado_a_lado.mp4"

if [ "${COM_IA:-0}" != "1" ]; then exit 0; fi

echo "== IA 1/4 NA RUA (YOLO11n + ByteTrack, GPU) =="; T0=$(t)
$PY -m rv.cli run "$OUT/road.mp4" --out data/TESTE_rua --layout pip-crop 2>&1 | grep -E "percep|replay"
echo "   $(( $(t)-T0 )) s"
echo "== IA 2/4 NA CABINE (MediaPipe, aluna isolada pela região) =="; T0=$(t)
$PY -m rv.cli cabin "$OUT/cabin.mp4" --out data/TESTE_cabine --roi 0.45,0,1,1 2>&1 | grep -E "percep|replay|malha"
echo "   $(( $(t)-T0 )) s"
echo "== IA 3/4 RUA COM CAIXAS =="; T0=$(t)
$PY -m rv.cli render "$OUT/road.mp4" data/TESTE_rua 2>&1 | tail -1
echo "   $(( $(t)-T0 )) s"
echo "== IA 4/4 LADO A LADO ANOTADO =="; T0=$(t)
$PY -m rv.cli compose data/TESTE_cabine/rosto_anotado.mp4 data/TESTE_rua/anotado.mp4 --offset $RUA_INI \
  --out "$OUT/_anotado_raw.mp4" | tail -1
ffmpeg -v error -y -i "$OUT/_anotado_raw.mp4" -c:v libx264 -preset medium -crf 26 -pix_fmt yuv420p -movflags +faststart "$OUT/teste_lado_a_lado_COM_IA.mp4"
rm -f "$OUT/_anotado_raw.mp4"
echo "   $(( $(t)-T0 )) s"
echo "FIM (com IA): $OUT/teste_lado_a_lado_COM_IA.mp4"
