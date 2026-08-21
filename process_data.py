import pandas as pd
import sqlite3
import os

db_path = 'chess_app_data.db'
if os.path.exists(db_path):
    os.remove(db_path)

conn = sqlite3.connect(db_path)

# Process Openings
print("Processing Openings...")
df_openings = pd.read_parquet('train-00000-of-00001.parquet')
# Drop image column if we want to save space, or keep it. Let's drop it for now to keep it lightweight.
if 'img' in df_openings.columns:
    df_openings = df_openings.drop(columns=['img'])
df_openings.to_sql('openings', conn, index=False, if_exists='replace')

# Process Puzzles in chunks
print("Processing Puzzles...")
chunksize = 100000
# lichess puzzles csv has no header, or wait, it might have one?
# The standard lichess puzzle database has headers: PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
try:
    for chunk in pd.read_csv('lichess_db_puzzle.csv.zst', chunksize=chunksize):
        chunk.to_sql('puzzles', conn, index=False, if_exists='append')
        print(f"Added {len(chunk)} puzzles...")
        break # Just process one chunk for testing first
except Exception as e:
    print(f"Error reading puzzles: {e}")

# Create Indices
print("Creating indices...")
conn.execute("CREATE INDEX idx_puzzles_rating ON puzzles(Rating)")
conn.execute("CREATE INDEX idx_openings_eco ON openings(eco)")

conn.close()
print("Done!")
