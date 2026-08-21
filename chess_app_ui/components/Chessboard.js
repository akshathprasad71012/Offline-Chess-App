import React, { useState } from 'react';
import { View, Pressable, StyleSheet, Dimensions } from 'react-native';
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

const screenWidth = Dimensions.get('window').width;
const boardSize = Math.min(screenWidth * 0.95, 400);
const squareSize = boardSize / 8;

const PieceComponents = {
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

export default function ChessboardComponent({ board, onMove, orientation = 'w', allowBoth = false }) {
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [validMoves, setValidMoves] = useState([]);

  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];

  const displayRanks = orientation === 'w' ? ranks : [...ranks].reverse();
  const displayFiles = orientation === 'w' ? files : [...files].reverse();

  const handleSquarePress = (rankIdx, fileIdx) => {
    const file = displayFiles[fileIdx];
    const rank = displayRanks[rankIdx];
    const square = `${file}${rank}`;

    if (selectedSquare) {
      if (selectedSquare === square) {
        setSelectedSquare(null);
      } else {
        onMove(selectedSquare, square);
        setSelectedSquare(null);
      }
    } else {
      const rIdx = ranks.indexOf(rank);
      const fIdx = files.indexOf(file);
      const piece = board[rIdx][fIdx];

      if (piece && (allowBoth || piece.color === orientation)) {
        setSelectedSquare(square);
      }
    }
  };

  return (
    <View style={styles.boardContainer}>
      <View style={styles.board}>
        {displayRanks.map((rank, rIdx) => (
          <View key={`rank-${rank}`} style={styles.row}>
            {displayFiles.map((file, fIdx) => {
              const isDark = (rIdx + fIdx) % 2 === 1;
              const square = `${file}${rank}`;
              const isSelected = selectedSquare === square;
              
              const realRIdx = ranks.indexOf(rank);
              const realFIdx = files.indexOf(file);
              const piece = board[realRIdx][realFIdx];

              const squareColor = isDark ? '#739552' : '#ebecd0';
              const highlightColor = isSelected ? 'rgba(255, 255, 51, 0.5)' : 'transparent';

              return (
                <Pressable
                  key={square}
                  style={[
                    styles.square,
                    { backgroundColor: squareColor }
                  ]}
                  onPress={() => handleSquarePress(rIdx, fIdx)}
                >
                  <View style={[StyleSheet.absoluteFill, { backgroundColor: highlightColor }]} />
                  {piece && (
                    <Piece color={piece.color} type={piece.type} />
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const Piece = ({ color, type }) => {
  const pieceKey = `${color}${type.toUpperCase()}`;
  const PieceIcon = PieceComponents[pieceKey];
  
  if (!PieceIcon) return null;

  return (
    <View style={styles.pieceContainer}>
      <PieceIcon width={squareSize * 0.85} height={squareSize * 0.85} />
    </View>
  );
};

const styles = StyleSheet.create({
  boardContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  board: {
    width: boardSize,
    height: boardSize,
    borderWidth: 2,
    borderColor: '#333',
    flexDirection: 'column',
  },
  row: {
    flex: 1,
    flexDirection: 'row',
  },
  square: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pieceContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  }
});
