import * as FileSystem from 'expo-file-system/legacy';
import * as SQLite from 'expo-sqlite';
import { Asset } from 'expo-asset';

export async function getDbConnection() {
  const dbName = 'chess_app_data.db';
  const dbPath = `${FileSystem.documentDirectory}SQLite/${dbName}`;

  // Check if DB already exists in the document directory
  const dbInfo = await FileSystem.getInfoAsync(dbPath);

  if (!dbInfo.exists) {
    console.log('Copying database from assets...');
    await FileSystem.makeDirectoryAsync(`${FileSystem.documentDirectory}SQLite`, { intermediates: true });
    
    // Get the URI of the DB in assets
    const asset = Asset.fromModule(require('../assets/chess_app_data.db'));
    await asset.downloadAsync(); // Ensure it's downloaded
    
    await FileSystem.copyAsync({
      from: asset.localUri || asset.uri,
      to: dbPath,
    });
    console.log('Database copied.');
  }

  return await SQLite.openDatabaseAsync(dbName);
}

export async function getRandomPuzzle(db) {
  const result = await db.getAllAsync('SELECT * FROM puzzles ORDER BY RANDOM() LIMIT 1');
  return result[0];
}

export async function getOpenings(db, ecoVolume = null) {
  let query = 'SELECT * FROM openings';
  if (ecoVolume) {
    query += ` WHERE eco LIKE '${ecoVolume}%'`;
  }
  query += ' LIMIT 100';
  return await db.getAllAsync(query);
}
