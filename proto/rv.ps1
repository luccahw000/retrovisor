# Atalho: roda o rv com o ambiente SEMPRE no D: (nunca SSD).
#   .\rv.ps1 submit ...      .\rv.ps1 live
. D:\lucca-os\autoescola\_ambiente\env-d.ps1 | Out-Null
& D:\lucca-os\autoescola\proto\.venv\Scripts\python.exe -m rv.cli @args
