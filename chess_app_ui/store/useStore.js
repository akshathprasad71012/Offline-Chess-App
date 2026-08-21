import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const useStore = create(
  persist(
    (set) => ({
      userRating: 1500,
      puzzleHistory: [],
      bookmarkedOpenings: [],
      
      updateRating: (won, puzzleRating) => set((state) => {
        const pRating = parseInt(puzzleRating, 10);
        const expected = 1 / (1 + Math.pow(10, (pRating - state.userRating) / 400));
        const score = won ? 1 : 0;
        const k = 32;
        const newRating = Math.round(state.userRating + k * (score - expected));
        return { userRating: newRating };
      }),

      addPuzzleToHistory: (puzzle, won) => set((state) => ({
        puzzleHistory: [{ ...puzzle, won, date: new Date().toISOString() }, ...state.puzzleHistory].slice(0, 50)
      })),

      toggleBookmarkOpening: (opening) => set((state) => {
        const exists = state.bookmarkedOpenings.find(o => 
          o.eco === opening.eco && o.name === opening.name && o.uci === opening.uci
        );
        if (exists) {
          return { bookmarkedOpenings: state.bookmarkedOpenings.filter(o => 
            !(o.eco === opening.eco && o.name === opening.name && o.uci === opening.uci)
          ) };
        }
        return { bookmarkedOpenings: [...state.bookmarkedOpenings, opening] };
      })
    }),
    {
      name: 'chess-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
