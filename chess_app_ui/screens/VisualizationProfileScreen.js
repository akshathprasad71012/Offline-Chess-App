import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useStore } from '../store/useStore';

export default function VisualizationProfileScreen() {
  const { visualizationStats, resetVisualizationStats } = useStore();

  const blind = visualizationStats?.blindPuzzles || {};
  const coord = visualizationStats?.coordinateTrainer || {};
  const recon = visualizationStats?.positionReconstruction || {};
  const pgn = visualizationStats?.pgnReplay || {};

  const blindSolvePct =
    blind.totalAttempted > 0 ? Math.round((blind.solved / blind.totalAttempted) * 100) : 0;
  const pgnAccPct = pgn.totalDrills > 0 ? Math.round((pgn.solved / pgn.totalDrills) * 100) : 0;

  const handleReset = () => {
    Alert.alert(
      'Reset Visualization Stats',
      'Are you sure you want to reset all your chess visualization training history and ratings?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset All', style: 'destructive', onPress: () => resetVisualizationStats() },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>Visualization Profile</Text>
        <Text style={styles.subtitle}>Track your mental chessboard mastery</Text>
      </View>

      <View style={styles.kpiGrid}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiValue}>{blind.rating || 1400}</Text>
          <Text style={styles.kpiLabel}>Blind Rating</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiValue}>{coord.highScore30s || 0}</Text>
          <Text style={styles.kpiLabel}>30s Coord Record</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiValue}>{recon.avgAccuracy || 0}%</Text>
          <Text style={styles.kpiLabel}>Avg Recon Acc</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiValue}>{pgnAccPct}%</Text>
          <Text style={styles.kpiLabel}>PGN Replay Acc</Text>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionIcon}>🧩</Text>
          <Text style={styles.sectionTitle}>Blind Puzzle Mode</Text>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>{blind.rating || 1400}</Text>
            <Text style={styles.statDesc}>Visual Elo</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>🔥 {blind.currentStreak || 0}</Text>
            <Text style={styles.statDesc}>Current Streak</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>{blind.bestStreak || 0}</Text>
            <Text style={styles.statDesc}>Best Streak</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>
              {blind.solved || 0}/{blind.totalAttempted || 0}
            </Text>
            <Text style={styles.statDesc}>Solved ({blindSolvePct}%)</Text>
          </View>
        </View>
        {blind.history && blind.history.length > 0 && (
          <View style={styles.historyList}>
            <Text style={styles.historyHeader}>Recent Blind Puzzles:</Text>
            {blind.history.slice(0, 4).map((item, idx) => (
              <View key={idx} style={styles.historyRow}>
                <Text style={styles.historyText}>
                  Elo {item.puzzleRating} • ⏱️ {item.studySeconds ? `${item.studySeconds}s` : '<1s'}
                </Text>
                <Text style={[styles.historyStatus, item.won ? styles.won : styles.lost]}>
                  {item.won ? 'Solved' : 'Failed'}
                </Text>
              </View>
            ))}
          </View>
        )}
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Average Memorization Time:</Text>
          <Text style={styles.detailValue}>{blind.avgStudySeconds ? `${blind.avgStudySeconds}s` : '--'}</Text>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionIcon}>🎯</Text>
          <Text style={styles.sectionTitle}>Coordinate Trainer</Text>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>{coord.highScore30s || 0}</Text>
            <Text style={styles.statDesc}>Best 30s</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>{coord.highScore60s || 0}</Text>
            <Text style={styles.statDesc}>Best 60s</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>🔥 {coord.bestStreak || 0}</Text>
            <Text style={styles.statDesc}>Max Streak</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>
              {coord.avgResponseTimeMs ? `${coord.avgResponseTimeMs}ms` : '--'}
            </Text>
            <Text style={styles.statDesc}>Avg Speed</Text>
          </View>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Total Squares Practiced:</Text>
          <Text style={styles.detailValue}>{coord.totalPracticed || 0}</Text>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionIcon}>🧠</Text>
          <Text style={styles.sectionTitle}>Position Reconstruction</Text>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>{recon.avgAccuracy || 0}%</Text>
            <Text style={styles.statDesc}>Avg Accuracy</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>{recon.bestAccuracy || 0}%</Text>
            <Text style={styles.statDesc}>Best Accuracy</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>{recon.totalPositions || 0}</Text>
            <Text style={styles.statDesc}>Positions</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>🔥 {recon.currentStreak || 0}</Text>
            <Text style={styles.statDesc}>90%+ Streak</Text>
          </View>
        </View>
        {recon.history && recon.history.length > 0 && (
          <View style={styles.historyList}>
            <Text style={styles.historyHeader}>Recent Reconstructions:</Text>
            {recon.history.slice(0, 4).map((item, idx) => (
              <View key={idx} style={styles.historyRow}>
                <Text style={styles.historyText}>
                  Acc: {item.accuracyPercent}% ({item.correctPieces}/{item.totalPieces}) • ⏱️{' '}
                  {item.studySeconds ? `${item.studySeconds}s` : '<1s'}
                </Text>
                <Text style={[styles.historyStatus, item.accuracyPercent >= 80 ? styles.won : styles.lost]}>
                  {item.accuracyPercent >= 80 ? 'Mastered' : 'Reviewed'}
                </Text>
              </View>
            ))}
          </View>
        )}
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Average Memorization Time:</Text>
          <Text style={styles.detailValue}>{recon.avgStudySeconds ? `${recon.avgStudySeconds}s` : '--'}</Text>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionIcon}>📜</Text>
          <Text style={styles.sectionTitle}>PGN-Only Replay</Text>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>
              {pgn.solved || 0}/{pgn.totalDrills || 0}
            </Text>
            <Text style={styles.statDesc}>Drills Solved</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>{pgnAccPct}%</Text>
            <Text style={styles.statDesc}>Accuracy</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>🔥 {pgn.currentStreak || 0}</Text>
            <Text style={styles.statDesc}>Current Streak</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>{pgn.bestStreak || 0}</Text>
            <Text style={styles.statDesc}>Best Streak</Text>
          </View>
        </View>
        {pgn.history && pgn.history.length > 0 && (
          <View style={styles.historyList}>
            <Text style={styles.historyHeader}>Recent PGN Replays:</Text>
            {pgn.history.slice(0, 4).map((item, idx) => (
              <View key={idx} style={styles.historyRow}>
                <Text style={styles.historyText}>
                  {item.questionType === 'square' ? 'Square Query' : 'Piece Query'} • ⏱️{' '}
                  {item.studySeconds ? `${item.studySeconds}s` : '<1s'}
                </Text>
                <Text style={[styles.historyStatus, item.won ? styles.won : styles.lost]}>
                  {item.won ? 'Correct' : 'Missed'}
                </Text>
              </View>
            ))}
          </View>
        )}
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Average Start Study Time:</Text>
          <Text style={styles.detailValue}>{pgn.avgStudySeconds ? `${pgn.avgStudySeconds}s` : '--'}</Text>
        </View>
      </View>

      <Pressable style={styles.resetBtn} onPress={handleReset}>
        <Text style={styles.resetBtnText}>Reset Visualization Data</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 16,
    alignItems: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 26,
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#888',
    fontSize: 13,
    marginTop: 4,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  kpiCard: {
    backgroundColor: '#1e1e1e',
    flex: 1,
    minWidth: '45%',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
  },
  kpiValue: {
    color: '#739552',
    fontSize: 22,
    fontWeight: '900',
  },
  kpiLabel: {
    color: '#aaa',
    fontSize: 11,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  sectionCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2d2d2d',
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionIcon: {
    fontSize: 20,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  statCol: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  statDesc: {
    color: '#777',
    fontSize: 11,
    marginTop: 2,
    textAlign: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#282828',
  },
  detailLabel: {
    color: '#aaa',
    fontSize: 12,
  },
  detailValue: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  historyList: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#282828',
  },
  historyHeader: {
    color: '#888',
    fontSize: 12,
    marginBottom: 6,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  historyText: {
    color: '#ccc',
    fontSize: 12,
  },
  historyStatus: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  won: {
    color: '#739552',
  },
  lost: {
    color: '#e53935',
  },
  resetBtn: {
    backgroundColor: '#261818',
    borderColor: '#5c2222',
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  resetBtnText: {
    color: '#ff6b6b',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
