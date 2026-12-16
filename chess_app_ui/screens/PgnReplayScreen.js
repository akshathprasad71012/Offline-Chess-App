import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Chess } from 'chess.js';
import HiddenBoard from '../components/HiddenBoard';
import { getRandomCuratedGame } from '../utils/db';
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

const PIECE_NAMES = {
  p: 'Pawn',
  n: 'Knight',
  b: 'Bishop',
  r: 'Rook',
  q: 'Queen',
  k: 'King',
};

const WHITE_BTNS = [
  { key: 'wP', color: 'w', type: 'p' },
  { key: 'wN', color: 'w', type: 'n' },
  { key: 'wB', color: 'w', type: 'b' },
  { key: 'wR', color: 'w', type: 'r' },
  { key: 'wQ', color: 'w', type: 'q' },
  { key: 'wK', color: 'w', type: 'k' },
];

const BLACK_BTNS = [
  { key: 'bP', color: 'b', type: 'p' },
  { key: 'bN', color: 'b', type: 'n' },
  { key: 'bB', color: 'b', type: 'b' },
  { key: 'bR', color: 'b', type: 'r' },
  { key: 'bQ', color: 'b', type: 'q' },
  { key: 'bK', color: 'b', type: 'k' },
];

export default function PgnReplayScreen({ db, navigation }) {
  const { visualizationStats, recordPgnReplayResult } = useStore();
  const pgnStats = visualizationStats?.pgnReplay || {};

  const [game, setGame] = useState(null);
  const [chess] = useState(() => new Chess());
  const [board, setBoard] = useState(null);
  const [startPly, setStartPly] = useState(0);
  const [targetPly, setTargetPly] = useState(0);
  const [currentPly, setCurrentPly] = useState(0);
  const [moves, setMoves] = useState([]);
  const [replayMoves, setReplayMoves] = useState([]);
  const [phase, setPhase] = useState('glimpse');
  const [hiddenMode, setHiddenMode] = useState('blanked');
  const [studySeconds, setStudySeconds] = useState(0);
  const [recordedStudyTime, setRecordedStudyTime] = useState(0);
  const [speedMs] = useState(1200);
  const [questionType, setQuestionType] = useState('square');
  const [targetSquare, setTargetSquare] = useState('');
  const [targetPiece, setTargetPiece] = useState(null);
  const [answerFeedback, setAnswerFeedback] = useState(null);
  const [highlightSquares, setHighlightSquares] = useState({});

  const replayTimerRef = useRef(null);
  const studyTimerRef = useRef(null);

  const loadNewGame = async () => {
    if (replayTimerRef.current) clearInterval(replayTimerRef.current);
    if (studyTimerRef.current) clearInterval(studyTimerRef.current);

    setAnswerFeedback(null);
    setHighlightSquares({});
    setBoard(null);

    try {
      const g = await getRandomCuratedGame(db);
      if (!g) return;

      setGame(g);
      const allMoves = g.moves_san.split(' ');
      setMoves(allMoves);

      const minStart = 6;
      const maxStart = Math.max(minStart, allMoves.length - 8);
      const sPly = Math.floor(Math.random() * (maxStart - minStart + 1)) + minStart;
      const count = Math.floor(Math.random() * 4) + 3;
      const tPly = Math.min(allMoves.length, sPly + count);

      setStartPly(sPly);
      setTargetPly(tPly);
      setCurrentPly(sPly);

      chess.reset();
      for (let i = 0; i < sPly; i++) {
        chess.move(allMoves[i]);
      }
      setBoard(chess.board());

      const sequence = [];
      for (let i = sPly; i < tPly; i++) {
        const moveNum = Math.floor(i / 2) + 1;
        const isWhite = i % 2 === 0;
        sequence.push({
          index: i,
          san: allMoves[i],
          notation: isWhite ? `${moveNum}. ${allMoves[i]}` : `${moveNum}... ${allMoves[i]}`,
        });
      }
      setReplayMoves(sequence);
      setPhase('glimpse');
      setStudySeconds(0);
      setRecordedStudyTime(0);

      studyTimerRef.current = setInterval(() => {
        setStudySeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Error setting up PGN replay drill:', err);
    }
  };

  const prepareQuestion = () => {
    setPhase('question');
    const b = chess.board();
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];

    const occupied = [];
    const empty = [];
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const sq = `${files[f]}${ranks[r]}`;
        const piece = b[r][f];
        if (piece) {
          occupied.push({ square: sq, ...piece });
        } else {
          empty.push(sq);
        }
      }
    }

    const qType = Math.random() > 0.5 ? 'square' : 'piece';
    setQuestionType(qType);

    if (qType === 'square') {
      const pickOccupied = Math.random() < 0.7 && occupied.length > 0;
      const chosenSq = pickOccupied
        ? occupied[Math.floor(Math.random() * occupied.length)].square
        : empty[Math.floor(Math.random() * empty.length)];
      setTargetSquare(chosenSq);
      setHighlightSquares({ [chosenSq]: 'rgba(59, 130, 246, 0.75)' });
    } else {
      const nonPawns = occupied.filter((p) => p.type !== 'p');
      const pool = nonPawns.length > 0 ? nonPawns : occupied;
      const chosenPiece = pool[Math.floor(Math.random() * pool.length)];
      setTargetPiece(chosenPiece);
      setHighlightSquares({});
    }
  };

  const startReplaySequence = (sPly, tPly, allMoves) => {
    if (studyTimerRef.current) clearInterval(studyTimerRef.current);
    setPhase('replaying');
    let ply = sPly;
    setCurrentPly(ply);

    replayTimerRef.current = setInterval(() => {
      if (ply < tPly) {
        chess.move(allMoves[ply]);
        ply += 1;
        setCurrentPly(ply);
        setBoard(chess.board());
      }
      if (ply >= tPly) {
        clearInterval(replayTimerRef.current);
        prepareQuestion();
      }
    }, speedMs);
  };

  const handleReadyToReplay = () => {
    if (studyTimerRef.current) clearInterval(studyTimerRef.current);
    setRecordedStudyTime(studySeconds);
    startReplaySequence(startPly, targetPly, moves);
  };

  useEffect(() => {
    loadNewGame();
    return () => {
      if (replayTimerRef.current) clearInterval(replayTimerRef.current);
      if (studyTimerRef.current) clearInterval(studyTimerRef.current);
    };
  }, []);

  const handleAnswerSquare = (color, type) => {
    if (phase !== 'question') return;

    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
    const fIdx = files.indexOf(targetSquare[0]);
    const rIdx = ranks.indexOf(targetSquare[1]);
    const actual = chess.board()[rIdx][fIdx];

    let isCorrect = false;
    if (!color && !type) {
      isCorrect = actual === null;
    } else {
      isCorrect = actual !== null && actual.color === color && actual.type === type;
    }

    const actualDesc = actual
      ? `${actual.color === 'w' ? 'White' : 'Black'} ${PIECE_NAMES[actual.type]}`
      : 'Empty square';

    setAnswerFeedback({
      correct: isCorrect,
      message: isCorrect
        ? `Spot on! ${targetSquare.toUpperCase()} is indeed ${actualDesc}.`
        : `Incorrect. ${targetSquare.toUpperCase()} is actually ${actualDesc}.`,
    });
    setHighlightSquares({
      [targetSquare]: isCorrect ? 'rgba(76, 175, 80, 0.75)' : 'rgba(229, 57, 53, 0.75)',
    });
    setPhase('answered');
    recordPgnReplayResult(isCorrect, game?.game_id, 'square', recordedStudyTime);
  };

  const handleSquarePress = (sq) => {
    if (phase !== 'question' || questionType !== 'piece' || !targetPiece) return;

    const isCorrect = sq === targetPiece.square;
    const pieceName = `${targetPiece.color === 'w' ? 'White' : 'Black'} ${PIECE_NAMES[targetPiece.type]}`;

    setAnswerFeedback({
      correct: isCorrect,
      message: isCorrect
        ? `Perfect! The ${pieceName} is at ${sq.toUpperCase()}.`
        : `Not quite! The ${pieceName} is at ${targetPiece.square.toUpperCase()}, you tapped ${sq.toUpperCase()}.`,
    });
    setHighlightSquares({
      [sq]: isCorrect ? 'rgba(76, 175, 80, 0.8)' : 'rgba(229, 57, 53, 0.8)',
      [targetPiece.square]: 'rgba(76, 175, 80, 0.8)',
    });
    setPhase('answered');
    recordPgnReplayResult(isCorrect, game?.game_id, 'piece', recordedStudyTime);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Drills</Text>
          <Text style={styles.statVal}>
            {pgnStats.solved || 0}/{pgnStats.totalDrills || 0}
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Streak</Text>
          <Text style={styles.statVal}>🔥 {pgnStats.currentStreak || 0}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Best Streak</Text>
          <Text style={styles.statVal}>{pgnStats.bestStreak || 0}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Avg Study</Text>
          <Text style={styles.statVal}>
            {pgnStats.avgStudySeconds ? `${pgnStats.avgStudySeconds}s` : '--'}
          </Text>
        </View>
      </View>

      {game && (
        <View style={styles.gameCard}>
          <View style={styles.gameCardHeader}>
            <Text style={styles.ecoBadge}>{game.eco}</Text>
            <Text style={styles.gamePlayers} numberOfLines={1}>
              {game.white} ({game.white_elo}) vs {game.black} ({game.black_elo})
            </Text>
          </View>
          {game.opening_name ? (
            <Text style={styles.openingName} numberOfLines={1}>
              {game.opening_name}
            </Text>
          ) : null}
        </View>
      )}

      {phase === 'glimpse' && (
        <View style={styles.glimpseBanner}>
          <View style={styles.glimpseHeaderRow}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.glimpseTitle}>Inspect Position (Move {Math.floor(startPly / 2) + 1})</Text>
              <Text style={styles.glimpseSub}>
                Take all the time you need to memorize the board, then tap Ready.
              </Text>
            </View>
            <View style={styles.studyTimerBadge}>
              <Text style={styles.studyTimerIcon}>⏱️</Text>
              <Text style={styles.studyTimerText}>{studySeconds}s</Text>
            </View>
          </View>
          <Pressable style={styles.readyBtn} onPress={handleReadyToReplay}>
            <Text style={styles.readyBtnText}>I'm Ready (Start Replay) ›</Text>
          </Pressable>
        </View>
      )}

      {phase === 'replaying' && (
        <View style={styles.replayBanner}>
          <Text style={styles.replayTitle}>Replaying moves mentally...</Text>
          <Text style={styles.replayProgress}>
            Ply {currentPly} of {targetPly}
          </Text>
        </View>
      )}

      {phase === 'question' && (
        <View style={styles.questionBanner}>
          {questionType === 'square' ? (
            <Text style={styles.questionText}>
              What piece is on <Text style={styles.highlightText}>{targetSquare.toUpperCase()}</Text>?
            </Text>
          ) : (
            <Text style={styles.questionText}>
              Tap the square containing the{' '}
              <Text style={styles.highlightText}>
                {targetPiece?.color === 'w' ? 'White' : 'Black'} {PIECE_NAMES[targetPiece?.type]}
              </Text>
            </Text>
          )}
        </View>
      )}

      {phase === 'answered' && (
        <View
          style={[
            styles.answerBanner,
            answerFeedback?.correct ? styles.answerCorrect : styles.answerIncorrect,
          ]}
        >
          <Text style={styles.answerText}>{answerFeedback?.message}</Text>
          {recordedStudyTime > 0 && (
            <Text style={styles.answerStudyText}>⏱️ Starting board study time: {recordedStudyTime}s</Text>
          )}
        </View>
      )}

      <View style={styles.movesSequenceBox}>
        <Text style={styles.movesSequenceLabel}>Moves played in sequence:</Text>
        <View style={styles.movesPills}>
          {replayMoves.map((m) => {
            const isPlayed = m.index < currentPly;
            const isCurrent = m.index === currentPly - 1;
            return (
              <View
                key={m.index}
                style={[
                  styles.movePill,
                  isPlayed && styles.movePillPlayed,
                  isCurrent && styles.movePillCurrent,
                ]}
              >
                <Text style={[styles.movePillText, isPlayed && styles.movePillTextPlayed]}>{m.notation}</Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.boardWrapper}>
        <HiddenBoard
          board={board}
          state={phase === 'glimpse' || phase === 'answered' ? 'full' : hiddenMode}
          highlightSquares={highlightSquares}
          onSquarePress={handleSquarePress}
          showCoordinates={true}
        />
      </View>

      {(phase === 'glimpse' || phase === 'question') && (
        <View style={styles.assistRow}>
          <Text style={styles.assistLabel}>Display Mode:</Text>
          <Pressable
            style={[styles.assistChip, hiddenMode === 'blanked' && styles.assistChipActive]}
            onPress={() => setHiddenMode('blanked')}
          >
            <Text style={[styles.assistChipText, hiddenMode === 'blanked' && styles.assistChipTextActive]}>
              Blank Board
            </Text>
          </Pressable>
          <Pressable
            style={[styles.assistChip, hiddenMode === 'piece-count-only' && styles.assistChipActive]}
            onPress={() => setHiddenMode('piece-count-only')}
          >
            <Text
              style={[styles.assistChipText, hiddenMode === 'piece-count-only' && styles.assistChipTextActive]}
            >
              Neutral Markers
            </Text>
          </Pressable>
        </View>
      )}

      {phase === 'question' && questionType === 'square' && (
        <View style={styles.squareAnswerSection}>
          <Text style={styles.paletteHeader}>Choose piece on {targetSquare.toUpperCase()}:</Text>
          <Pressable style={styles.emptySquareBtn} onPress={() => handleAnswerSquare(null, null)}>
            <Text style={styles.emptySquareBtnText}>⬜ Empty Square</Text>
          </Pressable>
          <View style={styles.paletteRow}>
            {WHITE_BTNS.map((item) => {
              const Icon = PieceIcons[item.key];
              return (
                <Pressable
                  key={item.key}
                  style={styles.paletteBtn}
                  onPress={() => handleAnswerSquare(item.color, item.type)}
                >
                  <Icon width={32} height={32} />
                </Pressable>
              );
            })}
          </View>
          <View style={styles.paletteRow}>
            {BLACK_BTNS.map((item) => {
              const Icon = PieceIcons[item.key];
              return (
                <Pressable
                  key={item.key}
                  style={styles.paletteBtn}
                  onPress={() => handleAnswerSquare(item.color, item.type)}
                >
                  <Icon width={32} height={32} />
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {phase === 'answered' && (
        <View style={styles.actionsContainer}>
          <Pressable
            style={styles.analysisBtn}
            onPress={() => navigation.navigate('Analysis', { initialFen: chess.fen() })}
          >
            <Text style={styles.analysisBtnText}>Analyze Current Board</Text>
          </Pressable>
          <Pressable style={styles.nextBtn} onPress={loadNewGame}>
            <Text style={styles.nextBtnText}>Next PGN Replay</Text>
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
    marginBottom: 12,
  },
  statItem: {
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
  gameCard: {
    backgroundColor: '#1c1c1e',
    padding: 10,
    borderRadius: 8,
    width: '100%',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  gameCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ecoBadge: {
    backgroundColor: '#739552',
    color: '#fff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 11,
    fontWeight: 'bold',
  },
  gamePlayers: {
    color: '#ddd',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  openingName: {
    color: '#888',
    fontSize: 11,
    marginTop: 4,
  },
  glimpseBanner: {
    width: '100%',
    backgroundColor: '#1e293b',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  glimpseHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  glimpseTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  glimpseSub: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  studyTimerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#38bdf8',
    gap: 4,
  },
  studyTimerIcon: {
    fontSize: 13,
  },
  studyTimerText: {
    color: '#38bdf8',
    fontWeight: 'bold',
    fontSize: 15,
  },
  readyBtn: {
    backgroundColor: '#38bdf8',
    paddingVertical: 9,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readyBtnText: {
    color: '#0f172a',
    fontWeight: 'bold',
    fontSize: 13,
  },
  replayBanner: {
    alignItems: 'center',
    marginBottom: 8,
  },
  replayTitle: {
    color: '#f6ad55',
    fontSize: 15,
    fontWeight: 'bold',
  },
  replayProgress: {
    color: '#aaa',
    fontSize: 12,
  },
  questionBanner: {
    backgroundColor: '#2e1065',
    padding: 12,
    borderRadius: 8,
    width: '100%',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#7c3aed',
    alignItems: 'center',
  },
  questionText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  highlightText: {
    color: '#facc15',
    fontWeight: 'bold',
    fontSize: 18,
  },
  answerBanner: {
    padding: 12,
    borderRadius: 8,
    width: '100%',
    marginBottom: 8,
    alignItems: 'center',
  },
  answerCorrect: {
    backgroundColor: '#064e3b',
    borderColor: '#10b981',
    borderWidth: 1,
  },
  answerIncorrect: {
    backgroundColor: '#7f1d1d',
    borderColor: '#ef4444',
    borderWidth: 1,
  },
  answerText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  answerStudyText: {
    color: '#bae6fd',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600',
  },
  movesSequenceBox: {
    width: '100%',
    backgroundColor: '#18181b',
    padding: 8,
    borderRadius: 6,
    marginBottom: 6,
  },
  movesSequenceLabel: {
    color: '#71717a',
    fontSize: 11,
    marginBottom: 4,
  },
  movesPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  movePill: {
    backgroundColor: '#27272a',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  movePillPlayed: {
    backgroundColor: '#3f3f46',
  },
  movePillCurrent: {
    backgroundColor: '#739552',
  },
  movePillText: {
    color: '#71717a',
    fontSize: 12,
    fontWeight: '600',
  },
  movePillTextPlayed: {
    color: '#fff',
  },
  boardWrapper: {
    marginVertical: 4,
  },
  assistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  assistLabel: {
    color: '#777',
    fontSize: 12,
  },
  assistChip: {
    backgroundColor: '#262626',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#444',
  },
  assistChipActive: {
    backgroundColor: '#739552',
    borderColor: '#739552',
  },
  assistChipText: {
    color: '#888',
    fontSize: 11,
  },
  assistChipTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  squareAnswerSection: {
    width: '100%',
    marginTop: 10,
    backgroundColor: '#1c1c1e',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
  },
  paletteHeader: {
    color: '#ddd',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySquareBtn: {
    backgroundColor: '#333',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    marginBottom: 10,
  },
  emptySquareBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  paletteRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  paletteBtn: {
    backgroundColor: '#2c2c2e',
    borderWidth: 1,
    borderColor: '#444',
    padding: 4,
    borderRadius: 6,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsContainer: {
    width: '100%',
    marginTop: 14,
    gap: 10,
  },
  analysisBtn: {
    backgroundColor: '#333',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  analysisBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  nextBtn: {
    backgroundColor: '#739552',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  nextBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
