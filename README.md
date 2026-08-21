# ♟️ Chess Master - React Native Offline App

A highly optimized, completely offline Chess application built with React Native and Expo. Designed to be blazing fast, minimalist, and deeply integrated with Stockfish.

![App Icon](chess_app_ui/assets/custom-icon.jpg)

## 🚀 Features

- **Instant Puzzles**: Features an offline SQLite database parsed from the Lichess puzzle dataset, serving curated puzzles matching your dynamic Elo rating.
- **Openings Explorer**: Explore the vast tree of chess openings completely offline. Make custom moves, explore off-book lines, and bookmark variations directly to your profile.
- **Free Analysis**: A complete drag-and-drop sandbox for dissecting positions.
- **Stockfish Integration**: Uses a native Web Worker architecture to run Stockfish entirely offline without ever freezing the UI. Instantly evaluates positions, displays the `Best Move` in human-readable Standard Algebraic Notation (SAN), and dives deep when you stop moving.

## 🏗️ Architecture

Running a heavy C-compiled engine like Stockfish inside a React Native app is notoriously difficult because it locks up the main JavaScript thread, causing the UI to completely freeze.

We solved this by injecting Stockfish into a headless `<WebView>` and spinning it up in a `Blob` Web Worker. We then implemented a highly strict **Universal Chess Interface (UCI) State Machine** over the React Native bridge. 

This state machine flawlessly handles asynchronous evaluations, eliminates "ghost outputs" (where the engine evaluates old positions because the user moved too fast), and actively manages battery consumption by swapping between shallow and infinite depths.

👉 **[Read the complete Engine Architecture breakdown here!](Engine_Architecture.md)**

## 📦 Download

You can find the fully bundled Android release in this repository!
- **[Chess-App-Release.apk](./Chess-App-Release.apk)** 

Simply download the APK file to your Android device, grant installation permissions, and enjoy!

## 💻 Tech Stack
- **Framework**: React Native / Expo (SDK 54)
- **Engine**: Stockfish 10 (ASM.js Web Worker)
- **State**: Zustand + AsyncStorage
- **Database**: Expo SQLite (Legacy) + Pre-baked Offline Lichess datasets

## 🛠️ Local Development
If you want to build the project locally, please note the massive dataset files (`.zst`, `.parquet`) have been excluded from this repo.

```bash
cd chess_app_ui
npm install
npm start
```
