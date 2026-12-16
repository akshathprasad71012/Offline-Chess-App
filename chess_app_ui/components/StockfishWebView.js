import React, { useState, useEffect, useRef } from 'react';
import { WebView } from 'react-native-webview';
import { useAssets } from 'expo-asset';

export default function StockfishWebView({
  fen,
  onEval,
  onBestMove,
  isGameOver = false,
  turn = 'w',
  mode = 'analysis', // 'analysis' | 'baseline' | 'play'
  elo = null, // null / 'max' for full strength, or 1500 / 1800 / 2200
  isEngineTurn = false,
  moveTimeMs = 800,
  baselineDepth = 12,
  searchKey = 0,
  onEngineMove,
  onBaselineComplete,
}) {
  const webViewRef = useRef(null);
  const [assets] = useAssets([require('../assets/stockfish.js.txt')]);
  const [htmlReady, setHtmlReady] = useState(false);
  const [htmlContent, setHtmlContent] = useState('');
  const [engineReady, setEngineReady] = useState(false);
  const infiniteEvalTimeoutRef = useRef(null);

  // UCI State Machine refs
  const isSearchingRef = useRef(false);
  const waitingReadyRef = useRef(false);
  const pendingJobRef = useRef(null);
  const activeJobRef = useRef(null);
  const appliedEloRef = useRef(null);
  const latestScoreRef = useRef({ cp: null, mate: null, depth: 0, pv: '' });

  // Latest callbacks in refs to avoid stale closures inside onMessage
  const onEvalRef = useRef(onEval);
  const onBestMoveRef = useRef(onBestMove);
  const onEngineMoveRef = useRef(onEngineMove);
  const onBaselineCompleteRef = useRef(onBaselineComplete);
  onEvalRef.current = onEval;
  onBestMoveRef.current = onBestMove;
  onEngineMoveRef.current = onEngineMove;
  onBaselineCompleteRef.current = onBaselineComplete;

  useEffect(() => {
    if (assets && assets[0]) {
      const loadStockfish = async () => {
        const res = await fetch(assets[0].localUri || assets[0].uri);
        const scriptContent = await res.text();

        const html = `
          <html>
          <head>
            <script>
              const stockfishCode = ${JSON.stringify(scriptContent)};
              try {
                const blob = new Blob([stockfishCode], { type: 'application/javascript' });
                const workerUrl = URL.createObjectURL(blob);
                window.worker = new Worker(workerUrl);

                window.worker.onmessage = function(e) {
                  const msg = typeof e.data === 'string' ? e.data : String(e.data);
                  window.ReactNativeWebView.postMessage(msg);
                };

                window.worker.onerror = function(err) {
                  window.ReactNativeWebView.postMessage("ENGINE_ERROR:" + (err.message || err));
                };

                // Boot engine & confirm WASM initialization via uciok
                window.worker.postMessage("uci");
              } catch (e) {
                window.ReactNativeWebView.postMessage("ERROR creating worker: " + e.message);
              }
            </script>
          </head>
          <body></body>
          </html>
        `;
        setHtmlContent(html);
        setHtmlReady(true);
      };
      loadStockfish();
    }
  }, [assets]);

  const sendCommand = (cmd) => {
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(
        `if (window.worker) { window.worker.postMessage(${JSON.stringify(cmd)}); } true;`
      );
    }
  };

  const dispatchPendingJob = () => {
    const job = pendingJobRef.current;
    if (!job) return;

    const targetEloKey =
      job.mode === 'baseline' || !job.elo || job.elo === 'max' ? 'max' : String(job.elo);

    if (appliedEloRef.current !== targetEloKey) {
      appliedEloRef.current = targetEloKey;
      if (targetEloKey === 'max') {
        sendCommand('setoption name UCI_LimitStrength value false');
      } else {
        sendCommand('setoption name UCI_LimitStrength value true');
        sendCommand(`setoption name UCI_Elo value ${targetEloKey}`);
      }
      waitingReadyRef.current = true;
      sendCommand('isready');
      return;
    }

    pendingJobRef.current = null;
    activeJobRef.current = job;
    isSearchingRef.current = true;
    latestScoreRef.current = { cp: null, mate: null, depth: 0, pv: '' };

    if (job.mode === 'analysis' && onBestMoveRef.current) {
      onBestMoveRef.current('');
    }

    sendCommand(`position fen ${job.fen}`);
    if (job.moveTimeMs > 0) {
      sendCommand(`go movetime ${job.moveTimeMs}`);
    } else if (job.depth > 0) {
      sendCommand(`go depth ${job.depth}`);
    } else {
      sendCommand('go infinite');
    }
  };

  const requestSearch = (job) => {
    pendingJobRef.current = job;
    if (isSearchingRef.current) {
      sendCommand('stop');
      return;
    }
    if (waitingReadyRef.current) {
      return;
    }
    dispatchPendingJob();
  };

  const stopSearch = () => {
    pendingJobRef.current = null;
    if (isSearchingRef.current) {
      sendCommand('stop');
    }
  };

  useEffect(() => {
    if (!engineReady) return;

    if (infiniteEvalTimeoutRef.current) {
      clearTimeout(infiniteEvalTimeoutRef.current);
      infiniteEvalTimeoutRef.current = null;
    }

    if (isGameOver || !fen) {
      stopSearch();
      return;
    }

    if (mode === 'baseline') {
      if (onEvalRef.current) onEvalRef.current('Evaluating start position...');
      requestSearch({ mode: 'baseline', fen, depth: baselineDepth, moveTimeMs: 0, elo: null, turn });
      return;
    }

    if (mode === 'play') {
      if (!isEngineTurn) {
        stopSearch();
        return;
      }
      requestSearch({ mode: 'play', fen, depth: 0, moveTimeMs, elo, turn });
      return;
    }

    // Default: 'analysis'
    if (onEvalRef.current) onEvalRef.current('Calculating...');
    requestSearch({ mode: 'analysis', fen, depth: 6, moveTimeMs: 0, elo, turn });

    infiniteEvalTimeoutRef.current = setTimeout(() => {
      requestSearch({ mode: 'analysis', fen, depth: 0, moveTimeMs: 0, elo, turn });
    }, 3000);

    return () => {
      if (infiniteEvalTimeoutRef.current) clearTimeout(infiniteEvalTimeoutRef.current);
    };
  }, [fen, engineReady, isGameOver, mode, elo, isEngineTurn, moveTimeMs, baselineDepth, searchKey]);

  const onMessage = (event) => {
    const raw = event.nativeEvent.data;
    if (!raw) return;

    const lines = String(raw).split(/\r?\n/);
    for (const line of lines) {
      if (!line) continue;

      if (line === 'uciok') {
        setEngineReady(true);
        continue;
      }

      if (line === 'readyok') {
        waitingReadyRef.current = false;
        dispatchPendingJob();
        continue;
      }

      if (line.startsWith('bestmove')) {
        isSearchingRef.current = false;
        const finishedJob = activeJobRef.current;
        activeJobRef.current = null;

        if (!pendingJobRef.current && finishedJob) {
          const moveToken = line.split(/\s+/)[1];
          if (finishedJob.mode === 'baseline' && onBaselineCompleteRef.current) {
            onBaselineCompleteRef.current({
              ...latestScoreRef.current,
              bestMove: moveToken && moveToken !== '(none)' ? moveToken : '',
            });
          } else if (finishedJob.mode === 'play' && onEngineMoveRef.current) {
            if (moveToken && moveToken !== '(none)') {
              onEngineMoveRef.current(moveToken);
            }
          }
        }

        if (pendingJobRef.current && !waitingReadyRef.current) {
          dispatchPendingJob();
        }
        continue;
      }

      // Ignore stale evaluations while stopping, configuring options, or idle
      if (pendingJobRef.current !== null || waitingReadyRef.current || !activeJobRef.current) {
        continue;
      }

      if (line.startsWith('info depth')) {
        const activeJob = activeJobRef.current;
        const depthMatch = line.match(/info depth (\d+)/);
        const currentDepth = depthMatch ? parseInt(depthMatch[1], 10) : 0;
        const isBound = line.includes('lowerbound') || line.includes('upperbound');

        const cpMatch = line.match(/score cp (-?\d+)/);
        if (cpMatch) {
          const rawCp = parseInt(cpMatch[1], 10);
          if (!isBound) {
            latestScoreRef.current.cp = rawCp;
            latestScoreRef.current.mate = null;
            latestScoreRef.current.depth = currentDepth;
          }
          if (onEvalRef.current && activeJob.mode === 'analysis') {
            let evalScore = rawCp / 100;
            if (activeJob.turn === 'b') {
              evalScore = -evalScore;
            }
            onEvalRef.current(`${evalScore > 0 ? '+' : ''}${evalScore.toFixed(2)} (Depth ${currentDepth})`);
          }
        }

        const mateMatch = line.match(/score mate (-?\d+)/);
        if (mateMatch) {
          const rawMate = parseInt(mateMatch[1], 10);
          if (!isBound) {
            latestScoreRef.current.mate = rawMate;
            latestScoreRef.current.cp = rawMate > 0 ? 30000 - rawMate : -30000 - rawMate;
            latestScoreRef.current.depth = currentDepth;
          }
          if (onEvalRef.current && activeJob.mode === 'analysis') {
            let mateIn = rawMate;
            if (activeJob.turn === 'b') {
              mateIn = -mateIn;
            }
            onEvalRef.current(`M${mateIn > 0 ? '+' : ''}${mateIn} (Depth ${currentDepth})`);
          }
        }

        const pvMatch = line.match(/ pv (.*?)(?: |$)/);
        if (pvMatch && pvMatch[1]) {
          latestScoreRef.current.pv = pvMatch[1];
          if (onBestMoveRef.current && activeJob.mode === 'analysis') {
            onBestMoveRef.current(pvMatch[1]);
          }
        }
      }
    }
  };

  if (!htmlReady) return null;

  return (
    <WebView
      ref={webViewRef}
      originWhitelist={['*']}
      source={{ html: htmlContent, baseUrl: 'https://localhost' }}
      onMessage={onMessage}
      javaScriptEnabled={true}
      style={{ width: 0, height: 0, display: 'none' }}
    />
  );
}
