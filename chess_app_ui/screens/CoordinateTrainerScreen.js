import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import HiddenBoard from '../components/HiddenBoard';
import { useStore } from '../store/useStore';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'];
const ALL_SQUARES = [];
for (const f of FILES) {
  for (const r of RANKS) {
    ALL_SQUARES.push(`${f}${r}`);
  }
}

export default function CoordinateTrainerScreen() {
  const { visualizationStats, recordCoordinateResult } = useStore();
  const coordStats = visualizationStats?.coordinateTrainer || {};

  const [drillType, setDrillType] = useState('find');
  const [mode, setMode] = useState('30s');
  const [perspective, setPerspective] = useState('w');
  const [showCoords, setShowCoords] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [targetSquare, setTargetSquare] = useState('');
  const [activeOrientation, setActiveOrientation] = useState('w');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestSessionStreak, setBestSessionStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [responseTimes, setResponseTimes] = useState([]);
  const [startTimeMs, setStartTimeMs] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [highlights, setHighlights] = useState({});
  const [selectedFile, setSelectedFile] = useState(null);

  const timerRef = useRef(null);

  const getRandomSquare = (exclude = '') => {
    let sq = ALL_SQUARES[Math.floor(Math.random() * ALL_SQUARES.length)];
    while (sq === exclude) {
      sq = ALL_SQUARES[Math.floor(Math.random() * ALL_SQUARES.length)];
    }
    return sq;
  };

  const getActiveOrientation = () => {
    if (perspective === 'random') {
      return Math.random() > 0.5 ? 'w' : 'b';
    }
    return perspective;
  };

  const startGame = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setScore(0);
    setStreak(0);
    setBestSessionStreak(0);
    setResponseTimes([]);
    setHighlights({});
    setSelectedFile(null);
    setGameOver(false);
    setActiveOrientation(getActiveOrientation());
    setTargetSquare(getRandomSquare());
    setStartTimeMs(Date.now());
    setIsPlaying(true);

    if (mode === '30s' || mode === '60s') {
      let remaining = mode === '30s' ? 30 : 60;
      setTimeLeft(remaining);
      timerRef.current = setInterval(() => {
        remaining -= 1;
        setTimeLeft(remaining);
        if (remaining <= 0) {
          endGame();
        }
      }, 1000);
    }
  };

  const endGame = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsPlaying(false);
    setGameOver(true);
  };

  useEffect(() => {
    if (gameOver) {
      const avgMs =
        responseTimes.length > 0
          ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
          : 0;
      recordCoordinateResult(mode, score, avgMs, bestSessionStreak);
    }
  }, [gameOver]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleSquarePress = (sq) => {
    if (!isPlaying || gameOver || drillType !== 'find') return;

    const elapsed = Date.now() - startTimeMs;
    setResponseTimes((prev) => [...prev, elapsed]);

    if (sq === targetSquare) {
      const nextScore = score + 1;
      const nextStreak = streak + 1;
      setScore(nextScore);
      setStreak(nextStreak);
      setBestSessionStreak((prev) => Math.max(prev, nextStreak));

      setHighlights({ [sq]: 'rgba(76, 175, 80, 0.7)' });
      setTimeout(() => setHighlights({}), 180);

      setTargetSquare(getRandomSquare(targetSquare));
      setActiveOrientation(getActiveOrientation());
      setStartTimeMs(Date.now());
    } else {
      setHighlights({ [sq]: 'rgba(229, 57, 53, 0.75)', [targetSquare]: 'rgba(76, 175, 80, 0.75)' });
      setTimeout(() => setHighlights({}), 450);

      if (mode === 'streak') {
        endGame();
      } else {
        setStreak(0);
        setTargetSquare(getRandomSquare(targetSquare));
        setActiveOrientation(getActiveOrientation());
        setStartTimeMs(Date.now());
      }
    }
  };

  const handleNameSelectFile = (file) => {
    if (!isPlaying || gameOver || drillType !== 'name') return;
    setSelectedFile(file);
  };

  const handleNameSelectRank = (rank) => {
    if (!isPlaying || gameOver || drillType !== 'name' || !selectedFile) return;
    const guess = `${selectedFile}${rank}`;
    const elapsed = Date.now() - startTimeMs;
    setResponseTimes((prev) => [...prev, elapsed]);

    if (guess === targetSquare) {
      const nextScore = score + 1;
      const nextStreak = streak + 1;
      setScore(nextScore);
      setStreak(nextStreak);
      setBestSessionStreak((prev) => Math.max(prev, nextStreak));

      setHighlights({ [targetSquare]: 'rgba(76, 175, 80, 0.8)' });
      setTimeout(() => setHighlights({}), 180);

      setSelectedFile(null);
      setTargetSquare(getRandomSquare(targetSquare));
      setActiveOrientation(getActiveOrientation());
      setStartTimeMs(Date.now());
    } else {
      setHighlights({ [guess]: 'rgba(229, 57, 53, 0.8)', [targetSquare]: 'rgba(76, 175, 80, 0.8)' });
      setTimeout(() => setHighlights({}), 450);
      setSelectedFile(null);

      if (mode === 'streak') {
        endGame();
      } else {
        setStreak(0);
        setTargetSquare(getRandomSquare(targetSquare));
        setActiveOrientation(getActiveOrientation());
        setStartTimeMs(Date.now());
      }
    }
  };

  const boardHighlights = {
    ...highlights,
    ...(drillType === 'name' && targetSquare
      ? { [targetSquare]: highlights[targetSquare] || 'rgba(59, 130, 246, 0.75)' }
      : {}),
  };

  const avgTimeDisplay =
    responseTimes.length > 0
      ? (responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length / 1000).toFixed(2)
      : '0.00';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Best 30s</Text>
          <Text style={styles.statVal}>{coordStats.highScore30s || 0}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Best Streak</Text>
          <Text style={styles.statVal}>{coordStats.bestStreak || 0}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Avg Speed</Text>
          <Text style={styles.statVal}>
            {coordStats.avgResponseTimeMs ? `${coordStats.avgResponseTimeMs}ms` : '--'}
          </Text>
        </View>
      </View>

      {!isPlaying && (
        <View style={styles.settingsCard}>
          <View style={styles.settingGroup}>
            <Text style={styles.settingLabel}>Drill Type:</Text>
            <View style={styles.chipRow}>
              <Pressable
                style={[styles.chip, drillType === 'find' && styles.chipActive]}
                onPress={() => setDrillType('find')}
              >
                <Text style={[styles.chipText, drillType === 'find' && styles.chipTextActive]}>
                  Find Square (Tap Board)
                </Text>
              </Pressable>
              <Pressable
                style={[styles.chip, drillType === 'name' && styles.chipActive]}
                onPress={() => setDrillType('name')}
              >
                <Text style={[styles.chipText, drillType === 'name' && styles.chipTextActive]}>
                  Name Square (Select Coord)
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.settingGroup}>
            <Text style={styles.settingLabel}>Mode:</Text>
            <View style={styles.chipRow}>
              {[
                { id: '30s', label: '30s Speed' },
                { id: '60s', label: '60s Speed' },
                { id: 'streak', label: 'Endless Streak' },
              ].map((opt) => (
                <Pressable
                  key={opt.id}
                  style={[styles.chip, mode === opt.id && styles.chipActive]}
                  onPress={() => setMode(opt.id)}
                >
                  <Text style={[styles.chipText, mode === opt.id && styles.chipTextActive]}>{opt.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.settingGroup}>
            <Text style={styles.settingLabel}>Perspective:</Text>
            <View style={styles.chipRow}>
              {[
                { id: 'w', label: 'White' },
                { id: 'b', label: 'Black' },
                { id: 'random', label: 'Random' },
              ].map((opt) => (
                <Pressable
                  key={opt.id}
                  style={[styles.chip, perspective === opt.id && styles.chipActive]}
                  onPress={() => setPerspective(opt.id)}
                >
                  <Text style={[styles.chipText, perspective === opt.id && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.settingGroup}>
            <Text style={styles.settingLabel}>Board Labels:</Text>
            <View style={styles.chipRow}>
              <Pressable
                style={[styles.chip, showCoords && styles.chipActive]}
                onPress={() => setShowCoords(true)}
              >
                <Text style={[styles.chipText, showCoords && styles.chipTextActive]}>Shown (Normal)</Text>
              </Pressable>
              <Pressable
                style={[styles.chip, !showCoords && styles.chipActive]}
                onPress={() => setShowCoords(false)}
              >
                <Text style={[styles.chipText, !showCoords && styles.chipTextActive]}>Hidden (Harder)</Text>
              </Pressable>
            </View>
          </View>

          <Pressable style={styles.startBtn} onPress={startGame}>
            <Text style={styles.startBtnText}>Start Training</Text>
          </Pressable>
        </View>
      )}

      {isPlaying && (
        <View style={styles.gameActiveBar}>
          <View style={styles.gameInfoCol}>
            <Text style={styles.gameInfoLabel}>Score</Text>
            <Text style={styles.gameInfoVal}>{score}</Text>
          </View>

          <View style={styles.targetDisplay}>
            {drillType === 'find' ? (
              <>
                <Text style={styles.targetPrompt}>Tap square:</Text>
                <Text style={styles.targetHighlight}>{targetSquare.toUpperCase()}</Text>
              </>
            ) : (
              <>
                <Text style={styles.targetPrompt}>Name highlighted square:</Text>
                <Text style={styles.targetHighlight}>
                  {selectedFile ? `${selectedFile.toUpperCase()}...` : '??'}
                </Text>
              </>
            )}
          </View>

          <View style={styles.gameInfoCol}>
            <Text style={styles.gameInfoLabel}>{mode === 'streak' ? 'Streak' : 'Time'}</Text>
            <Text style={styles.gameInfoVal}>{mode === 'streak' ? `🔥 ${streak}` : `${timeLeft}s`}</Text>
          </View>
        </View>
      )}

      <View style={styles.boardContainer}>
        <HiddenBoard
          board={null}
          state="blanked"
          orientation={activeOrientation}
          onSquarePress={handleSquarePress}
          highlightSquares={boardHighlights}
          showCoordinates={showCoords}
        />
      </View>

      {isPlaying && drillType === 'name' && (
        <View style={styles.keypadContainer}>
          <Text style={styles.keypadHint}>1. Pick File (a-h), 2. Pick Rank (1-8):</Text>
          <View style={styles.keyRow}>
            {FILES.map((f) => (
              <Pressable
                key={f}
                style={[styles.keyBtn, selectedFile === f && styles.keyBtnActive]}
                onPress={() => handleNameSelectFile(f)}
              >
                <Text style={[styles.keyBtnText, selectedFile === f && styles.keyBtnTextActive]}>{f}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.keyRow}>
            {RANKS.map((r) => (
              <Pressable
                key={r}
                style={[styles.keyBtn, !selectedFile && styles.keyBtnDisabled]}
                onPress={() => handleNameSelectRank(r)}
                disabled={!selectedFile}
              >
                <Text style={styles.keyBtnText}>{r}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {gameOver && (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Drill Complete! 🎉</Text>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryItemLabel}>Total Squares</Text>
              <Text style={styles.summaryItemVal}>{score}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryItemLabel}>Avg Response</Text>
              <Text style={styles.summaryItemVal}>{avgTimeDisplay}s</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryItemLabel}>Best Streak</Text>
              <Text style={styles.summaryItemVal}>🔥 {bestSessionStreak}</Text>
            </View>
          </View>
          <Pressable style={styles.startBtn} onPress={startGame}>
            <Text style={styles.startBtnText}>Play Again</Text>
          </Pressable>
        </View>
      )}

      {isPlaying && (
        <Pressable style={styles.stopBtn} onPress={endGame}>
          <Text style={styles.stopBtnText}>End Drill</Text>
        </Pressable>
      )}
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
    alignItems: 'center',
    paddingBottom: 40,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 12,
  },
  statBox: {
    backgroundColor: '#1e1e1e',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
    flex: 1,
    marginHorizontal: 4,
  },
  statLabel: {
    color: '#888',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  statVal: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 2,
  },
  settingsCard: {
    backgroundColor: '#1c1c1e',
    borderRadius: 12,
    padding: 16,
    width: '100%',
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 14,
  },
  settingGroup: {
    marginBottom: 12,
  },
  settingLabel: {
    color: '#aaa',
    fontSize: 13,
    marginBottom: 6,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#2c2c2e',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#444',
  },
  chipActive: {
    backgroundColor: '#739552',
    borderColor: '#739552',
  },
  chipText: {
    color: '#aaa',
    fontSize: 12,
  },
  chipTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  startBtn: {
    backgroundColor: '#739552',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  startBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  gameActiveBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    backgroundColor: '#242426',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#444',
  },
  gameInfoCol: {
    alignItems: 'center',
    minWidth: 50,
  },
  gameInfoLabel: {
    color: '#888',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  gameInfoVal: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  targetDisplay: {
    alignItems: 'center',
  },
  targetPrompt: {
    color: '#ccc',
    fontSize: 12,
  },
  targetHighlight: {
    color: '#f6ad55',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 2,
  },
  boardContainer: {
    marginVertical: 4,
  },
  keypadContainer: {
    width: '100%',
    marginTop: 12,
    alignItems: 'center',
  },
  keypadHint: {
    color: '#888',
    fontSize: 12,
    marginBottom: 6,
  },
  keyRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 8,
    width: '100%',
  },
  keyBtn: {
    backgroundColor: '#2c2c2e',
    borderWidth: 1,
    borderColor: '#444',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 6,
    flex: 1,
    alignItems: 'center',
  },
  keyBtnActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#60a5fa',
  },
  keyBtnDisabled: {
    opacity: 0.4,
  },
  keyBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  keyBtnTextActive: {
    color: '#fff',
  },
  summaryCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 18,
    width: '100%',
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#3b82f6',
    alignItems: 'center',
  },
  summaryTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 14,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryItemLabel: {
    color: '#94a3b8',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  summaryItemVal: {
    color: '#38bdf8',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 2,
  },
  stopBtn: {
    backgroundColor: '#333',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginTop: 14,
  },
  stopBtnText: {
    color: '#ff6b6b',
    fontSize: 13,
    fontWeight: 'bold',
  },
});
