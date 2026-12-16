import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Modal,
  Alert,
} from 'react-native';
import { Chess } from 'chess.js';
import ChessboardComponent from '../components/Chessboard';
import StockfishWebView from '../components/StockfishWebView';
import { getRandomMiddlePosition } from '../utils/db';
import { useStore } from '../store/useStore';
import { classifyPlayResult, getHistoryEntryGrade, GRADE_META } from '../utils/playFromMiddleStats';

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'middlegame', label: 'Middlegame' },
  { key: 'endgame', label: 'Endgame' },
  { key: 'gambit_trap', label: 'Gambit/Trap' },
];

const ELO_OPTIONS = [1500, 1800, 2200];

const CATEGORY_LABELS = {
  middlegame: 'Middlegame',
  endgame: 'Endgame',
  gambit_trap: 'Gambit / Trap',
};

function formatEvalText(cp, mate) {
  if (mate !== null && mate !== undefined) {
    return `M${mate > 0 ? '+' : ''}${mate}`;
  }
  if (cp === null || cp === undefined) return 'Checking...';
  const pawns = cp / 100;
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(2)}`;
}

function classifyOutcome(cp, mate) {
  if (mate !== null && mate !== undefined) {
    return mate > 0 ? 'winning' : 'losing';
  }
  if (cp === null || cp === undefined) return 'drawish';
  if (cp >= 100) return 'winning';
  if (cp >= -85) return 'drawish';
  return 'losing';
}

function evaluateAchieved(bestOutcome, gameResult) {
  if (bestOutcome === 'winning') {
    return gameResult === 'win';
  }
  return gameResult === 'win' || gameResult === 'draw';
}

export default function PlayFromMiddleScreen({ route, navigation, db }) {
  const revisitEntry = route?.params?.revisitEntry || null;

  const {
    playFromMiddleElo,
    setPlayFromMiddleElo,
    playFromMiddleHistory,
    recordPlayFromMiddleResult,
    clearPlayFromMiddleHistory,
  } = useStore();

  const [tab, setTab] = useState('play'); // 'play' | 'history'
  const [category, setCategory] = useState('all');
  const [selectedElo, setSelectedElo] = useState(playFromMiddleElo || 1500);
  const [positionMeta, setPositionMeta] = useState(null);
  const [chess] = useState(() => new Chess());
  const [board, setBoard] = useState(chess.board());
  const [fen, setFen] = useState(chess.fen());
  const [playerColor, setPlayerColor] = useState('w');
  const [enginePhase, setEnginePhase] = useState('idle'); // 'idle' | 'baseline' | 'play' | 'done'
  const [baselineInfo, setBaselineInfo] = useState({
    cp: null,
    mate: null,
    bestOutcome: 'drawish',
    ready: false,
  });
  const [gameOutcome, setGameOutcome] = useState(null); // { gameResult, positive, reason }
  const [moveCount, setMoveCount] = useState(0);
  const [engineThinking, setEngineThinking] = useState(false);
  const [searchKey, setSearchKey] = useState(0);
  const [pendingPromotion, setPendingPromotion] = useState(null); // { from, to }
  const [historyFilter, setHistoryFilter] = useState('all'); // 'all' | 'positive' | 'negative'

  const recordedRef = useRef(false);
  const mountedRef = useRef(false);

  const loadPosition = async (forcedItem = null, forcedCategory = category) => {
    recordedRef.current = false;
    setGameOutcome(null);
    setEngineThinking(false);
    setPendingPromotion(null);
    setMoveCount(0);

    let row = forcedItem;
    if (!row) {
      row = await getRandomMiddlePosition(db, forcedCategory, 'all');
    }

    if (!row || !row.fen) {
      Alert.alert('No Positions', 'Could not find a position in the offline database.');
      return;
    }

    try {
      chess.load(row.fen);
    } catch (e) {
      Alert.alert('Invalid Position', 'Failed to load position FEN.');
      return;
    }

    const pColor = row.playerColor || row.player_color || chess.turn();
    const storedCp = row.eval_cp !== undefined ? row.eval_cp : row.baselineCp;
    const storedMate = row.eval_mate !== undefined ? row.eval_mate : row.baselineMate;
    const storedOutcome = row.bestOutcome || row.best_outcome;

    setPositionMeta({
      id: row.id || null,
      fen: row.fen,
      category: row.category || 'middlegame',
      openingName: row.opening_name || row.openingName || '',
      eco: row.eco || '',
      whiteElo: row.white_elo || null,
      blackElo: row.black_elo || null,
      moveNumber: row.move_number || chess.moveNumber(),
      pieceCount: row.piece_count || 0,
    });

    setPlayerColor(pColor);
    setBoard(chess.board());
    setFen(chess.fen());
    setTab('play');
    setSearchKey((k) => k + 1);

    if (storedCp !== null && storedCp !== undefined && storedOutcome) {
      setBaselineInfo({
        cp: storedCp,
        mate: storedMate ?? null,
        bestOutcome: storedOutcome,
        ready: true,
      });
      setEnginePhase('play');
      setEngineThinking(chess.turn() !== pColor);
    } else {
      setBaselineInfo({
        cp: null,
        mate: null,
        bestOutcome: 'drawish',
        ready: false,
      });
      setEnginePhase('baseline');
      setEngineThinking(false);
    }
  };

  useEffect(() => {
    if (revisitEntry) {
      mountedRef.current = true;
      if (revisitEntry.targetElo && ELO_OPTIONS.includes(revisitEntry.targetElo)) {
        setSelectedElo(revisitEntry.targetElo);
      }
      loadPosition(revisitEntry);
    } else if (!mountedRef.current) {
      mountedRef.current = true;
      loadPosition(null, category);
    }
  }, [revisitEntry]);

  const finishGame = (gameResult, reason, overrideOutcome = null) => {
    if (recordedRef.current) return;
    recordedRef.current = true;
    setEngineThinking(false);
    setEnginePhase('done');

    const targetOutcome = overrideOutcome || baselineInfo.bestOutcome || 'drawish';
    const grade = classifyPlayResult(targetOutcome, gameResult);
    const positive = grade === 'brilliant' || grade === 'best';
    setGameOutcome({ gameResult, grade, positive, reason });

    if (positionMeta) {
      recordPlayFromMiddleResult({
        id: positionMeta.id,
        fen: positionMeta.fen,
        category: positionMeta.category,
        playerColor,
        bestOutcome: targetOutcome,
        baselineCp: baselineInfo.cp,
        baselineMate: baselineInfo.mate,
        targetElo: selectedElo,
        gameResult,
        grade,
        positive,
        openingName: positionMeta.openingName,
        eco: positionMeta.eco,
        moveCount,
      });
    }
  };

  const checkTerminalState = () => {
    if (!chess.isGameOver()) return false;
    if (chess.isCheckmate()) {
      const winner = chess.turn() === 'w' ? 'b' : 'w';
      const gameResult = winner === playerColor ? 'win' : 'loss';
      finishGame(gameResult, winner === playerColor ? 'Checkmate — You won!' : 'Checkmate — Stockfish won');
      return true;
    }
    let reason = 'Draw';
    if (chess.isStalemate()) reason = 'Draw by stalemate';
    else if (chess.isThreefoldRepetition()) reason = 'Draw by threefold repetition';
    else if (chess.isInsufficientMaterial()) reason = 'Draw by insufficient material';
    else if (chess.isDraw()) reason = 'Draw by 50-move rule';
    finishGame('draw', reason);
    return true;
  };

  const executePlayerMove = (from, to, promotion = 'q') => {
    try {
      const mv = chess.move({ from, to, promotion });
      if (!mv) return;
      setBoard(chess.board());
      const nextFen = chess.fen();
      setFen(nextFen);
      setMoveCount((c) => c + 1);

      if (!checkTerminalState()) {
        setEngineThinking(chess.turn() !== playerColor);
        setSearchKey((k) => k + 1);
      }
    } catch (e) {
      // Ignore illegal moves
    }
  };

  const handleBoardMove = (from, to) => {
    if (enginePhase !== 'play' || gameOutcome || chess.turn() !== playerColor || engineThinking) {
      return;
    }
    const legal = chess.moves({ verbose: true });
    const matches = legal.filter((m) => m.from === from && m.to === to);
    if (matches.length === 0) return;

    const needsPromotion = matches.some((m) => Boolean(m.promotion));
    if (needsPromotion) {
      setPendingPromotion({ from, to });
      return;
    }
    executePlayerMove(from, to);
  };

  const handleEngineMove = (uciMove) => {
    if (enginePhase !== 'play' || gameOutcome || chess.turn() === playerColor) return;
    if (!uciMove || uciMove.length < 4) return;

    try {
      const mv = chess.move({
        from: uciMove.slice(0, 2),
        to: uciMove.slice(2, 4),
        promotion: uciMove[4] || 'q',
      });
      if (mv) {
        setBoard(chess.board());
        setFen(chess.fen());
        setEngineThinking(false);
        checkTerminalState();
      } else {
        setEngineThinking(false);
      }
    } catch (e) {
      setEngineThinking(false);
    }
  };

  const handleBaselineComplete = ({ cp, mate }) => {
    // Stockfish reports score from side-to-move POV; convert if chess.turn() !== playerColor
    let playerCp = cp;
    let playerMate = mate;
    if (chess.turn() !== playerColor) {
      if (playerCp !== null && playerCp !== undefined) playerCp = -playerCp;
      if (playerMate !== null && playerMate !== undefined) playerMate = -playerMate;
    }
    const derivedOutcome = classifyOutcome(playerCp, playerMate);
    setBaselineInfo({
      cp: playerCp,
      mate: playerMate,
      bestOutcome: derivedOutcome,
      ready: true,
    });
    setEnginePhase('play');
    setEngineThinking(chess.turn() !== playerColor);
    setSearchKey((k) => k + 1);
  };

  const handleSelectElo = (eloVal) => {
    setSelectedElo(eloVal);
    setPlayFromMiddleElo(eloVal);
  };

  const handleCategoryChange = (catKey) => {
    setCategory(catKey);
    loadPosition(null, catKey);
  };

  const handleResign = () => {
    if (gameOutcome || !positionMeta) return;
    Alert.alert('Resign Game', 'Resign this position and mark the attempt?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Resign', style: 'destructive', onPress: () => finishGame('loss', 'You resigned') },
    ]);
  };

  const isEngineTurn =
    enginePhase === 'play' && !gameOutcome && !chess.isGameOver() && chess.turn() !== playerColor;

  const filteredHistory = (playFromMiddleHistory || []).filter((item) => {
    if (historyFilter === 'all') return true;
    return getHistoryEntryGrade(item) === historyFilter;
  });

  const positiveCount = (playFromMiddleHistory || []).filter((h) => {
    const g = getHistoryEntryGrade(h);
    return g === 'brilliant' || g === 'best';
  }).length;
  const totalCount = (playFromMiddleHistory || []).length;
  const activeOutcomeMeta = gameOutcome ? GRADE_META[gameOutcome.grade] || GRADE_META.wrong : null;

  return (
    <View style={styles.container}>
      {/* Top Tabs */}
      <View style={styles.tabRow}>
        <Pressable style={[styles.tabBtn, tab === 'play' && styles.tabBtnActive]} onPress={() => setTab('play')}>
          <Text style={[styles.tabText, tab === 'play' && styles.tabTextActive]}>Play</Text>
        </Pressable>
        <Pressable
          style={[styles.tabBtn, tab === 'history' && styles.tabBtnActive]}
          onPress={() => setTab('history')}
        >
          <Text style={[styles.tabText, tab === 'history' && styles.tabTextActive]}>
            History ({positiveCount}/{totalCount})
          </Text>
        </Pressable>
        <Pressable
          style={styles.tabBtn}
          onPress={() => navigation.navigate('PlayFromMiddleStats')}
        >
          <Text style={styles.tabText}>Level Stats</Text>
        </Pressable>
      </View>

      {tab === 'play' ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Category Filter Chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
            {CATEGORIES.map((c) => (
              <Pressable
                key={c.key}
                style={[styles.chip, category === c.key && styles.chipActive]}
                onPress={() => handleCategoryChange(c.key)}
              >
                <Text style={[styles.chipText, category === c.key && styles.chipTextActive]}>{c.label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Stockfish Strength Selector */}
          <View style={styles.eloRow}>
            <Text style={styles.eloLabel}>Stockfish Level:</Text>
            <View style={styles.eloGroup}>
              {ELO_OPTIONS.map((eloVal) => (
                <Pressable
                  key={eloVal}
                  style={[styles.eloChip, selectedElo === eloVal && styles.eloChipActive]}
                  onPress={() => handleSelectElo(eloVal)}
                >
                  <Text style={[styles.eloChipText, selectedElo === eloVal && styles.eloChipTextActive]}>
                    {eloVal}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Baseline / Info Banner (eval hidden until game ends) */}
          {positionMeta && (
            <View style={styles.metaCard}>
              <View style={styles.metaTopRow}>
                <Text style={styles.metaCategory}>
                  {CATEGORY_LABELS[positionMeta.category] || 'Position'} • Move {positionMeta.moveNumber} • Playing{' '}
                  {playerColor === 'w' ? 'White' : 'Black'}
                </Text>
                {gameOutcome && baselineInfo.ready && (
                  <View
                    style={[
                      styles.goalBadge,
                      baselineInfo.bestOutcome === 'winning' ? styles.goalWin : styles.goalDraw,
                    ]}
                  >
                    <Text style={styles.goalBadgeText}>
                      {baselineInfo.bestOutcome === 'winning' ? 'Winning Start' : 'Drawish Start'}
                    </Text>
                  </View>
                )}
              </View>

              {!!positionMeta.openingName && (
                <Text style={styles.openingText} numberOfLines={1}>
                  {positionMeta.eco ? `${positionMeta.eco} • ` : ''}
                  {positionMeta.openingName}
                </Text>
              )}

              {gameOutcome ? (
                <Text style={styles.evalLine}>
                  Strongest Stockfish at start:{' '}
                  <Text style={styles.evalHighlight}>{formatEvalText(baselineInfo.cp, baselineInfo.mate)}</Text>
                  {baselineInfo.ready
                    ? baselineInfo.bestOutcome === 'winning'
                      ? '  (Goal: Win to score Positive)'
                      : '  (Goal: Win or Draw to score Positive)'
                    : ''}
                </Text>
              ) : (
                <Text style={styles.evalLine}>
                  Start evaluation recorded silently — revealed when the game ends.
                </Text>
              )}
            </View>
          )}

          {/* Chessboard */}
          <View style={styles.boardWrap}>
            <ChessboardComponent
              board={board}
              onMove={handleBoardMove}
              orientation={playerColor}
              allowBoth={false}
            />
          </View>

          {/* Status / Result Banner */}
          {gameOutcome && activeOutcomeMeta ? (
            <View
              style={[
                styles.resultCard,
                { backgroundColor: activeOutcomeMeta.bg, borderColor: activeOutcomeMeta.border },
              ]}
            >
              <Text style={[styles.resultBadge, { color: activeOutcomeMeta.color }]}>
                {activeOutcomeMeta.badge}
              </Text>
              <Text style={styles.resultReason}>{gameOutcome.reason}</Text>
              <Text style={styles.resultSub}>
                Expected best result: {baselineInfo.bestOutcome === 'winning' ? 'Win' : 'Draw or Win'} vs Stockfish{' '}
                {selectedElo}
              </Text>
            </View>
          ) : (
            <View style={styles.turnBar}>
              {enginePhase === 'baseline' ? (
                <>
                  <ActivityIndicator size="small" color="#739552" />
                  <Text style={styles.turnText}>Running strongest Stockfish baseline eval...</Text>
                </>
              ) : engineThinking ? (
                <>
                  <ActivityIndicator size="small" color="#739552" />
                  <Text style={styles.turnText}>Stockfish ({selectedElo}) is thinking...</Text>
                </>
              ) : (
                <Text style={styles.turnText}>Your move ({playerColor === 'w' ? 'White' : 'Black'})</Text>
              )}
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actionsRow}>
            <Pressable style={styles.actionBtnPrimary} onPress={() => loadPosition(null, category)}>
              <Text style={styles.actionBtnText}>{gameOutcome ? 'Next Position' : 'New Position'}</Text>
            </Pressable>

            {positionMeta && (
              <Pressable
                style={styles.actionBtnSecondary}
                onPress={() =>
                  loadPosition({
                    ...positionMeta,
                    player_color: playerColor,
                    eval_cp: baselineInfo.cp,
                    eval_mate: baselineInfo.mate,
                    best_outcome: baselineInfo.bestOutcome,
                  })
                }
              >
                <Text style={styles.actionBtnText}>Restart</Text>
              </Pressable>
            )}

            {!gameOutcome ? (
              <Pressable style={styles.actionBtnDanger} onPress={handleResign}>
                <Text style={styles.actionBtnText}>Resign</Text>
              </Pressable>
            ) : (
              <Pressable
                style={styles.actionBtnSecondary}
                onPress={() => navigation.navigate('Analysis', { initialFen: fen })}
              >
                <Text style={styles.actionBtnText}>Analyze</Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
      ) : (
        <View style={styles.historyContainer}>
          <View style={styles.historyHeader}>
            <View style={styles.historyFilterRow}>
              {[
                { key: 'all', label: 'All' },
                { key: 'brilliant', label: 'Brilliant!' },
                { key: 'best', label: 'Best' },
                { key: 'wrong', label: 'Wrong' },
              ].map((f) => (
                <Pressable
                  key={f.key}
                  style={[styles.filterBtn, historyFilter === f.key && styles.filterBtnActive]}
                  onPress={() => setHistoryFilter(f.key)}
                >
                  <Text style={[styles.filterText, historyFilter === f.key && styles.filterTextActive]}>
                    {f.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {totalCount > 0 && (
              <Pressable
                onPress={() =>
                  Alert.alert('Clear History', 'Clear all Play from Middle history?', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Clear', style: 'destructive', onPress: clearPlayFromMiddleHistory },
                  ])
                }
              >
                <Text style={styles.clearText}>Clear</Text>
              </Pressable>
            )}
          </View>

          <ScrollView>
            {filteredHistory.length === 0 ? (
              <Text style={styles.emptyHistory}>
                No games played yet. Play a position to the end to save it here and revisit anytime.
              </Text>
            ) : (
              filteredHistory.map((item, idx) => {
                const gradeMeta = GRADE_META[getHistoryEntryGrade(item)] || GRADE_META.wrong;
                return (
                  <Pressable
                    key={`${item.date}-${idx}`}
                    style={styles.historyCard}
                    onPress={() => {
                      if (item.targetElo && ELO_OPTIONS.includes(item.targetElo)) {
                        setSelectedElo(item.targetElo);
                      }
                      loadPosition(item);
                    }}
                  >
                    <View style={styles.historyCardTop}>
                      <Text style={styles.historyTitle}>
                        {CATEGORY_LABELS[item.category] || 'Position'} • {item.playerColor === 'w' ? 'White' : 'Black'} vs
                        SF {item.targetElo}
                      </Text>
                      <Text
                        style={[
                          styles.historyBadge,
                          { backgroundColor: gradeMeta.bg, color: gradeMeta.color },
                        ]}
                      >
                        {gradeMeta.badge}
                      </Text>
                    </View>

                    {!!item.openingName && (
                      <Text style={styles.historyOpening} numberOfLines={1}>
                        {item.eco ? `${item.eco} • ` : ''}
                        {item.openingName}
                      </Text>
                    )}

                    <View style={styles.historyCardBottom}>
                      <Text style={styles.historyMeta}>
                        Start Eval: {formatEvalText(item.baselineCp, item.baselineMate)} ({item.bestOutcome}) • Result:{' '}
                        {item.gameResult?.toUpperCase()}
                      </Text>
                      <Text style={styles.revisitLink}>Replay ›</Text>
                    </View>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </View>
      )}

      {/* Pawn Promotion Picker */}
      <Modal transparent visible={!!pendingPromotion} animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.promoBox}>
            <Text style={styles.promoTitle}>Promote Pawn To</Text>
            <View style={styles.promoRow}>
              {[
                { piece: 'q', label: 'Queen' },
                { piece: 'r', label: 'Rook' },
                { piece: 'b', label: 'Bishop' },
                { piece: 'n', label: 'Knight' },
              ].map((opt) => (
                <Pressable
                  key={opt.piece}
                  style={styles.promoBtn}
                  onPress={() => {
                    const target = pendingPromotion;
                    setPendingPromotion(null);
                    if (target) executePlayerMove(target.from, target.to, opt.piece);
                  }}
                >
                  <Text style={styles.promoBtnText}>{opt.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      <StockfishWebView
        fen={fen}
        mode={enginePhase === 'baseline' ? 'baseline' : 'play'}
        elo={selectedElo}
        isEngineTurn={isEngineTurn}
        isGameOver={chess.isGameOver() || !!gameOutcome}
        turn={chess.turn()}
        moveTimeMs={800}
        baselineDepth={12}
        searchKey={searchKey}
        onEngineMove={handleEngineMove}
        onBaselineComplete={handleBaselineComplete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#1b1b1d',
    padding: 6,
    marginHorizontal: 14,
    marginTop: 10,
    borderRadius: 10,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabBtnActive: {
    backgroundColor: '#739552',
  },
  tabText: {
    color: '#aaa',
    fontWeight: '600',
    fontSize: 14,
  },
  tabTextActive: {
    color: '#fff',
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 28,
    alignItems: 'center',
  },
  chipsScroll: {
    alignSelf: 'stretch',
    marginBottom: 10,
  },
  chip: {
    backgroundColor: '#1e1e20',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 16,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  chipActive: {
    backgroundColor: '#4361ee',
    borderColor: '#4895ef',
  },
  chipText: {
    color: '#ccc',
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#fff',
  },
  eloRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  eloLabel: {
    color: '#bbb',
    fontSize: 14,
    fontWeight: '600',
  },
  eloGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  eloChip: {
    backgroundColor: '#222',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3a3a3a',
  },
  eloChipActive: {
    backgroundColor: '#739552',
    borderColor: '#8fb36b',
  },
  eloChipText: {
    color: '#ccc',
    fontSize: 13,
    fontWeight: '700',
  },
  eloChipTextActive: {
    color: '#fff',
  },
  metaCard: {
    width: '100%',
    backgroundColor: '#1c1c1e',
    borderRadius: 10,
    padding: 11,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2d2d30',
  },
  metaTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  metaCategory: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  goalBadge: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  goalWin: {
    backgroundColor: '#2a4d28',
  },
  goalDraw: {
    backgroundColor: '#364156',
  },
  goalBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  openingText: {
    color: '#9db4c0',
    fontSize: 12,
    marginTop: 4,
  },
  evalLine: {
    color: '#bbb',
    fontSize: 12,
    marginTop: 5,
  },
  evalHighlight: {
    color: '#fff',
    fontWeight: '700',
  },
  boardWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  turnBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    marginTop: 8,
    backgroundColor: '#1c1c1e',
    borderRadius: 8,
  },
  turnText: {
    color: '#eee',
    fontSize: 14,
    fontWeight: '600',
  },
  resultCard: {
    width: '100%',
    padding: 12,
    borderRadius: 10,
    marginTop: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  resultPositive: {
    backgroundColor: '#1b3519',
    borderColor: '#739552',
  },
  resultNegative: {
    backgroundColor: '#3b1818',
    borderColor: '#e53935',
  },
  resultBadge: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  resultReason: {
    color: '#eee',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 3,
  },
  resultSub: {
    color: '#ccc',
    fontSize: 12,
    marginTop: 3,
  },
  actionsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  actionBtnPrimary: {
    flex: 1.3,
    backgroundColor: '#739552',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionBtnSecondary: {
    flex: 1,
    backgroundColor: '#2c2c2e',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionBtnDanger: {
    flex: 0.9,
    backgroundColor: '#7a2525',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  historyContainer: {
    flex: 1,
    padding: 14,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  historyFilterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterBtn: {
    backgroundColor: '#1e1e20',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  filterBtnActive: {
    backgroundColor: '#4361ee',
  },
  filterText: {
    color: '#bbb',
    fontSize: 13,
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#fff',
  },
  clearText: {
    color: '#e57373',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyHistory: {
    color: '#999',
    textAlign: 'center',
    marginTop: 40,
    lineHeight: 20,
  },
  historyCard: {
    backgroundColor: '#1c1c1e',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2c2c2e',
  },
  historyCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  historyBadge: {
    fontSize: 11,
    fontWeight: '800',
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  badgePos: {
    backgroundColor: '#2a4d28',
    color: '#b7e4c7',
  },
  badgeNeg: {
    backgroundColor: '#5c1e1e',
    color: '#ffb3b3',
  },
  historyOpening: {
    color: '#9db4c0',
    fontSize: 12,
    marginTop: 4,
  },
  historyCardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  historyMeta: {
    color: '#bbb',
    fontSize: 12,
  },
  revisitLink: {
    color: '#8fb36b',
    fontWeight: '700',
    fontSize: 13,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  promoBox: {
    backgroundColor: '#212124',
    borderRadius: 12,
    padding: 18,
    width: '82%',
    alignItems: 'center',
  },
  promoTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 14,
  },
  promoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  promoBtn: {
    backgroundColor: '#739552',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  promoBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
});
