import React from 'react';
import { View, Text, StyleSheet, Pressable, SafeAreaView } from 'react-native';

export default function HomeScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Offline Chess</Text>

      <View style={styles.menu}>
        <Pressable style={styles.btn} onPress={() => navigation.navigate('Puzzles')}>
          <Text style={styles.btnText}>Play Puzzles</Text>
        </Pressable>

        <Pressable style={[styles.btn, styles.middleBtn]} onPress={() => navigation.navigate('PlayFromMiddle')}>
          <Text style={styles.btnText}>♟️ Play from Middle</Text>
        </Pressable>

        <Pressable style={[styles.btn, styles.vizBtn]} onPress={() => navigation.navigate('Visualization')}>
          <Text style={styles.btnText}>🧠 Chess Visualization</Text>
        </Pressable>

        <Pressable style={styles.btn} onPress={() => navigation.navigate('Openings')}>
          <Text style={styles.btnText}>Openings Explorer</Text>
        </Pressable>

        <Pressable style={styles.btn} onPress={() => navigation.navigate('Analysis')}>
          <Text style={styles.btnText}>Free Play & Analysis</Text>
        </Pressable>

        <Pressable style={styles.btn} onPress={() => navigation.navigate('Profile')}>
          <Text style={styles.btnText}>Profile & Stats</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 40,
  },
  menu: {
    width: '80%',
  },
  btn: {
    backgroundColor: '#739552',
    padding: 15,
    borderRadius: 8,
    marginVertical: 8,
    alignItems: 'center',
  },
  vizBtn: {
    backgroundColor: '#4361ee',
    borderColor: '#4895ef',
    borderWidth: 1,
  },
  middleBtn: {
    backgroundColor: '#2d6a4f',
    borderColor: '#52b788',
    borderWidth: 1,
  },
  btnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
