import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Chess } from 'chess.js';
import ChessboardComponent from '../components/Chessboard';
import StockfishWebView from '../components/StockfishWebView';

export default function AnalysisScreen({ route }) {
  const initialFen = route?.params?.initialFen;
  const [chess] = useState(new Chess(initialFen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'));
  const [board, setBoard] = useState(chess.board());
  const [evaluation, setEvaluation] = useState('0.00');
  const [bestMove, setBestMove] = useState('');
  const [fen, setFen] = useState(chess.fen());
  const [engineElo, setEngineElo] = useState('max');

  const ENGINE_LEVELS = [
    { key: 'max', label: 'Max' },
    { key: 2200, label: '2200' },
    { key: 1800, label: '1800' },
    { key: 1500, label: '1500' },
  ];

  useEffect(() => {
    if (initialFen) {
      try {
        chess.load(initialFen);
        setBoard(chess.board());
        setFen(chess.fen());
        setEvaluation('Calculating...');
        setBestMove('');
      } catch (e) {}
    }
  }, [initialFen]);

  useEffect(() => {
    if (chess.isGameOver()) {
      if (chess.isCheckmate()) {
        setEvaluation(chess.turn() === 'w' ? 'Black wins by Checkmate' : 'White wins by Checkmate');
      } else {
        setEvaluation('Draw');
      }
      setBestMove('');
    }
  }, [fen]);

  const handleMove = (from, to) => {
    try {
      const move = chess.move({ from, to, promotion: 'q' });
      if (move) {
        setBoard(chess.board());
        setFen(chess.fen());
      }
    } catch (e) {}
  };

  const resetBoard = () => {
    chess.reset();
    setBoard(chess.board());
    setEvaluation('0.00');
    setBestMove('');
    setFen(chess.fen());
  };

  const formatBestMove = (uciMove) => {
    if (!uciMove) return '';
    try {
      const tempChess = new Chess(fen);
      const move = tempChess.move({
        from: uciMove.substring(0, 2),
        to: uciMove.substring(2, 4),
        promotion: uciMove[4] || 'q'
      });
      return move ? move.san : uciMove;
    } catch (e) {
      return uciMove;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.evalText}>Eval: {evaluation}</Text>
        <Text style={styles.bestMoveText}>{bestMove ? `Best Move: ${formatBestMove(bestMove)}` : ' '}</Text>
      </View>

      <ChessboardComponent board={board} onMove={handleMove} orientation="w" allowBoth={true} />

      <View style={styles.controls}>
        <View style={styles.levelRow}>
          <Text style={styles.levelLabel}>Stockfish Level:</Text>
          <View style={styles.levelChips}>
            {ENGINE_LEVELS.map((lvl) => (
              <Pressable
                key={String(lvl.key)}
                style={[styles.levelChip, engineElo === lvl.key && styles.levelChipActive]}
                onPress={() => setEngineElo(lvl.key)}
              >
                <Text style={[styles.levelChipText, engineElo === lvl.key && styles.levelChipTextActive]}>
                  {lvl.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        <Pressable style={styles.btn} onPress={resetBoard}>
          <Text style={styles.btnText}>Reset Board</Text>
        </Pressable>
      </View>

      <StockfishWebView 
        fen={fen} 
        onEval={setEvaluation} 
        onBestMove={setBestMove}
        isGameOver={chess.isGameOver()} 
        turn={chess.turn()}
        elo={engineElo}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    alignItems: 'center',
    paddingTop: 20,
  },
  header: {
    padding: 20,
    backgroundColor: '#222',
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
    height: 100,
    justifyContent: 'center',
  },
  evalText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  bestMoveText: {
    color: '#739552',
    fontSize: 16,
    marginTop: 5,
  },
  controls: {
    marginTop: 20,
    width: '90%',
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  levelLabel: {
    color: '#bbb',
    fontSize: 14,
    fontWeight: '600',
  },
  levelChips: {
    flexDirection: 'row',
    gap: 8,
  },
  levelChip: {
    backgroundColor: '#242424',
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#3a3a3a',
  },
  levelChipActive: {
    backgroundColor: '#739552',
    borderColor: '#8fb36b',
  },
  levelChipText: {
    color: '#ccc',
    fontSize: 13,
    fontWeight: '600',
  },
  levelChipTextActive: {
    color: '#fff',
  },
  btn: {
    backgroundColor: '#333',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnText: {
    color: '#fff',
    fontSize: 16,
  }
});
