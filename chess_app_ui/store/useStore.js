import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

const initialVisualizationStats = {
  blindPuzzles: {
    rating: 1400,
    totalAttempted: 0,
    solved: 0,
    currentStreak: 0,
    bestStreak: 0,
    totalStudySeconds: 0,
    avgStudySeconds: 0,
    history: [],
  },
  coordinateTrainer: {
    highScore30s: 0,
    highScore60s: 0,
    bestStreak: 0,
    currentStreak: 0,
    totalPracticed: 0,
    avgResponseTimeMs: 0,
    history: [],
  },
  positionReconstruction: {
    totalPositions: 0,
    avgAccuracy: 0,
    bestAccuracy: 0,
    currentStreak: 0,
    totalStudySeconds: 0,
    avgStudySeconds: 0,
    history: [],
  },
  pgnReplay: {
    totalDrills: 0,
    solved: 0,
    currentStreak: 0,
    bestStreak: 0,
    totalStudySeconds: 0,
    avgStudySeconds: 0,
    history: [],
  },
};

export const useStore = create(
  persist(
    (set) => ({
      userRating: 1500,
      puzzleHistory: [],
      bookmarkedOpenings: [],
      densityPreference: 'sparse',
      setDensityPreference: (densityPreference) => set({ densityPreference }),
      playFromMiddleElo: 1500,
      setPlayFromMiddleElo: (playFromMiddleElo) => set({ playFromMiddleElo }),
      playFromMiddleHistory: [],
      visualizationStats: { ...initialVisualizationStats },

      updateRating: (won, puzzleRating) =>
        set((state) => {
          const pRating = parseInt(puzzleRating, 10) || 1500;
          const expected = 1 / (1 + Math.pow(10, (pRating - state.userRating) / 400));
          const score = won ? 1 : 0;
          const k = 32;
          const newRating = Math.round(state.userRating + k * (score - expected));
          return { userRating: newRating };
        }),

      addPuzzleToHistory: (puzzle, won) =>
        set((state) => ({
          puzzleHistory: [{ ...puzzle, won, date: new Date().toISOString() }, ...state.puzzleHistory].slice(0, 50),
        })),

      toggleBookmarkOpening: (opening) =>
        set((state) => {
          const exists = state.bookmarkedOpenings.find(
            (o) => o.eco === opening.eco && o.name === opening.name && o.uci === opening.uci
          );
          if (exists) {
            return {
              bookmarkedOpenings: state.bookmarkedOpenings.filter(
                (o) => !(o.eco === opening.eco && o.name === opening.name && o.uci === opening.uci)
              ),
            };
          }
          return { bookmarkedOpenings: [...state.bookmarkedOpenings, opening] };
        }),

      recordBlindPuzzleResult: (won, puzzleRating, studySeconds, puzzleId) =>
        set((state) => {
          const prev = state.visualizationStats?.blindPuzzles || initialVisualizationStats.blindPuzzles;
          const pRating = parseInt(puzzleRating, 10) || prev.rating;
          const expected = 1 / (1 + Math.pow(10, (pRating - prev.rating) / 400));
          const score = won ? 1 : 0;
          const newRating = Math.max(400, Math.round(prev.rating + 32 * (score - expected)));

          const currentStreak = won ? (prev.currentStreak || 0) + 1 : 0;
          const bestStreak = Math.max(currentStreak, prev.bestStreak || 0);
          const totalAttempted = (prev.totalAttempted || 0) + 1;
          const totalStudySeconds = (prev.totalStudySeconds || 0) + (studySeconds || 0);
          const avgStudySeconds = Math.round(totalStudySeconds / Math.max(1, totalAttempted));

          const entry = {
            date: new Date().toISOString(),
            puzzleId: puzzleId || '',
            puzzleRating: pRating,
            won,
            studySeconds: studySeconds || 0,
          };

          return {
            visualizationStats: {
              ...state.visualizationStats,
              blindPuzzles: {
                rating: newRating,
                totalAttempted,
                solved: (prev.solved || 0) + (won ? 1 : 0),
                currentStreak,
                bestStreak,
                totalStudySeconds,
                avgStudySeconds,
                history: [entry, ...(prev.history || [])].slice(0, 50),
              },
            },
          };
        }),

      recordCoordinateResult: (drillMode, score, avgTimeMs, streak) =>
        set((state) => {
          const prev = state.visualizationStats?.coordinateTrainer || initialVisualizationStats.coordinateTrainer;
          const prevTotal = prev.totalPracticed || 0;
          const totalPracticed = prevTotal + score;
          const prevAvg = prev.avgResponseTimeMs || 0;
          const avgResponseTimeMs =
            prevAvg !== 0 ? Math.round((prevAvg * prevTotal + avgTimeMs * score) / Math.max(1, totalPracticed)) : avgTimeMs;

          let highScore30s = prev.highScore30s || 0;
          let highScore60s = prev.highScore60s || 0;
          if (drillMode === '30s') {
            highScore30s = Math.max(highScore30s, score);
          } else if (drillMode === '60s') {
            highScore60s = Math.max(highScore60s, score);
          }

          const bestStreak = Math.max(prev.bestStreak || 0, streak || 0);
          const entry = {
            date: new Date().toISOString(),
            drillMode,
            score,
            avgTimeMs,
            streak: streak || 0,
          };

          return {
            visualizationStats: {
              ...state.visualizationStats,
              coordinateTrainer: {
                highScore30s,
                highScore60s,
                bestStreak,
                currentStreak: streak || 0,
                totalPracticed,
                avgResponseTimeMs,
                history: [entry, ...(prev.history || [])].slice(0, 50),
              },
            },
          };
        }),

      recordReconstructionResult: (accuracyPercent, correctPieces, totalPieces, studySeconds) =>
        set((state) => {
          const prev =
            state.visualizationStats?.positionReconstruction || initialVisualizationStats.positionReconstruction;
          const prevTotal = prev.totalPositions || 0;
          const totalPositions = prevTotal + 1;
          const avgAccuracy = Math.round(((prev.avgAccuracy || 0) * prevTotal + accuracyPercent) / totalPositions);
          const bestAccuracy = Math.max(prev.bestAccuracy || 0, accuracyPercent);
          const currentStreak = accuracyPercent >= 90 ? (prev.currentStreak || 0) + 1 : 0;
          const totalStudySeconds = (prev.totalStudySeconds || 0) + (studySeconds || 0);
          const avgStudySeconds = Math.round(totalStudySeconds / totalPositions);

          const entry = {
            date: new Date().toISOString(),
            accuracyPercent,
            correctPieces,
            totalPieces,
            studySeconds: studySeconds || 0,
          };

          return {
            visualizationStats: {
              ...state.visualizationStats,
              positionReconstruction: {
                totalPositions,
                avgAccuracy,
                bestAccuracy,
                currentStreak,
                totalStudySeconds,
                avgStudySeconds,
                history: [entry, ...(prev.history || [])].slice(0, 50),
              },
            },
          };
        }),

      recordPgnReplayResult: (won, gameId, questionType, studySeconds) =>
        set((state) => {
          const prev = state.visualizationStats?.pgnReplay || initialVisualizationStats.pgnReplay;
          const currentStreak = won ? (prev.currentStreak || 0) + 1 : 0;
          const bestStreak = Math.max(currentStreak, prev.bestStreak || 0);
          const totalDrills = (prev.totalDrills || 0) + 1;
          const totalStudySeconds = (prev.totalStudySeconds || 0) + (studySeconds || 0);
          const avgStudySeconds = Math.round(totalStudySeconds / totalDrills);

          const entry = {
            date: new Date().toISOString(),
            gameId,
            questionType,
            won,
            studySeconds: studySeconds || 0,
          };

          return {
            visualizationStats: {
              ...state.visualizationStats,
              pgnReplay: {
                totalDrills,
                solved: (prev.solved || 0) + (won ? 1 : 0),
                currentStreak,
                bestStreak,
                totalStudySeconds,
                avgStudySeconds,
                history: [entry, ...(prev.history || [])].slice(0, 50),
              },
            },
          };
        }),

      resetVisualizationStats: () =>
        set(() => ({
          visualizationStats: { ...initialVisualizationStats },
        })),

      recordPlayFromMiddleResult: (entry) =>
        set((state) => ({
          playFromMiddleHistory: [
            { ...entry, date: new Date().toISOString() },
            ...(state.playFromMiddleHistory || []),
          ].slice(0, 100),
        })),

      clearPlayFromMiddleHistory: () => set({ playFromMiddleHistory: [] }),
    }),
    {
      name: 'chess-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
