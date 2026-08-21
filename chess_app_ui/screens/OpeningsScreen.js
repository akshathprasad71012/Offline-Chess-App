import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Modal, TextInput } from 'react-native';
import { getOpenings } from '../utils/db';
import { useStore } from '../store/useStore';
import { Chess } from 'chess.js';
import ChessboardComponent from '../components/Chessboard';
import StockfishWebView from '../components/StockfishWebView';

export default function OpeningsScreen({ route, navigation, db }) {
  const replayParams = route?.params || {};
  const [allOpenings, setAllOpenings] = useState([]);
  const [chess] = useState(new Chess());
  const [board, setBoard] = useState(chess.board());
  const [currentUci, setCurrentUci] = useState('');
  const [fen, setFen] = useState(chess.fen());
  const [evaluation, setEvaluation] = useState('0.00');
  
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [customName, setCustomName] = useState('');

  const { toggleBookmarkOpening, bookmarkedOpenings } = useStore();

  useEffect(() => {
    async function load() {
      const ops = await db.getAllAsync('SELECT * FROM openings');
      setAllOpenings(ops);
    }
    load();
  }, []);

  useEffect(() => {
    if (replayParams.initialUci) {
      chess.reset();
      const moves = replayParams.initialUci.split(' ').filter(Boolean);
      moves.forEach(mStr => {
        try {
          chess.move({ from: mStr.slice(0, 2), to: mStr.slice(2, 4), promotion: mStr[4] || 'q' });
        } catch (e) {}
      });
      setBoard(chess.board());
      setFen(chess.fen());
      const uciHistory = chess.history({ verbose: true }).map(m => m.lan || (m.from + m.to + (m.promotion || ''))).join(' ');
      setCurrentUci(uciHistory);
    }
  }, [replayParams.initialUci]);

  const handleMove = (from, to) => {
    try {
      const move = chess.move({ from, to, promotion: 'q' });
      if (move) {
        setBoard(chess.board());
        setFen(chess.fen());
        const uciHistory = chess.history({ verbose: true }).map(m => m.lan || (m.from + m.to + (m.promotion || ''))).join(' ');
        setCurrentUci(uciHistory);
      }
    } catch (e) {}
  };

  const undoMove = () => {
    chess.undo();
    setBoard(chess.board());
    setFen(chess.fen());
    const uciHistory = chess.history({ verbose: true }).map(m => m.lan || (m.from + m.to + (m.promotion || ''))).join(' ');
    setCurrentUci(uciHistory);
  };

  const resetBoard = () => {
    chess.reset();
    setBoard(chess.board());
    setFen(chess.fen());
    setCurrentUci('');
  };

  const isBookmarked = (opening) => {
    return bookmarkedOpenings.some(o => o.eco === opening.eco && o.name === opening.name && o.uci === opening.uci);
  };

  const matchingOpenings = currentUci 
    ? allOpenings.filter(o => o.uci.startsWith(currentUci))
    : allOpenings;

  const nextMoves = {};
  const currentUciPrefix = currentUci ? currentUci + ' ' : '';
  
  matchingOpenings.forEach(o => {
    if (o.uci.length > currentUci.length) {
      const remainder = o.uci.substring(currentUciPrefix.length);
      const nextUciMove = remainder.split(' ')[0];
      if (nextUciMove && !nextMoves[nextUciMove]) {
        nextMoves[nextUciMove] = o;
      }
    }
  });

  const exactMatch = matchingOpenings.find(o => o.uci === currentUci);

  // Check if it's already a bookmarked custom opening
  const customMatch = bookmarkedOpenings.find(o => o.eco === 'Custom' && o.uci === currentUci);

  const activeOpening = exactMatch || customMatch;

  const nextMovesList = Object.keys(nextMoves).map(key => {
    let sanMove = key;
    try {
      const tempChess = new Chess(fen);
      const m = tempChess.move({ from: key.slice(0, 2), to: key.slice(2, 4), promotion: key[4] || 'q' });
      if (m) sanMove = m.san;
    } catch(e) {}
    
    return {
      uciMove: key,
      sanMove: sanMove,
      opening: nextMoves[key]
    };
  }).slice(0, 10);

  const handleSaveCustomLine = () => {
    if (customName.trim()) {
      const newOpening = {
        eco: 'Custom',
        name: customName.trim(),
        uci: currentUci
      };
      toggleBookmarkOpening(newOpening);
      setShowSaveModal(false);
      setCustomName('');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {activeOpening ? activeOpening.name : (currentUci ? 'Unknown Variation' : 'Opening Explorer')}
          </Text>
          <Text style={styles.evalText}>{evaluation}</Text>
        </View>
        
        {activeOpening ? (
          <Pressable onPress={() => toggleBookmarkOpening(activeOpening)}>
            <Text style={styles.bookmarkBtn}>
              {isBookmarked(activeOpening) ? '★' : '☆'}
            </Text>
          </Pressable>
        ) : currentUci ? (
          <Pressable style={styles.saveBtn} onPress={() => setShowSaveModal(true)}>
            <Text style={styles.saveBtnText}>Save</Text>
          </Pressable>
        ) : null}
      </View>

      <ChessboardComponent board={board} onMove={handleMove} orientation="w" allowBoth={true} />
      
      <View style={styles.controls}>
        <Pressable style={styles.btn} onPress={undoMove}>
          <Text style={styles.btnText}>Undo</Text>
        </Pressable>
        <Pressable style={styles.btn} onPress={resetBoard}>
          <Text style={styles.btnText}>Reset</Text>
        </Pressable>
      </View>
      
      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>Popular Continuations</Text>
      </View>
      
      <FlatList
        data={nextMovesList}
        keyExtractor={(item) => item.uciMove}
        renderItem={({ item }) => (
          <Pressable 
            style={styles.row} 
            onPress={() => handleMove(item.uciMove.slice(0,2), item.uciMove.slice(2,4))}
          >
            <View style={styles.moveBox}>
              <Text style={styles.moveText}>{item.sanMove}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.openingName} numberOfLines={1}>{item.opening.name}</Text>
              <Text style={styles.ecoText}>{item.opening.eco}</Text>
            </View>
          </Pressable>
        )}
      />

      <StockfishWebView 
        fen={fen} 
        onEval={setEvaluation} 
        isGameOver={chess.isGameOver()} 
        turn={chess.turn()} 
      />

      <Modal visible={showSaveModal} transparent={true} animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Save Custom Line</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. My Secret Trap"
              placeholderTextColor="#666"
              value={customName}
              onChangeText={setCustomName}
              autoFocus
            />
            <View style={styles.modalControls}>
              <Pressable style={styles.modalBtnCancel} onPress={() => setShowSaveModal(false)}>
                <Text style={styles.btnText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalBtnSave} onPress={handleSaveCustomLine}>
                <Text style={styles.btnText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  header: {
    flexDirection: 'row',
    padding: 15,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  evalText: {
    color: '#aaa',
    fontSize: 12,
    marginTop: 2,
  },
  bookmarkBtn: {
    color: '#FFD700',
    fontSize: 24,
    marginLeft: 10,
    padding: 5,
  },
  saveBtn: {
    backgroundColor: '#739552',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    marginLeft: 10,
  },
  saveBtnText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    marginVertical: 10,
  },
  btn: {
    backgroundColor: '#333',
    padding: 10,
    borderRadius: 8,
    width: '40%',
    alignItems: 'center',
  },
  btnText: {
    color: '#fff',
    fontSize: 16,
  },
  listHeader: {
    padding: 10,
    backgroundColor: '#222',
  },
  listTitle: {
    color: '#aaa',
    fontSize: 14,
    fontWeight: 'bold',
  },
  row: {
    flexDirection: 'row',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
    alignItems: 'center',
  },
  moveBox: {
    backgroundColor: '#739552',
    padding: 8,
    borderRadius: 4,
    marginRight: 15,
    width: 60,
    alignItems: 'center',
  },
  moveText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  openingName: {
    color: '#fff',
    fontSize: 14,
    marginBottom: 4,
  },
  ecoText: {
    color: '#739552',
    fontSize: 12,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBox: {
    width: '80%',
    backgroundColor: '#222',
    padding: 20,
    borderRadius: 10,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  input: {
    backgroundColor: '#111',
    color: '#fff',
    padding: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    marginBottom: 20,
  },
  modalControls: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalBtnCancel: {
    backgroundColor: '#444',
    padding: 10,
    borderRadius: 6,
    marginRight: 10,
  },
  modalBtnSave: {
    backgroundColor: '#739552',
    padding: 10,
    borderRadius: 6,
  }
});
