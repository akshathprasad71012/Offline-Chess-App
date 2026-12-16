import * as FileSystem from 'expo-file-system/legacy';
import * as SQLite from 'expo-sqlite';
import { Asset } from 'expo-asset';

export async function getDbConnection() {
  const dbName = 'chess_app_data.db';

  async function importAssetDb() {
    console.log('Importing chess_app_data.db asset into SQLite...');
    let importedNatively = false;

    if (typeof SQLite.importDatabaseFromAssetAsync === 'function') {
      try {
        await SQLite.importDatabaseFromAssetAsync(dbName, {
          assetId: require('../assets/chess_app_data.db'),
          forceOverwrite: true,
        });
        console.log('Native importDatabaseFromAssetAsync succeeded.');
        importedNatively = true;
      } catch (err) {
        console.warn('Native importDatabaseFromAssetAsync failed, trying fallback:', err);
      }
    }

    if (!importedNatively) {
      const asset = Asset.fromModule(require('../assets/chess_app_data.db'));
      await asset.downloadAsync();
      const sourceUri = asset.localUri || asset.uri;

      const sqliteDir = `${FileSystem.documentDirectory}SQLite`;
      await FileSystem.makeDirectoryAsync(sqliteDir, { intermediates: true });

      const destPath = `${sqliteDir}/${dbName}`;
      const info = await FileSystem.getInfoAsync(destPath);
      if (info.exists) {
        await FileSystem.deleteAsync(destPath, { idempotent: true });
      }
      await FileSystem.copyAsync({ from: sourceUri, to: destPath });
      console.log('FileSystem fallback copy finished.');
    }
  }

  let db = await SQLite.openDatabaseAsync(dbName);
  let needsImport = false;

  try {
    const tables = await db.getAllAsync(
      "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('puzzles', 'curated_games', 'middle_positions')"
    );
    const tableNames = tables.map((t) => t.name);
    if (
      !tableNames.includes('puzzles') ||
      !tableNames.includes('curated_games') ||
      !tableNames.includes('middle_positions')
    ) {
      console.log(`Database missing required tables (found: ${tableNames.join(', ')}), triggering fresh import...`);
      needsImport = true;
    } else {
      const cols = await db.getAllAsync('PRAGMA table_info(puzzles)');
      const colNames = cols.map((c) => c.name);
      if (!colNames.includes('PieceCount')) {
        console.log('puzzles table missing PieceCount column, triggering fresh import...');
        needsImport = true;
      }
    }
  } catch (err) {
    console.warn('Error verifying tables, triggering fresh import:', err);
    needsImport = true;
  }

  if (needsImport) {
    await db.closeAsync();
    await SQLite.deleteDatabaseAsync(dbName);
    await importAssetDb();
    db = await SQLite.openDatabaseAsync(dbName);
  }

  try {
    const finalTables = await db.getAllAsync("SELECT name FROM sqlite_master WHERE type='table'");
    console.log('Loaded tables successfully:', finalTables.map((t) => t.name).join(', '));
  } catch (err) {
    console.error('Final table check error:', err);
  }

  return db;
}

export async function getRandomPuzzle(db, targetRating = null, ratingRange = 200, pieceRange = null) {
  try {
    const conditions = [];
    if (targetRating) {
      const minR = Math.max(400, targetRating - ratingRange);
      const maxR = targetRating + ratingRange;
      conditions.push(`Rating BETWEEN ${minR} AND ${maxR}`);
    }
    if (pieceRange && pieceRange.length === 2) {
      conditions.push(`PieceCount BETWEEN ${pieceRange[0]} AND ${pieceRange[1]}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    let result = await db.getAllAsync(`SELECT * FROM puzzles ${whereClause} ORDER BY RANDOM() LIMIT 1`);

    if ((!result || result.length === 0) && pieceRange) {
      result = await db.getAllAsync(
        `SELECT * FROM puzzles WHERE PieceCount BETWEEN ${pieceRange[0]} AND ${pieceRange[1]} ORDER BY RANDOM() LIMIT 1`
      );
    }

    if (!result || result.length === 0) {
      result = await db.getAllAsync('SELECT * FROM puzzles ORDER BY RANDOM() LIMIT 1');
    }

    return result && result.length > 0 ? result[0] : null;
  } catch (err) {
    console.error('Error fetching random puzzle:', err);
    return null;
  }
}

export async function getRandomCuratedGame(db) {
  try {
    const result = await db.getAllAsync('SELECT * FROM curated_games ORDER BY RANDOM() LIMIT 1');
    return result && result.length > 0 ? result[0] : null;
  } catch (err) {
    console.error('Error fetching curated game:', err);
    return null;
  }
}

export async function getCuratedGameById(db, gameId) {
  try {
    const result = await db.getAllAsync('SELECT * FROM curated_games WHERE game_id = ? LIMIT 1', [gameId]);
    return result && result.length > 0 ? result[0] : null;
  } catch (err) {
    console.error('Error fetching curated game by id:', err);
    return null;
  }
}

export async function getRandomMiddlePosition(db, category = 'all', bestOutcome = 'all') {
  try {
    const conditions = [];
    const params = [];
    if (category && category !== 'all') {
      conditions.push('category = ?');
      params.push(category);
    }
    if (bestOutcome && bestOutcome !== 'all') {
      conditions.push('best_outcome = ?');
      params.push(bestOutcome);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    let result = await db.getAllAsync(
      `SELECT * FROM middle_positions ${whereClause} ORDER BY RANDOM() LIMIT 1`,
      params
    );
    if ((!result || result.length === 0) && conditions.length > 0) {
      result = await db.getAllAsync('SELECT * FROM middle_positions ORDER BY RANDOM() LIMIT 1');
    }
    return result && result.length > 0 ? result[0] : null;
  } catch (err) {
    console.error('Error fetching random middle position:', err);
    return null;
  }
}

export async function getOpenings(db, ecoVolume = null) {
  try {
    let query = 'SELECT * FROM openings';
    if (ecoVolume) {
      query += ` WHERE eco LIKE '${ecoVolume}%'`;
    }
    query += ' LIMIT 100';
    return await db.getAllAsync(query);
  } catch (err) {
    console.error('Error fetching openings:', err);
    return [];
  }
}
