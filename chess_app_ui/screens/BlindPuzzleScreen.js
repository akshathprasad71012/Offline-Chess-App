import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Chess } from 'chess.js';
import HiddenBoard from '../components/HiddenBoard';
import { getRandomPuzzle } from '../utils/db';
import { useStore } from '../store/useStore';

const DENSITY_RANGES = {
  sparse: [3, 10],
  medium: [11, 16],
  complex: [17, 32],
  all: null,
};

export default function BlindPuzzleScreen({ navigation, db }) {
  const { visualizationStats, recordBlindPuzzleResult, densityPreference, setDensityPreference } = useStore();
  const blindStats = visualizationStats?.blindPuzzles || { rating: 1400, currentStreak: 0 };

  const [puzzle, setPuzzle] = useState(null);
  const [chess, setChess] = useState(() => new Chess());
  const [board, setBoard] = useState(() => chess.board());
  const [moves, setMoves] = useState([]);
  const [moveIndex, setMoveIndex] = useState(0);
  const [orientation, setOrientation] = useState('w');
  const [boardState, setBoardState] = useState('full');
  const [isInspecting, setIsInspecting] = useState(true);
  const [studySeconds, setStudySeconds] = useState(0);
  const [recordedStudyTime, setRecordedStudyTime] = useState(0);
  const [hiddenMode, setHiddenMode] = useState('blanked');
  const [density, setDensity] = useState(densityPreference || 'sparse');
  const [sanInput, setSanInput] = useState('');
  const [opponentMoveText, setOpponentMoveText] = useState('');
  const [isSolved, setIsSolved] = useState(false);
  const [isFailed, setIsFailed] = useState(false);
  const [hasRecordedResult, setHasRecordedResult] = useState(false);
  const [statusText, setStatusText] = useState('');

  const timerRef = useRef(null);

  const startStopwatch = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    let elapsed = 0;
    setStudySeconds(0);
    timerRef.current = setInterval(() => {
      elapsed += 1;
      setStudySeconds(elapsed);
    }, 1000);
  };

  const loadNewPuzzle = async (overrideDensity = null) => {
    if (timerRef.current) clearInterval(timerRef.current);

    setIsSolved(false);
    setIsFailed(false);
    setHasRecordedResult(false);
    setSanInput('');
    setStatusText('');
    setOpponentMoveText('');
    setBoardState('full');
    setIsInspecting(true);
    setStudySeconds(0);
    setRecordedStudyTime(0);

    const activeDensity = overrideDensity !== null ? overrideDensity : density;
    const pieceRange = DENSITY_RANGES[activeDensity] || null;

    try {
      const p = await getRandomPuzzle(db, blindStats.rating, 250, pieceRange);
      if (p) {
        setPuzzle(p);
        const moveList = p.Moves.split(' ');
        setMoves(moveList);

        chess.load(p.FEN);
        const firstUci = moveList[0];
        const moveObj = chess.move({
          from: firstUci.slice(0, 2),
          to: firstUci.slice(2, 4),
          promotion: firstUci[4] || 'q',
        });

        setBoard(chess.board());
        const playerSide = chess.turn() === 'w' ? 'w' : 'b';
        setOrientation(playerSide);
        setMoveIndex(1);

        if (moveObj) {
          setOpponentMoveText(`Opponent played ${moveObj.san}`);
        }
        startStopwatch();
      }
    } catch (err) {
      console.error('Failed to load blind puzzle:', err);
    }
  };

  const handleDensityChange = (newDensity) => {
    setDensity(newDensity);
    setDensityPreference(newDensity);
    loadNewPuzzle(newDensity);
  };

  useEffect(() => {
    loadNewPuzzle();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const hideBoardNow = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    const finalStudy = studySeconds || 1;
    setRecordedStudyTime(finalStudy);
    setIsInspecting(false);
    setBoardState(hiddenMode);
    setStatusText(`Board hidden after ${finalStudy}s of study! Enter your SAN move.`);
  };

  const getExpectedMoveDetails = () => {
    const uci = moves[moveIndex];
    if (!uci) return null;
    try {
      const tempChess = new Chess(chess.fen());
      const res = tempChess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4] || 'q',
      });
      return { uci, san: res ? res.san : uci };
    } catch (e) {
      return { uci, san: uci };
    }
  };

  const handleSanSubmit = () => {
    if (isSolved || isFailed) return;
    const trimmed = sanInput.trim();
    if (!trimmed) return;

    const expected = getExpectedMoveDetails();
    if (!expected) return;

    try {
      const tempChess = new Chess(chess.fen());
      let moveResult = null;
      try {
        moveResult = tempChess.move(trimmed);
      } catch (e) {
        const variants = [`${trimmed}+`, `${trimmed}#`, trimmed.replace(/[+#]/g, '')];
        for (const variant of variants) {
          try {
            moveResult = tempChess.move(variant);
            if (moveResult) break;
          } catch (innerErr) {
            // ignore
          }
        }
      }

      if (!moveResult) {
        setStatusText(`"${trimmed}" is not a recognized legal move in this position.`);
        return;
      }

      const playedUci = moveResult.from + moveResult.to + (moveResult.promotion || '');
      if (playedUci !== expected.uci) {
        setIsFailed(true);
        setBoardState('full');
        setStatusText(`Incorrect: ${moveResult.san}. Expected ${expected.san}`);
        if (!hasRecordedResult) {
          recordBlindPuzzleResult(false, puzzle?.Rating, recordedStudyTime, puzzle?.PuzzleId);
          setHasRecordedResult(true);
        }
        return;
      }

      chess.move(moveResult);
      setBoard(chess.board());
      setSanInput('');

      const nextIdx = moveIndex + 1;
      if (nextIdx < moves.length) {
        setStatusText(`Correct (${moveResult.san})! Waiting for opponent...`);
        setTimeout(() => {
          const oppUci = moves[moveIndex + 1];
          const oppMove = chess.move({
            from: oppUci.slice(0, 2),
            to: oppUci.slice(2, 4),
            promotion: oppUci[4] || 'q',
          });
          setBoard(chess.board());
          setMoveIndex(moveIndex + 2);
          setOpponentMoveText(`Opponent replied: ${oppMove ? oppMove.san : oppUci}`);
          setStatusText('Your turn! What is your next move?');
        }, 800);
      } else {
        setIsSolved(true);
        setBoardState('full');
        setStatusText(`🎉 Puzzle Solved! (Memorized in ${recordedStudyTime}s)`);
        if (!hasRecordedResult) {
          recordBlindPuzzleResult(true, puzzle?.Rating, recordedStudyTime, puzzle?.PuzzleId);
          setHasRecordedResult(true);
        }
      }
    } catch (err) {
      setStatusText('Invalid move notation.');
    }
  };

  const handleQuickKey = (key) => {
    if (key === 'Clear') {
      setSanInput('');
    } else if (key === 'Backspace') {
      setSanInput((prev) => prev.slice(0, -1));
    } else {
      setSanInput((prev) => prev + key);
    }
  };

  const peekBoard = () => {
    setBoardState('full');
    setTimeout(() => {
      if (!isSolved && !isFailed) {
        setBoardState(hiddenMode);
      }
    }, 2000);
  };

  const pieceCount = puzzle?.PieceCount || (board ? board.flat().filter(Boolean).length : 0);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.statBadge}>
            <Text style={styles.statLabel}>Blind Elo</Text>
            <Text style={styles.statValue}>{blindStats.rating || 1400}</Text>
          </View>
          <View style={styles.statBadge}>
            <Text style={styles.statLabel}>Streak</Text>
            <Text style={styles.statValue}>🔥 {blindStats.currentStreak || 0}</Text>
          </View>
          <View style={styles.statBadge}>
            <Text style={styles.statLabel}>Avg Study</Text>
            <Text style={styles.statValue}>
              {blindStats.avgStudySeconds ? `${blindStats.avgStudySeconds}s` : '--'}
            </Text>
          </View>
          <View style={styles.statBadge}>
            <Text style={styles.statLabel}>Pieces</Text>
            <Text style={styles.statValue}>{pieceCount}</Text>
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

        {isInspecting ? (
          <View style={styles.inspectionBanner}>
            <View style={styles.timerCol}>
              <Text style={styles.studyPrompt}>Take your time to memorize:</Text>
              <Text style={styles.stopwatchText}>⏱️ {studySeconds}s elapsed</Text>
            </View>
            <Pressable style={styles.readyBtn} onPress={hideBoardNow}>
              <Text style={styles.readyBtnText}>I'm Ready (Hide Board)</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.activeBanner}>
            <Text style={styles.activeTitle}>
              {orientation === 'w' ? '⚪ White to move' : '⚫ Black to move'}
              <Text style={styles.memorizedTag}> (Studied {recordedStudyTime}s)</Text>
            </Text>
            {opponentMoveText ? <Text style={styles.opponentMoveText}>{opponentMoveText}</Text> : null}
          </View>
        )}

        <View style={styles.boardWrapper}>
          <HiddenBoard board={board} state={boardState} orientation={orientation} showCoordinates={true} />
        </View>

        <View style={styles.optionsRow}>
          <Text style={styles.optionLabel}>Hidden Mode:</Text>
          <Pressable
            style={[styles.optionChip, hiddenMode === 'blanked' && styles.optionChipActive]}
            onPress={() => {
              setHiddenMode('blanked');
              if (!isInspecting && !isSolved && !isFailed) {
                setBoardState('blanked');
              }
            }}
          >
            <Text style={[styles.optionChipText, hiddenMode === 'blanked' && styles.optionChipTextActive]}>
              Blank Board
            </Text>
          </Pressable>
          <Pressable
            style={[styles.optionChip, hiddenMode === 'piece-count-only' && styles.optionChipActive]}
            onPress={() => {
              setHiddenMode('piece-count-only');
              if (!isInspecting && !isSolved && !isFailed) {
                setBoardState('piece-count-only');
              }
            }}
          >
            <Text
              style={[styles.optionChipText, hiddenMode === 'piece-count-only' && styles.optionChipTextActive]}
            >
              Neutral Markers
            </Text>
          </Pressable>

          {!isInspecting && !isSolved && !isFailed && (
            <Pressable style={styles.peekBtn} onPress={peekBoard}>
              <Text style={styles.peekBtnText}>👁️ Peek (2s)</Text>
            </Pressable>
          )}
        </View>

        {statusText ? (
          <Text
            style={[
              styles.statusText,
              isSolved && styles.successColor,
              isFailed && styles.errorColor,
            ]}
          >
            {statusText}
          </Text>
        ) : null}

        {!isInspecting && !isSolved && !isFailed && (
          <View style={styles.inputArea}>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.textInput}
                placeholder="Enter SAN (e.g. Nf3, e4, Qxf7+)"
                placeholderTextColor="#777"
                value={sanInput}
                onChangeText={setSanInput}
                autoCapitalize="none"
                autoCorrect={false}
                onSubmitEditing={handleSanSubmit}
                returnKeyType="done"
              />
              <Pressable style={styles.submitBtn} onPress={handleSanSubmit}>
                <Text style={styles.submitBtnText}>Submit</Text>
              </Pressable>
            </View>

            <View style={styles.quickBar}>
              {['N', 'B', 'R', 'Q', 'K', 'x', '+', 'O-O', 'Clear'].map((k) => (
                <Pressable key={k} style={styles.quickKey} onPress={() => handleQuickKey(k)}>
                  <Text style={styles.quickKeyText}>{k}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {(isSolved || isFailed) && (
          <View style={styles.resultActions}>
            {isFailed && (
              <Pressable
                style={styles.retryBtn}
                onPress={() => {
                  setIsFailed(false);
                  setBoardState(hiddenMode);
                  setStatusText('Try again! Enter your SAN move.');
                }}
              >
                <Text style={styles.btnText}>Try Again</Text>
              </Pressable>
            )}
            <Pressable
              style={styles.analysisBtn}
              onPress={() => navigation.navigate('Analysis', { initialFen: chess.fen() })}
            >
              <Text style={styles.btnText}>Analyze Position</Text>
            </Pressable>
            <Pressable style={styles.nextBtn} onPress={() => loadNewPuzzle()}>
              <Text style={styles.btnText}>Next Blind Puzzle</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 10,
    gap: 6,
  },
  statBadge: {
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
  statValue: {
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
  inspectionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    backgroundColor: '#1e293b',
    paddingVertical: 12,
    paddingHorizontal: 16,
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
    fontSize: 13,
    fontWeight: 'bold',
  },
  activeBanner: {
    alignItems: 'center',
    marginBottom: 8,
  },
  activeTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
  },
  memorizedTag: {
    color: '#739552',
    fontSize: 13,
    fontWeight: 'normal',
  },
  opponentMoveText: {
    color: '#aaa',
    fontSize: 13,
    marginTop: 2,
  },
  boardWrapper: {
    marginVertical: 4,
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    flexWrap: 'wrap',
    gap: 8,
  },
  optionLabel: {
    color: '#888',
    fontSize: 12,
    marginRight: 4,
  },
  optionChip: {
    backgroundColor: '#262626',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#444',
  },
  optionChipActive: {
    backgroundColor: '#739552',
    borderColor: '#739552',
  },
  optionChipText: {
    color: '#aaa',
    fontSize: 12,
  },
  optionChipTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  peekBtn: {
    backgroundColor: '#3b82f6',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 14,
  },
  peekBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  statusText: {
    color: '#ddd',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 10,
  },
  successColor: {
    color: '#739552',
    fontWeight: 'bold',
    fontSize: 16,
  },
  errorColor: {
    color: '#e53935',
    fontWeight: 'bold',
  },
  inputArea: {
    width: '100%',
    marginTop: 14,
    alignItems: 'center',
  },
  inputRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#1e1e1e',
    color: '#fff',
    borderWidth: 1,
    borderColor: '#444',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
  },
  submitBtn: {
    backgroundColor: '#739552',
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  submitBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  quickBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  quickKey: {
    backgroundColor: '#2c2c2e',
    borderWidth: 1,
    borderColor: '#444',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 6,
    minWidth: 36,
    alignItems: 'center',
  },
  quickKeyText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  resultActions: {
    width: '100%',
    gap: 10,
    marginTop: 16,
  },
  retryBtn: {
    backgroundColor: '#3b82f6',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  analysisBtn: {
    backgroundColor: '#333',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  nextBtn: {
    backgroundColor: '#739552',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
