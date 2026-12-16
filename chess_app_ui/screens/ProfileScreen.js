import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useStore } from '../store/useStore';
import { getHistoryEntryGrade, GRADE_META } from '../utils/playFromMiddleStats';

export default function ProfileScreen({ navigation }) {
  const { userRating, puzzleHistory, bookmarkedOpenings, playFromMiddleHistory } = useStore();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.rating}>Elo Rating: {userRating}</Text>
      </View>

      <Pressable style={styles.vizCardBtn} onPress={() => navigation.navigate('Visualization')}>
        <Text style={styles.vizCardTitle}>🧠 Chess Visualization Hub</Text>
        <Text style={styles.vizCardSub}>View blindfold ratings, streaks & drill metrics ›</Text>
      </Pressable>

      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitleInline}>Play from Middle History</Text>
          <Pressable onPress={() => navigation.navigate('PlayFromMiddleStats')}>
            <Text style={styles.statsLink}>Level Stats ›</Text>
          </Pressable>
        </View>
        {!playFromMiddleHistory || playFromMiddleHistory.length === 0 ? (
          <Text style={styles.emptyText}>No middlegame/endgame sessions played yet.</Text>
        ) : (
          playFromMiddleHistory.slice(0, 8).map((item, i) => {
            const gradeMeta = GRADE_META[getHistoryEntryGrade(item)] || GRADE_META.wrong;
            return (
              <Pressable
                key={i}
                style={styles.historyRow}
                onPress={() => navigation.navigate('PlayFromMiddle', { revisitEntry: item })}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={styles.historyText} numberOfLines={1}>
                    {item.category} • vs SF {item.targetElo} ({item.bestOutcome})
                  </Text>
                  {!!item.openingName && (
                    <Text style={styles.ecoText} numberOfLines={1}>
                      {item.openingName}
                    </Text>
                  )}
                </View>
                <Text style={[styles.historyStatus, { color: gradeMeta.color }]}>
                  {gradeMeta.badge}
                </Text>
              </Pressable>
            );
          })
        )}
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
  vizCardBtn: {
    backgroundColor: '#1c1c1e',
    borderRadius: 10,
    padding: 14,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#4361ee',
  },
  vizCardTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  vizCardSub: {
    color: '#aaa',
    fontSize: 12,
    marginTop: 4,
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
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    paddingBottom: 5,
    marginBottom: 10,
  },
  sectionTitleInline: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  statsLink: {
    color: '#72efdd',
    fontSize: 13,
    fontWeight: '700',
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
