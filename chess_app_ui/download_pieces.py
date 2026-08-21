import os
import urllib.request

pieces = ['wp', 'wn', 'wb', 'wr', 'wq', 'wk', 'bp', 'bn', 'bb', 'br', 'bq', 'bk']
base_url = "https://raw.githubusercontent.com/lichess-org/lila/master/public/piece/cburnett/"

os.makedirs('assets/pieces', exist_ok=True)

for p in pieces:
    # Lichess uses wP, wN etc? Actually let's use another source if needed, or just standard names.
    # The standard names in cburnett on lichess are wP.svg, wN.svg, wB.svg, wR.svg, wQ.svg, wK.svg
    # and bP.svg, bN.svg, bB.svg, bR.svg, bQ.svg, bK.svg
    fname = f"{p[0]}{p[1].upper()}.svg"
    url = base_url + fname
    print(f"Downloading {fname}...")
    try:
        urllib.request.urlretrieve(url, f"assets/pieces/{fname}")
    except Exception as e:
        print(f"Failed to download {fname}: {e}")
