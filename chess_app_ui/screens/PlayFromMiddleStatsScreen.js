import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useStore } from '../store/useStore';
import { aggregateByElo, GRADE_META } from '../utils/playFromMiddleStats';

function pct(count, total) {
  if (!total) return '0%';
  return `${Math.round((count / total) * 100)}%`;
}

export default function PlayFromMiddleStatsScreen({ navigation }) {
  const { playFromMiddleHistory } = useStore();
  const { totals, byElo } = aggregateByElo(playFromMiddleHistory);

  const positiveTotal = totals.brilliant + totals.best;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Overall Summary</Text>
      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <Text style={styles.totalValue}>{totals.total}</Text>
          <Text style={styles.totalLabel}>
            Total Games • Success Rate {pct(positiveTotal, totals.total)}
          </Text>
        </View>

        <View style={styles.kpiRow}>
          <View style={[styles.kpiBox, { borderColor: GRADE_META.brilliant.border, backgroundColor: GRADE_META.brilliant.bg }]}>
            <Text style={[styles.kpiValue, { color: GRADE_META.brilliant.color }]}>{totals.brilliant}</Text>
            <Text style={styles.kpiLabel}>!! Brilliant!</Text>
          </View>
          <View style={[styles.kpiBox, { borderColor: GRADE_META.best.border, backgroundColor: GRADE_META.best.bg }]}>
            <Text style={[styles.kpiValue, { color: GRADE_META.best.color }]}>{totals.best}</Text>
            <Text style={styles.kpiLabel}>Best</Text>
          </View>
          <View style={[styles.kpiBox, { borderColor: GRADE_META.wrong.border, backgroundColor: GRADE_META.wrong.bg }]}>
            <Text style={[styles.kpiValue, { color: GRADE_META.wrong.color }]}>{totals.wrong}</Text>
            <Text style={styles.kpiLabel}>Wrong</Text>
          </View>
        </View>
      </View>

      <Text style={styles.heading}>Results by Stockfish Level</Text>
      {byElo.map((row) => {
        const passed = row.brilliant + row.best;
        return (
          <View key={row.elo} style={styles.eloCard}>
            <View style={styles.eloHeader}>
              <Text style={styles.eloTitle}>Stockfish {row.elo}</Text>
              <Text style={styles.eloSubtitle}>
                {row.total} {row.total === 1 ? 'game' : 'games'} • Pass {pct(passed, row.total)}
              </Text>
            </View>

            {row.total > 0 && (
              <View style={styles.barTrack}>
                {row.brilliant > 0 && (
                  <View style={[styles.barSeg, { flex: row.brilliant, backgroundColor: GRADE_META.brilliant.border }]} />
                )}
                {row.best > 0 && (
                  <View style={[styles.barSeg, { flex: row.best, backgroundColor: GRADE_META.best.border }]} />
                )}
                {row.wrong > 0 && (
                  <View style={[styles.barSeg, { flex: row.wrong, backgroundColor: GRADE_META.wrong.border }]} />
                )}
              </View>
            )}

            <View style={styles.countRow}>
              <View style={styles.countCell}>
                <Text style={[styles.countNum, { color: GRADE_META.brilliant.color }]}>{row.brilliant}</Text>
                <Text style={styles.countTag}>!! Brilliant! ({pct(row.brilliant, row.total)})</Text>
              </View>
              <View style={styles.countCell}>
                <Text style={[styles.countNum, { color: GRADE_META.best.color }]}>{row.best}</Text>
                <Text style={styles.countTag}>Best ({pct(row.best, row.total)})</Text>
              </View>
              <View style={styles.countCell}>
                <Text style={[styles.countNum, { color: GRADE_META.wrong.color }]}>{row.wrong}</Text>
                <Text style={styles.countTag}>Wrong ({pct(row.wrong, row.total)})</Text>
              </View>
            </View>
          </View>
        );
      })}

      <Pressable style={styles.playBtn} onPress={() => navigation.navigate('PlayFromMiddle')}>
        <Text style={styles.playBtnText}>Back to Play from Middle</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  heading: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
    marginTop: 4,
  },
  summaryCard: {
    backgroundColor: '#1c1c1e',
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2d2d30',
  },
  summaryTop: {
    alignItems: 'center',
    marginBottom: 12,
  },
  totalValue: {
    color: '#fff',
    fontSize: 30,
    fontWeight: '800',
  },
  totalLabel: {
    color: '#aaa',
    fontSize: 13,
    marginTop: 2,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
  },
  kpiBox: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  kpiLabel: {
    color: '#ddd',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  eloCard: {
    backgroundColor: '#1c1c1e',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2d2d30',
  },
  eloHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  eloTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  eloSubtitle: {
    color: '#aaa',
    fontSize: 13,
    fontWeight: '600',
  },
  barTrack: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: '#2a2a2d',
    marginBottom: 12,
  },
  barSeg: {
    height: '100%',
  },
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  countCell: {
    flex: 1,
    alignItems: 'center',
  },
  countNum: {
    fontSize: 20,
    fontWeight: '800',
  },
  countTag: {
    color: '#bbb',
    fontSize: 11,
    marginTop: 2,
  },
  playBtn: {
    backgroundColor: '#739552',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  playBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
});
