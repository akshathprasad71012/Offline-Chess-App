import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text, View, ActivityIndicator } from 'react-native';

import HomeScreen from './screens/HomeScreen';
import PuzzleScreen from './screens/PuzzleScreen';
import OpeningsScreen from './screens/OpeningsScreen';
import ProfileScreen from './screens/ProfileScreen';
import AnalysisScreen from './screens/AnalysisScreen';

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
        console.error("Failed to load DB:", e);
      }
    }
    initDB();
  }, []);

  if (!db) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0000ff" />
        <Text style={{ marginTop: 10 }}>Loading offline database...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home" screenOptions={{
        headerStyle: { backgroundColor: '#212121' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' }
      }}>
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
      </Stack.Navigator>
    </NavigationContainer>
  );
}
