import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, SafeAreaView } from 'react-native';
import { useStore } from '../store/useStore';
import VisualizationProfileScreen from './VisualizationProfileScreen';

const DENSITY_OPTIONS = [
  {
    key: 'sparse',
    label: '🟢 Sparse',
    countDesc: '4–10 pcs',
    desc: 'Minimal overload — perfect starting point for building visualization muscles.',
  },
  {
    key: 'medium',
    label: '🟡 Medium',
    countDesc: '11–16 pcs',
    desc: 'Simplified middlegames & endgame tactical scenarios.',
  },
  {
    key: 'complex',
    label: '🔴 Complex',
    countDesc: '17+ pcs',
    desc: 'Dense positions with intricate multi-piece interactions.',
  },
  {
    key: 'all',
    label: '⚪ All',
    countDesc: 'Any count',
    desc: 'Full puzzle database without piece count constraints.',
  },
];

export default function VisualizationHubScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState('drills');
  const { visualizationStats, densityPreference, setDensityPreference } = useStore();

  const blind = visualizationStats?.blindPuzzles || {};
  const coord = visualizationStats?.coordinateTrainer || {};
  const recon = visualizationStats?.positionReconstruction || {};
  const pgn = visualizationStats?.pgnReplay || {};

  const activeDensity = densityPreference || 'sparse';
  const activeOption = DENSITY_OPTIONS.find((opt) => opt.key === activeDensity) || DENSITY_OPTIONS[0];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.tabBar}>
        <Pressable
          style={[styles.tabBtn, activeTab === 'drills' && styles.tabBtnActive]}
          onPress={() => setActiveTab('drills')}
        >
          <Text style={[styles.tabBtnText, activeTab === 'drills' && styles.tabBtnTextActive]}>
            🥋 Training Drills
          </Text>
        </Pressable>

        <Pressable
          style={[styles.tabBtn, activeTab === 'profile' && styles.tabBtnActive]}
          onPress={() => setActiveTab('profile')}
        >
          <Text style={[styles.tabBtnText, activeTab === 'profile' && styles.tabBtnTextActive]}>
            📊 Profile & Stats
          </Text>
        </Pressable>
      </View>

      {activeTab === 'profile' ? (
        <VisualizationProfileScreen />
      ) : (
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <View style={styles.introHeader}>
            <Text style={styles.introTitle}>Chess Visualization Hub</Text>
            <Text style={styles.introSubtitle}>
              Master seeing full boards, squares, and deep moves accurately in your mind.
            </Text>
          </View>

          <View style={styles.densityCard}>
            <View style={styles.densityHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.densityTitle}>🧩 Position Density (Piece Count)</Text>
                <Text style={styles.densitySubtitle}>
                  Filters positions for Blind Puzzles & Position Reconstruction:
                </Text>
              </View>
              <View style={styles.densityActiveBadge}>
                <Text style={styles.densityActiveBadgeText}>{activeDensity.toUpperCase()}</Text>
              </View>
            </View>

            <View style={styles.densityGrid}>
              {DENSITY_OPTIONS.map((opt) => {
                const isSelected = activeDensity === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    style={[styles.densityChip, isSelected && styles.densityChipActive]}
                    onPress={() => setDensityPreference(opt.key)}
                  >
                    <Text style={[styles.densityChipLabel, isSelected && styles.densityChipLabelActive]}>
                      {opt.label}
                    </Text>
                    <Text style={[styles.densityChipCount, isSelected && styles.densityChipCountActive]}>
                      {opt.countDesc}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.densityExplanation}>{activeOption.desc}</Text>
          </View>

          <Pressable style={styles.drillCard} onPress={() => navigation.navigate('BlindPuzzle')}>
            <View style={styles.drillCardHeader}>
              <View style={styles.titleIconRow}>
                <Text style={styles.drillIcon}>🧩</Text>
                <View>
                  <Text style={styles.drillTitle}>Blind Puzzle Mode</Text>
                  <Text style={styles.drillSub}>Solve from mental memory</Text>
                </View>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Elo {blind.rating || 1400}</Text>
              </View>
            </View>
            <Text style={styles.drillDesc}>
              Study the board untimed, then tap "I'm Ready". The board vanishes and you solve blindfolded by entering
              moves in SAN notation.
            </Text>
            <View style={styles.cardFooter}>
              <Text style={styles.footerStreak}>
                🔥 Streak: {blind.currentStreak || 0}  •  ⏱️ Avg Study:{' '}
                {blind.avgStudySeconds ? `${blind.avgStudySeconds}s` : '--'}
              </Text>
              <Text style={styles.playText}>Play Drill ›</Text>
            </View>
          </Pressable>

          <Pressable style={styles.drillCard} onPress={() => navigation.navigate('CoordinateTrainer')}>
            <View style={styles.drillCardHeader}>
              <View style={styles.titleIconRow}>
                <Text style={styles.drillIcon}>🎯</Text>
                <View>
                  <Text style={styles.drillTitle}>Coordinate Trainer</Text>
                  <Text style={styles.drillSub}>Instant square recognition</Text>
                </View>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Best {coord.highScore30s || 0} in 30s</Text>
              </View>
            </View>
            <Text style={styles.drillDesc}>
              Pure reflex speed drills: tap target coordinates on a blank board or name highlighted squares. Builds
              instantaneous board orientation.
            </Text>
            <View style={styles.cardFooter}>
              <Text style={styles.footerStreak}>
                Speed: {coord.avgResponseTimeMs ? `${coord.avgResponseTimeMs}ms` : '--'}  •  Best:{' '}
                {coord.highScore30s || 0}
              </Text>
              <Text style={styles.playText}>Play Drill ›</Text>
            </View>
          </Pressable>

          <Pressable style={styles.drillCard} onPress={() => navigation.navigate('PositionReconstruction')}>
            <View style={styles.drillCardHeader}>
              <View style={styles.titleIconRow}>
                <Text style={styles.drillIcon}>🧠</Text>
                <View>
                  <Text style={styles.drillTitle}>Position Reconstruction</Text>
                  <Text style={styles.drillSub}>Rebuild boards from memory</Text>
                </View>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Avg {recon.avgAccuracy || 0}% Acc</Text>
              </View>
            </View>
            <Text style={styles.drillDesc}>
              Take all the time you need to absorb the position, then press "I'm Ready". Reconstruct it piece-by-piece
              from memory and get graded against the true FEN.
            </Text>
            <View style={styles.cardFooter}>
              <Text style={styles.footerStreak}>
                Studied: {recon.totalPositions || 0}  •  ⏱️ Avg Study:{' '}
                {recon.avgStudySeconds ? `${recon.avgStudySeconds}s` : '--'}
              </Text>
              <Text style={styles.playText}>Play Drill ›</Text>
            </View>
          </Pressable>

          <Pressable style={styles.drillCard} onPress={() => navigation.navigate('PgnReplay')}>
            <View style={styles.drillCardHeader}>
              <View style={styles.titleIconRow}>
                <Text style={styles.drillIcon}>📜</Text>
                <View>
                  <Text style={styles.drillTitle}>PGN-Only Replay</Text>
                  <Text style={styles.drillSub}>Track moves without a board</Text>
                </View>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Solved {pgn.solved || 0}</Text>
              </View>
            </View>
            <Text style={styles.drillDesc}>
              Inspect the starting position untimed, then follow master games blindly in SAN notation. Test yourself at
              checkpoint plies on piece locations.
            </Text>
            <View style={styles.cardFooter}>
              <Text style={styles.footerStreak}>
                🔥 Streak: {pgn.currentStreak || 0}  •  ⏱️ Avg Study:{' '}
                {pgn.avgStudySeconds ? `${pgn.avgStudySeconds}s` : '--'}
              </Text>
              <Text style={styles.playText}>Play Drill ›</Text>
            </View>
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#1c1c1e',
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 8,
    borderRadius: 8,
    padding: 3,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  tabBtnActive: {
    backgroundColor: '#2c2c2e',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  tabBtnText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '600',
  },
  tabBtnTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  introHeader: {
    marginBottom: 16,
  },
  introTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  introSubtitle: {
    color: '#aaa',
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  densityCard: {
    backgroundColor: '#181f18',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2e4a2e',
  },
  densityHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  densityTitle: {
    color: '#e2f0d9',
    fontSize: 15,
    fontWeight: 'bold',
  },
  densitySubtitle: {
    color: '#8fad88',
    fontSize: 12,
    marginTop: 2,
  },
  densityActiveBadge: {
    backgroundColor: '#274e27',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#488c48',
  },
  densityActiveBadgeText: {
    color: '#86efac',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  densityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  densityChip: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#333',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
  },
  densityChipActive: {
    backgroundColor: '#22543d',
    borderColor: '#48bb78',
  },
  densityChipLabel: {
    color: '#bbb',
    fontSize: 12,
    fontWeight: '700',
  },
  densityChipLabelActive: {
    color: '#fff',
  },
  densityChipCount: {
    color: '#666',
    fontSize: 10,
    marginTop: 2,
  },
  densityChipCountActive: {
    color: '#9ae6b4',
    fontWeight: '600',
  },
  densityExplanation: {
    color: '#a3b899',
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 2,
  },
  drillCard: {
    backgroundColor: '#1c1c1e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#2e2e30',
  },
  drillCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  titleIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  drillIcon: {
    fontSize: 28,
  },
  drillTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
  },
  drillSub: {
    color: '#739552',
    fontSize: 12,
    marginTop: 1,
  },
  badge: {
    backgroundColor: '#262626',
    borderWidth: 1,
    borderColor: '#444',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  badgeText: {
    color: '#f6ad55',
    fontSize: 11,
    fontWeight: 'bold',
  },
  drillDesc: {
    color: '#aaa',
    fontSize: 13,
    lineHeight: 18,
    marginVertical: 6,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#282828',
  },
  footerStreak: {
    color: '#888',
    fontSize: 12,
  },
  playText: {
    color: '#739552',
    fontSize: 13,
    fontWeight: 'bold',
  },
});
