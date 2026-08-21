# 🚀 React Native Stockfish Engine Architecture

Integrating a heavy C-compiled chess engine (Stockfish) into a mobile React Native environment presents massive performance and asynchronous communication hurdles. 

This document details the precise architecture and State Machine constructed in this application to ensure **buttery smooth UI**, **instant evaluations**, and **zero memory leaks or cross-contamination** when analyzing rapidly moving positions.

---

## 🛑 Problem 1: Main Thread Blocking (UI Freezing)
React Native has a single JavaScript thread for UI logic. If you initialize Stockfish.js directly inside a standard React Native component, the recursive engine loops will completely freeze the app, preventing piece dragging or screen navigation.

**✅ Solution: The Headless WebView & Blob Worker**
We entirely decoupled the engine from the React Native thread by injecting it into a hidden, headless `<WebView>` component. 
1. We read the raw engine code (`stockfish.js.txt`) as a string from assets.
2. We wrap it in a `Blob` and spawn a dedicated HTML5 `Web Worker`.
3. The React Native thread and the Web Worker communicate strictly via asynchronous `postMessage` bridges.

> [!WARNING] 
> **Origin Security Policies:** Android WebViews strictly block Web Workers spawned from raw HTML strings because they default to a `null` origin. We bypassed this by explicitly passing `baseUrl: 'https://localhost'` to the WebView source, satisfying strict Content Security Policies.

---

## 🛑 Problem 2: The "Ghost Output" Race Condition
If a user rapidly plays 5 moves in 1 second, the React Native bridge sends a rapid barrage of `stop`, `position`, and `go` commands. Because stopping a deep engine search takes a split second, Stockfish often continues to spit out `info` lines for the *old* position while it is trying to halt. 

If the UI blindly accepts these outputs, it creates a jumpy, highly inaccurate evaluation glitch (e.g., displaying `+8.00` for a split second because of a previous move).

**✅ Solution: Strict UCI Bridge State Machine**
We implemented a rigid lock-and-key state machine on the React Native side that strictly adheres to the Universal Chess Interface (UCI) protocol.

```mermaid
stateDiagram-v2
    [*] --> Idle
    
    Idle --> Stopping : User makes a move
    note right of Stopping
      UI sends "stop"
      Sets targetFen = New Position
      Ignores ALL incoming lines
    end note
    
    Stopping --> Starting : Engine outputs "bestmove"
    note right of Starting
      Engine has 100% halted.
      UI sends "position fen" + "go"
      targetFen = null (Unlocks UI)
    end note
    
    Starting --> Searching : Engine outputs "info"
    note right of Searching
      UI actively updates Eval/Best Move
    end note
    
    Searching --> Stopping : User makes another move
```

### The "Bestmove" Lock
When a user makes a move:
1. The UI queues the new FEN.
2. The UI sends `stop` and completely **locks** the message parser, aggressively dropping all incoming evaluation data.
3. It waits exclusively for Stockfish to output the literal string `bestmove`.
4. Only when `bestmove` is received (proving the old search is dead), does the UI unlock, send the queued FEN, and accept new data.

---

## 🛑 Problem 3: Battery Drain vs. Responsiveness
Users expect an instant evaluation the moment they drop a piece, but they also want deep analysis if they stare at a complex position for several seconds. Spamming `go infinite` on every rapid move wastes enormous battery power and slows down the stop/start pipeline.

**✅ Solution: The Shallow-to-Deep Debounce**
When a position clears the state machine and is ready to be analyzed:
1. The app instantly sends `go depth 6`. 
2. This completes in milliseconds, providing an instant baseline evaluation to the user.
3. The app secretly starts a **3-second timeout**. 
4. If the user doesn't touch the board for 3 seconds, the state machine triggers an interrupt, cleanly stops the depth 6 search (if it hasn't finished), and smoothly upgrades the command to `go infinite` for a deep, battery-intensive dive.

---

## 🛑 Problem 4: Asynchronous Boot Failures
Because injecting JavaScript into a WebView happens almost instantly, sending `go` commands before the Web Worker had finished parsing the massive Stockfish WASM/ASM blob caused commands to vanish into the void.

**✅ Solution: The `ENGINE_READY` Handshake**
The React Native side refuses to mount its `useEffect` listeners until the WebView explicitly pings back an `"ENGINE_READY"` message from inside the HTML block, confirming the Worker has successfully allocated memory and is listening.

---

## 🛑 Problem 5: Infinite Ghost Processing
If a game ended in checkmate, the engine would happily continue calculating the previous move at `go infinite` in the background forever, melting the phone's battery even if the user stared at the "Checkmate" screen.

**✅ Solution: Game Over Halt**
The state machine strictly monitors `chess.isGameOver()`. The moment it flags true, the app fires a final `stop` command and deliberately unmounts the search scheduler, enforcing total engine silence on completed games.
