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
    marginTop: 30,
    width: '80%',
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
