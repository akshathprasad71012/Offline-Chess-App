import React from 'react';
import { View, Text, Pressable, StyleSheet, Dimensions } from 'react-native';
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
const defaultBoardSize = Math.min(screenWidth * 0.95, 380);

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

export default function HiddenBoard({
  board,
  state = 'full',
  orientation = 'w',
  onSquarePress,
  selectedSquare = null,
  highlightSquares = {},
  customPieces = null,
  ghostPieces = null,
  showCoordinates = true,
  size = defaultBoardSize,
}) {
  const squareSize = size / 8;
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];

  const displayRanks = orientation === 'w' ? ranks : [...ranks].reverse();
  const displayFiles = orientation === 'w' ? files : [...files].reverse();

  const getHighlightColor = (square) => {
    if (selectedSquare === square) {
      return 'rgba(255, 255, 51, 0.55)';
    }
    if (Array.isArray(highlightSquares)) {
      return highlightSquares.includes(square) ? 'rgba(255, 215, 0, 0.55)' : null;
    }
    if (highlightSquares && highlightSquares[square]) {
      return highlightSquares[square];
    }
    return null;
  };

  const getPieceAt = (file, rank) => {
    const square = `${file}${rank}`;
    if (customPieces && customPieces[square] !== undefined) {
      return customPieces[square];
    }
    if (!board) return null;
    const rIdx = ranks.indexOf(rank);
    const fIdx = files.indexOf(file);
    return board[rIdx]?.[fIdx] || null;
  };

  return (
    <View style={styles.container}>
      <View style={[styles.board, { width: size, height: size }]}>
        {displayRanks.map((rank, rIdx) => (
          <View key={`rank-${rank}`} style={styles.row}>
            {displayFiles.map((file, fIdx) => {
              const isDark = (rIdx + fIdx) % 2 === 1;
              const square = `${file}${rank}`;
              const squareColor = isDark ? '#739552' : '#ebecd0';
              const highlightColor = getHighlightColor(square);
              const piece = getPieceAt(file, rank);
              const ghostPiece = ghostPieces ? ghostPieces[square] : null;
              const showRank = showCoordinates && fIdx === 0;
              const showFile = showCoordinates && rIdx === 7;
              const coordColor = isDark ? '#ebecd0' : '#739552';

              return (
                <Pressable
                  key={square}
                  style={[styles.square, { backgroundColor: squareColor, width: squareSize, height: squareSize }]}
                  onPress={() => onSquarePress && onSquarePress(square, piece, rIdx, fIdx)}
                  activeOpacity={0.8}
                >
                  {highlightColor && (
                    <View style={[StyleSheet.absoluteFill, { backgroundColor: highlightColor }]} />
                  )}

                  {showRank && <Text style={[styles.rankLabel, { color: coordColor }]}>{rank}</Text>}
                  {showFile && <Text style={[styles.fileLabel, { color: coordColor }]}>{file}</Text>}

                  {state === 'full' && piece && (
                    <PieceIconWrapper color={piece.color} type={piece.type} squareSize={squareSize} />
                  )}

                  {state === 'piece-count-only' && piece && (
                    <View style={styles.neutralMarkerContainer}>
                      <View
                        style={[
                          styles.neutralDot,
                          {
                            width: squareSize * 0.42,
                            height: squareSize * 0.42,
                            borderRadius: (squareSize * 0.42) / 2,
                          },
                        ]}
                      />
                    </View>
                  )}

                  {ghostPiece && (
                    <View style={[styles.ghostWrapper, { opacity: 0.4 }]}>
                      <PieceIconWrapper color={ghostPiece.color} type={ghostPiece.type} squareSize={squareSize} />
                    </View>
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

const PieceIconWrapper = ({ color, type, squareSize }) => {
  const pieceKey = `${color}${type.toUpperCase()}`;
  const PieceIcon = PieceComponents[pieceKey];
  if (!PieceIcon) return null;

  return (
    <View style={styles.pieceContainer}>
      <PieceIcon width={squareSize * 0.86} height={squareSize * 0.86} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  board: {
    borderWidth: 2,
    borderColor: '#2b2b2b',
    borderRadius: 4,
    overflow: 'hidden',
    flexDirection: 'column',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
  },
  square: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  pieceContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  ghostWrapper: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  neutralMarkerContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  neutralDot: {
    backgroundColor: '#3a3a3c',
    borderWidth: 2,
    borderColor: '#e5e5ea',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 2,
    elevation: 3,
  },
  rankLabel: {
    position: 'absolute',
    top: 2,
    left: 2,
    fontSize: 10,
    fontWeight: 'bold',
    zIndex: 3,
  },
  fileLabel: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    fontSize: 10,
    fontWeight: 'bold',
    zIndex: 3,
  },
});
