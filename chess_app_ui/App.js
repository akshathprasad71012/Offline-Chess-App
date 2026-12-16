import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text, View, ActivityIndicator } from 'react-native';

import HomeScreen from './screens/HomeScreen';
import PuzzleScreen from './screens/PuzzleScreen';
import OpeningsScreen from './screens/OpeningsScreen';
import ProfileScreen from './screens/ProfileScreen';
import AnalysisScreen from './screens/AnalysisScreen';
import VisualizationHubScreen from './screens/VisualizationHubScreen';
import BlindPuzzleScreen from './screens/BlindPuzzleScreen';
import CoordinateTrainerScreen from './screens/CoordinateTrainerScreen';
import PositionReconstructionScreen from './screens/PositionReconstructionScreen';
import PgnReplayScreen from './screens/PgnReplayScreen';
import VisualizationProfileScreen from './screens/VisualizationProfileScreen';
import PlayFromMiddleScreen from './screens/PlayFromMiddleScreen';
import PlayFromMiddleStatsScreen from './screens/PlayFromMiddleStatsScreen';

import { getDbConnection } from './utils/db';

const Stack = createNativeStackNavigator();

export default function App() {
  const [db, setDb] = useState(null);

  useEffect(() => {
    async function initDB() {
      try {
        const database = await getDbConnection();
        setDb(database);
      } catch (e) {
        console.error('Failed to load DB:', e);
      }
    }
    initDB();
  }, []);

  if (!db) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#121212' }}>
        <ActivityIndicator size="large" color="#739552" />
        <Text style={{ marginTop: 10, color: '#fff' }}>Loading offline database...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerStyle: { backgroundColor: '#212121' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: 'bold' },
        }}
      >
        <Stack.Screen name="Home">
          {(props) => <HomeScreen {...props} db={db} />}
        </Stack.Screen>
        <Stack.Screen name="Puzzles">
          {(props) => <PuzzleScreen {...props} db={db} />}
        </Stack.Screen>
        <Stack.Screen name="Openings">
          {(props) => <OpeningsScreen {...props} db={db} />}
        </Stack.Screen>
        <Stack.Screen name="Analysis" component={AnalysisScreen} />
        <Stack.Screen name="Profile">
          {(props) => <ProfileScreen {...props} db={db} />}
        </Stack.Screen>
        <Stack.Screen name="Visualization" options={{ title: 'Visualization Hub' }}>
          {(props) => <VisualizationHubScreen {...props} db={db} />}
        </Stack.Screen>
        <Stack.Screen name="BlindPuzzle" options={{ title: 'Blind Puzzle Mode' }}>
          {(props) => <BlindPuzzleScreen {...props} db={db} />}
        </Stack.Screen>
        <Stack.Screen name="CoordinateTrainer" options={{ title: 'Coordinate Trainer' }}>
          {(props) => <CoordinateTrainerScreen {...props} db={db} />}
        </Stack.Screen>
        <Stack.Screen name="PositionReconstruction" options={{ title: 'Position Reconstruction' }}>
          {(props) => <PositionReconstructionScreen {...props} db={db} />}
        </Stack.Screen>
        <Stack.Screen name="PgnReplay" options={{ title: 'PGN-Only Replay' }}>
          {(props) => <PgnReplayScreen {...props} db={db} />}
        </Stack.Screen>
        <Stack.Screen name="VisualizationProfile" options={{ title: 'Visualization Stats' }}>
          {(props) => <VisualizationProfileScreen {...props} />}
        </Stack.Screen>
        <Stack.Screen name="PlayFromMiddle" options={{ title: 'Play from Middle' }}>
          {(props) => <PlayFromMiddleScreen {...props} db={db} />}
        </Stack.Screen>
        <Stack.Screen name="PlayFromMiddleStats" options={{ title: 'Play from Middle Stats' }}>
          {(props) => <PlayFromMiddleStatsScreen {...props} />}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}
