import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Chess } from 'chess.js';
import HiddenBoard from '../components/HiddenBoard';
import { getRandomPuzzle } from '../utils/db';
import { useStore } from '../store/useStore';
import WP from '../assets/pieces/wP.svg';
import WN from '../assets/pieces/wN.svg';
import WB from '../assets/pieces/wB.svg';
import WR from '../assets/pieces/wR.svg';
import WQ from '../assets/pieces/wQ.svg';
import WK from '../assets/pieces/wK.svg';
import BP from '../assets/pieces/bP.svg';
import BN from '../assets/pieces/bN.svg';
import BB from '../assets/pieces/bB.svg';
import BR from '../assets/pieces/bR.svg';
import BQ from '../assets/pieces/bQ.svg';
import BK from '../assets/pieces/bK.svg';

const PieceIcons = {
  wP: WP,
  wN: WN,
  wB: WB,
  wR: WR,
  wQ: WQ,
  wK: WK,
  bP: BP,
  bN: BN,
  bB: BB,
  bR: BR,
  bQ: BQ,
  bK: BK,
};

const WHITE_PALETTE = [
  { key: 'wP', color: 'w', type: 'p' },
  { key: 'wN', color: 'w', type: 'n' },
  { key: 'wB', color: 'w', type: 'b' },
  { key: 'wR', color: 'w', type: 'r' },
  { key: 'wQ', color: 'w', type: 'q' },
  { key: 'wK', color: 'w', type: 'k' },
];

const BLACK_PALETTE = [
  { key: 'bP', color: 'b', type: 'p' },
  { key: 'bN', color: 'b', type: 'n' },
  { key: 'bB', color: 'b', type: 'b' },
  { key: 'bR', color: 'b', type: 'r' },
  { key: 'bQ', color: 'b', type: 'q' },
  { key: 'bK', color: 'b', type: 'k' },
];

const DENSITY_RANGES = {
  sparse: [3, 10],
  medium: [11, 16],
  complex: [17, 32],
  all: null,
};

export default function PositionReconstructionScreen({ db }) {
  const { visualizationStats, recordReconstructionResult, densityPreference, setDensityPreference } = useStore();
  const reconStats = visualizationStats?.positionReconstruction || {};

  const [targetFen, setTargetFen] = useState(null);
  const [chess] = useState(() => new Chess());
  const [targetBoard, setTargetBoard] = useState(null);
  const [targetPieceCount, setTargetPieceCount] = useState(0);
  const [phase, setPhase] = useState('inspecting');
  const [studySeconds, setStudySeconds] = useState(0);
  const [recordedStudyTime, setRecordedStudyTime] = useState(0);
  const [density, setDensity] = useState(densityPreference || 'sparse');
  const [placedPieces, setPlacedPieces] = useState({});
  const [selectedTool, setSelectedTool] = useState('wP');
  const [scoreResult, setScoreResult] = useState(null);
  const [reviewHighlights, setReviewHighlights] = useState({});
  const [ghostPieces, setGhostPieces] = useState(null);

  const timerRef = useRef(null);

  const loadNewPosition = async (overrideDensity = null) => {
    if (timerRef.current) clearInterval(timerRef.current);

    setPlacedPieces({});
    setSelectedTool('wP');
    setScoreResult(null);
    setReviewHighlights({});
    setGhostPieces(null);
    setPhase('inspecting');
    setStudySeconds(0);
    setRecordedStudyTime(0);

    const activeDensity = overrideDensity !== null ? overrideDensity : density;
    const pieceRange = DENSITY_RANGES[activeDensity] || null;

    try {
      const p = await getRandomPuzzle(db, null, 200, pieceRange);
      if (p) {
        setTargetFen(p.FEN);
        chess.load(p.FEN);
        const boardArr = chess.board();
        setTargetBoard(boardArr);

        let count = 0;
        for (let r = 0; r < 8; r++) {
          for (let f = 0; f < 8; f++) {
            if (boardArr[r][f]) count += 1;
          }
        }
        setTargetPieceCount(count);

        let elapsed = 0;
        timerRef.current = setInterval(() => {
          elapsed += 1;
          setStudySeconds(elapsed);
        }, 1000);
      }
    } catch (err) {
      console.error('Failed to load reconstruction position:', err);
    }
  };

  const handleDensityChange = (newDensity) => {
    setDensity(newDensity);
    setDensityPreference(newDensity);
    loadNewPosition(newDensity);
  };

  useEffect(() => {
    loadNewPosition();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startPlacementPhase = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    const finalStudy = studySeconds || 1;
    setRecordedStudyTime(finalStudy);
    setPhase('placing');
  };

  const handleSquarePress = (square) => {
    if (phase !== 'placing') return;

    setPlacedPieces((prev) => {
      const existing = prev[square];
      if (selectedTool === 'eraser') {
        if (!existing) return prev;
        const copy = { ...prev };
        delete copy[square];
        return copy;
      }

      const color = selectedTool[0];
      const type = selectedTool[1].toLowerCase();
      if (existing && existing.color === color && existing.type === type) {
        const copy = { ...prev };
        delete copy[square];
        return copy;
      }

      return { ...prev, [square]: { color, type } };
    });
  };

  const handleClearAll = () => {
    setPlacedPieces({});
  };

  const handleSubmitReconstruction = () => {
    if (phase !== 'placing' || !targetBoard) return;

    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];

    const highlights = {};
    const ghosts = {};
    let correctCount = 0;
    let falsePositiveCount = 0;

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const sq = `${files[f]}${ranks[r]}`;
        const target = targetBoard[r][f];
        const placed = placedPieces[sq];

        if (target && placed) {
          if (target.color === placed.color && target.type === placed.type) {
            correctCount += 1;
            highlights[sq] = 'rgba(76, 175, 80, 0.65)';
          } else {
            falsePositiveCount += 1;
            highlights[sq] = 'rgba(229, 57, 53, 0.65)';
            ghosts[sq] = target;
          }
        } else if (target && !placed) {
          highlights[sq] = 'rgba(234, 179, 8, 0.55)';
          ghosts[sq] = target;
        } else if (!target && placed) {
          falsePositiveCount += 1;
          highlights[sq] = 'rgba(229, 57, 53, 0.65)';
        }
      }
    }

    const accuracy =
      targetPieceCount > 0
        ? Math.max(0, Math.round(((correctCount - falsePositiveCount * 0.5) / targetPieceCount) * 100))
        : 0;

    setScoreResult({
      correctCount,
      targetPieceCount,
      accuracy,
      falsePositiveCount,
    });
    setReviewHighlights(highlights);
    setGhostPieces(ghosts);
    setPhase('reviewed');

    recordReconstructionResult(accuracy, correctCount, targetPieceCount, recordedStudyTime);
  };

  const placedCount = Object.keys(placedPieces).length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Avg Accuracy</Text>
          <Text style={styles.statVal}>{reconStats.avgAccuracy || 0}%</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Avg Study</Text>
          <Text style={styles.statVal}>
            {reconStats.avgStudySeconds ? `${reconStats.avgStudySeconds}s` : '--'}
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Target Pieces</Text>
          <Text style={styles.statVal}>{targetPieceCount}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Positions</Text>
          <Text style={styles.statVal}>{reconStats.totalPositions || 0}</Text>
        </View>
      </View>

      <View style={styles.densityRow}>
        <Text style={styles.densityLabel}>Density:</Text>
        {[
          { id: 'sparse', label: 'Sparse (4-10)' },
          { id: 'medium', label: 'Medium (11-16)' },
          { id: 'complex', label: 'Complex (17+)' },
          { id: 'all', label: 'All' },
        ].map((opt) => (
          <Pressable
            key={opt.id}
            style={[styles.densityChip, density === opt.id && styles.densityChipActive]}
            onPress={() => handleDensityChange(opt.id)}
          >
            <Text style={[styles.densityChipText, density === opt.id && styles.densityChipTextActive]}>
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {phase === 'inspecting' && (
        <View style={styles.inspectBanner}>
          <View style={styles.timerCol}>
            <Text style={styles.studyPrompt}>Take your time to study:</Text>
            <Text style={styles.stopwatchText}>⏱️ {studySeconds}s elapsed</Text>
          </View>
          <Pressable style={styles.readyBtn} onPress={startPlacementPhase}>
            <Text style={styles.readyBtnText}>I'm Ready to Place</Text>
          </Pressable>
        </View>
      )}

      {phase === 'placing' && (
        <View style={styles.placingBanner}>
          <Text style={styles.placingTitle}>Reconstruct position from memory</Text>
          <Text style={styles.placedCountText}>
            Placed: {placedCount} / {targetPieceCount} pieces (Studied {recordedStudyTime}s)
          </Text>
        </View>
      )}

      {phase === 'reviewed' && (
        <View style={styles.reviewBanner}>
          <Text style={styles.scoreText}>Accuracy: {scoreResult?.accuracy}%</Text>
          <Text style={styles.scoreSubtext}>
            {scoreResult?.correctCount} / {scoreResult?.targetPieceCount} target pieces correct (Studied{' '}
            {recordedStudyTime}s)
          </Text>
        </View>
      )}

      <View style={styles.boardWrapper}>
        <HiddenBoard
          board={phase === 'inspecting' ? targetBoard : null}
          state="full"
          customPieces={phase !== 'inspecting' ? placedPieces : null}
          ghostPieces={phase === 'reviewed' ? ghostPieces : null}
          highlightSquares={reviewHighlights}
          onSquarePress={handleSquarePress}
          showCoordinates={true}
        />
      </View>

      {phase === 'placing' && (
        <View style={styles.paletteSection}>
          <Text style={styles.paletteLabel}>Select piece, then tap board to place:</Text>
          <View style={styles.paletteRow}>
            {WHITE_PALETTE.map((item) => {
              const Icon = PieceIcons[item.key];
              const isSelected = selectedTool === item.key;
              return (
                <Pressable
                  key={item.key}
                  style={[styles.paletteSlot, isSelected && styles.paletteSlotSelected]}
                  onPress={() => setSelectedTool(item.key)}
                >
                  <Icon width={32} height={32} />
                </Pressable>
              );
            })}
          </View>
          <View style={styles.paletteRow}>
            {BLACK_PALETTE.map((item) => {
              const Icon = PieceIcons[item.key];
              const isSelected = selectedTool === item.key;
              return (
                <Pressable
                  key={item.key}
                  style={[styles.paletteSlot, isSelected && styles.paletteSlotSelected]}
                  onPress={() => setSelectedTool(item.key)}
                >
                  <Icon width={32} height={32} />
                </Pressable>
              );
            })}
          </View>

          <View style={styles.actionRow}>
            <Pressable
              style={[styles.eraserBtn, selectedTool === 'eraser' && styles.eraserBtnActive]}
              onPress={() => setSelectedTool('eraser')}
            >
              <Text style={styles.eraserBtnText}>🗑️ Eraser</Text>
            </Pressable>
            <Pressable style={styles.clearBtn} onPress={handleClearAll}>
              <Text style={styles.clearBtnText}>Clear All</Text>
            </Pressable>
            <Pressable style={styles.submitBtn} onPress={handleSubmitReconstruction}>
              <Text style={styles.submitBtnText}>Check Accuracy</Text>
            </Pressable>
          </View>
        </View>
      )}

      {phase === 'reviewed' && (
        <View style={styles.resultActions}>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#4caf50' }]} />
              <Text style={styles.legendText}>Correct</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#e53935' }]} />
              <Text style={styles.legendText}>Wrong / Extra</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#eab308' }]} />
              <Text style={styles.legendText}>Missed Ghost</Text>
            </View>
          </View>
          <Pressable style={styles.nextBtn} onPress={() => loadNewPosition()}>
            <Text style={styles.nextBtnText}>Next Position</Text>
          </Pressable>
        </View>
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
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 10,
    gap: 6,
  },
  statItem: {
    backgroundColor: '#1e1e1e',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
    flex: 1,
  },
  statLabel: {
    color: '#888',
    fontSize: 10,
    textTransform: 'uppercase',
  },
  statVal: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 2,
  },
  densityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 6,
  },
  densityLabel: {
    color: '#aaa',
    fontSize: 12,
    fontWeight: '600',
    marginRight: 2,
  },
  densityChip: {
    backgroundColor: '#262626',
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#444',
  },
  densityChipActive: {
    backgroundColor: '#4361ee',
    borderColor: '#4895ef',
  },
  densityChipText: {
    color: '#888',
    fontSize: 11,
  },
  densityChipTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  inspectBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    backgroundColor: '#1e293b',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#38bdf8',
  },
  timerCol: {
    flex: 1,
  },
  studyPrompt: {
    color: '#94a3b8',
    fontSize: 12,
  },
  stopwatchText: {
    color: '#38bdf8',
    fontWeight: 'bold',
    fontSize: 18,
    marginTop: 2,
  },
  readyBtn: {
    backgroundColor: '#739552',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  readyBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  placingBanner: {
    alignItems: 'center',
    marginBottom: 8,
  },
  placingTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  placedCountText: {
    color: '#aaa',
    fontSize: 13,
    marginTop: 2,
  },
  reviewBanner: {
    alignItems: 'center',
    backgroundColor: '#1e293b',
    padding: 12,
    borderRadius: 8,
    width: '100%',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#38bdf8',
  },
  scoreText: {
    color: '#38bdf8',
    fontSize: 22,
    fontWeight: 'bold',
  },
  scoreSubtext: {
    color: '#cbd5e1',
    fontSize: 13,
    marginTop: 2,
  },
  boardWrapper: {
    marginVertical: 4,
  },
  paletteSection: {
    width: '100%',
    marginTop: 10,
    backgroundColor: '#1c1c1e',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
  },
  paletteLabel: {
    color: '#888',
    fontSize: 12,
    marginBottom: 8,
  },
  paletteRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
  },
  paletteSlot: {
    backgroundColor: '#2c2c2e',
    borderWidth: 1.5,
    borderColor: '#444',
    borderRadius: 6,
    padding: 4,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paletteSlotSelected: {
    borderColor: '#f59e0b',
    backgroundColor: '#3f3f46',
    transform: [{ scale: 1.08 }],
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 8,
    marginTop: 8,
  },
  eraserBtn: {
    backgroundColor: '#2c2c2e',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
  },
  eraserBtnActive: {
    backgroundColor: '#dc2626',
    borderColor: '#ef4444',
  },
  eraserBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  clearBtn: {
    backgroundColor: '#333',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 6,
    justifyContent: 'center',
  },
  clearBtnText: {
    color: '#aaa',
    fontSize: 13,
  },
  submitBtn: {
    flex: 1,
    backgroundColor: '#739552',
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  resultActions: {
    width: '100%',
    marginTop: 12,
    alignItems: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 14,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    color: '#aaa',
    fontSize: 12,
  },
  nextBtn: {
    backgroundColor: '#739552',
    paddingVertical: 12,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
  },
  nextBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
