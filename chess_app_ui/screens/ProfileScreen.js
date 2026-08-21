import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useStore } from '../store/useStore';

export default function ProfileScreen({ navigation }) {
  const { userRating, puzzleHistory, bookmarkedOpenings } = useStore();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.rating}>Elo Rating: {userRating}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Puzzles</Text>
        {puzzleHistory.length === 0 ? (
          <Text style={styles.emptyText}>No puzzles played yet.</Text>
        ) : (
          puzzleHistory.slice(0, 5).map((p, i) => (
            <Pressable 
              key={i} 
              style={styles.historyRow}
              onPress={() => navigation.navigate('Puzzles', { initialPuzzle: p, replay: true })}
            >
              <Text style={styles.historyText}>Rating: {p.Rating}</Text>
              <Text style={[styles.historyStatus, p.won ? styles.won : styles.lost]}>
                {p.won ? 'Solved' : 'Failed'}
              </Text>
            </Pressable>
          ))
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Bookmarked Openings</Text>
        {bookmarkedOpenings.length === 0 ? (
          <Text style={styles.emptyText}>No bookmarked openings.</Text>
        ) : (
          bookmarkedOpenings.map((o, i) => (
            <Pressable 
              key={i} 
              style={styles.openingRow}
              onPress={() => navigation.navigate('Openings', { initialUci: o.uci })}
            >
              <Text style={styles.openingName}>{o.name}</Text>
              <Text style={styles.ecoText}>{o.eco}</Text>
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  rating: {
    fontSize: 20,
    color: '#739552',
    marginTop: 10,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    paddingBottom: 5,
    marginBottom: 10,
  },
  emptyText: {
    color: '#aaa',
    fontStyle: 'italic',
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  historyText: {
    color: '#fff',
  },
  historyStatus: {
    fontWeight: 'bold',
  },
  won: { color: '#739552' },
  lost: { color: '#e53935' },
  openingRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  openingName: {
    color: '#fff',
    fontSize: 16,
  },
  ecoText: {
    color: '#739552',
    fontSize: 12,
  },
});
