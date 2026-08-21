import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { Chess } from 'chess.js';
import ChessboardComponent from '../components/Chessboard';
import { getRandomPuzzle } from '../utils/db';
import { useStore } from '../store/useStore';

export default function PuzzleScreen({ route, navigation, db }) {
  const replayParams = route?.params || {};
  const [puzzle, setPuzzle] = useState(null);
  const [chess] = useState(new Chess());
  const [board, setBoard] = useState(chess.board());
  const [moves, setMoves] = useState([]);
  const [moveIndex, setMoveIndex] = useState(0);
  const [orientation, setOrientation] = useState('w');
  const [solved, setSolved] = useState(false);
  const [failed, setFailed] = useState(false);
  const [hasFailedOnce, setHasFailedOnce] = useState(false);
  
  const { userRating, updateRating, addPuzzleToHistory } = useStore();

  const loadPuzzle = async (forcedPuzzle = null) => {
    setSolved(false);
    setFailed(false);
    setHasFailedOnce(false);
    setPuzzle(null);
    
    let p = forcedPuzzle;
    if (!p) {
      p = await getRandomPuzzle(db);
      // Clear replay mode if fetching a new random puzzle
      navigation.setParams({ initialPuzzle: null, replay: false });
    }
    
    if (p) {
      setPuzzle(p);
      const puzzleMoves = p.Moves.split(' ');
      setMoves(puzzleMoves);
      
      chess.load(p.FEN);
      const firstMoveStr = puzzleMoves[0];
      chess.move({ from: firstMoveStr.slice(0, 2), to: firstMoveStr.slice(2, 4), promotion: firstMoveStr[4] || 'q' });
      
      setBoard(chess.board());
      setOrientation(chess.turn() === 'w' ? 'w' : 'b');
      setMoveIndex(1);
    }
  };

  useEffect(() => {
    if (replayParams.initialPuzzle) {
      loadPuzzle(replayParams.initialPuzzle);
    } else {
      loadPuzzle();
    }
  }, [replayParams.initialPuzzle]);

  const handleMove = (from, to) => {
    if (solved || failed) return;

    try {
      const validMovesObj = chess.moves({ verbose: true });
      const isLegal = validMovesObj.find(m => m.from === from && m.to === to);
      
      if (!isLegal) return;

      const expectedMoveStr = moves[moveIndex];
      const expectedFrom = expectedMoveStr.slice(0, 2);
      const expectedTo = expectedMoveStr.slice(2, 4);
      const expectedPromote = expectedMoveStr[4] || 'q';

      if (from === expectedFrom && to === expectedTo) {
        chess.move({ from, to, promotion: expectedPromote });
        setBoard(chess.board());
        
        if (moveIndex + 1 === moves.length) {
          setSolved(true);
          if (!replayParams.replay && !hasFailedOnce) {
            updateRating(true, puzzle.Rating);
            addPuzzleToHistory(puzzle, true);
          }
        } else {
          setTimeout(() => {
            const oppMoveStr = moves[moveIndex + 1];
            chess.move({ from: oppMoveStr.slice(0, 2), to: oppMoveStr.slice(2, 4), promotion: oppMoveStr[4] || 'q' });
            setBoard(chess.board());
            setMoveIndex(moveIndex + 2);
          }, 500);
        }
      } else {
        setFailed(true);
        if (!replayParams.replay && !hasFailedOnce) {
          updateRating(false, puzzle.Rating);
          addPuzzleToHistory(puzzle, false);
          setHasFailedOnce(true);
        }
      }
    } catch (e) {
      console.log('Move error', e);
    }
  };

  const viewSolution = () => {
    navigation.navigate('Analysis', { initialFen: chess.fen() });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Your Rating: {userRating}</Text>
      </View>

      <View style={styles.boardWrapper}>
        <ChessboardComponent board={board} onMove={handleMove} orientation={orientation} />
      </View>
      
      <View style={styles.turnInfo}>
        <Text style={styles.turnText}>
          {orientation === 'w' ? 'White' : 'Black'} to Play
        </Text>
        <Text style={styles.pawnText}>
          (Your pawns go UP)
        </Text>
      </View>

      <View style={styles.infoArea}>
        {solved && (
          <View style={styles.resultBox}>
            <Text style={styles.successText}>Correct!</Text>
            <Text style={styles.ratingText}>Puzzle Rating: {puzzle?.Rating}</Text>
          </View>
        )}
        {failed && (
          <View style={styles.resultBox}>
            <Text style={styles.errorText}>Incorrect.</Text>
            <Text style={styles.ratingText}>Puzzle Rating: {puzzle?.Rating}</Text>
            <View style={styles.rowButtons}>
              <Pressable style={styles.actionBtn} onPress={() => setFailed(false)}>
                <Text style={styles.btnText}>Retry</Text>
              </Pressable>
              <Pressable style={styles.actionBtn} onPress={viewSolution}>
                <Text style={styles.btnText}>View Solution</Text>
              </Pressable>
            </View>
          </View>
        )}

        {(solved || failed) && !replayParams.replay && (
          <Pressable style={styles.nextBtn} onPress={() => loadPuzzle()}>
            <Text style={styles.btnText}>Next Puzzle</Text>
          </Pressable>
        )}
      </View>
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
    padding: 10,
    width: '100%',
    alignItems: 'center',
  },
  headerText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  boardWrapper: {
    marginVertical: 10,
  },
  turnInfo: {
    alignItems: 'center',
    marginBottom: 10,
  },
  turnText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  pawnText: {
    color: '#aaa',
    fontSize: 12,
  },
  infoArea: {
    flex: 1,
    width: '80%',
    alignItems: 'center',
  },
  resultBox: {
    alignItems: 'center',
    marginBottom: 20,
  },
  successText: {
    color: '#739552',
    fontSize: 24,
    fontWeight: 'bold',
  },
  errorText: {
    color: '#e53935',
    fontSize: 24,
    fontWeight: 'bold',
  },
  ratingText: {
    color: '#aaa',
    fontSize: 16,
    marginTop: 5,
    marginBottom: 15,
  },
  rowButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  actionBtn: {
    backgroundColor: '#444',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginHorizontal: 5,
  },
  nextBtn: {
    backgroundColor: '#739552',
    padding: 15,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
  },
  btnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  }
});
