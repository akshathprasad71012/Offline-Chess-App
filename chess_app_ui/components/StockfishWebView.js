import React, { useState, useEffect, useRef } from 'react';
import { WebView } from 'react-native-webview';
import { useAssets } from 'expo-asset';

export default function StockfishWebView({ fen, onEval, onBestMove, isGameOver, turn }) {
  const webViewRef = useRef(null);
  const [assets] = useAssets([require('../assets/stockfish.js.txt')]);
  const [htmlReady, setHtmlReady] = useState(false);
  const [htmlContent, setHtmlContent] = useState('');
  const [engineReady, setEngineReady] = useState(false);
  const infiniteEvalTimeoutRef = useRef(null);

  // UCI State Machine
  const isSearchingRef = useRef(false);
  const targetFenRef = useRef(null);
  const targetDepthRef = useRef(0);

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
              const workerCode = stockfishCode + '\\n' + 
                'var engine = STOCKFISH();\\n' +
                'engine.onmessage = function(event) { postMessage(event); };\\n' +
                'self.onmessage = function(e) { engine.postMessage(e.data); };';
                
              try {
                const blob = new Blob([workerCode], {type: 'application/javascript'});
                const workerUrl = URL.createObjectURL(blob);
                window.worker = new Worker(workerUrl);
                
                window.worker.onmessage = function(e) {
                  const msg = typeof e === 'string' ? e : e.data;
                  window.ReactNativeWebView.postMessage(msg);
                };

                window.ReactNativeWebView.postMessage("ENGINE_READY");
              } catch (e) {
                window.ReactNativeWebView.postMessage("ERROR creating worker: " + e.message);
              }
              
              window.addEventListener('message', function(event) {
                if (window.worker) {
                  window.worker.postMessage(event.data);
                }
              });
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
      webViewRef.current.injectJavaScript(`
        if (window.worker) {
          window.worker.postMessage("${cmd}");
        }
        true;
      `);
    }
  };

  const startSearch = (searchFen, depth) => {
    targetFenRef.current = null;
    isSearchingRef.current = true;
    if (onBestMove) onBestMove(''); // Clear previous best move
    sendCommand("position fen " + searchFen);
    if (depth > 0) {
      sendCommand("go depth " + depth);
    } else {
      sendCommand("go infinite");
    }
  };

  const scheduleSearch = (searchFen, depth) => {
    if (isSearchingRef.current) {
      targetFenRef.current = searchFen;
      targetDepthRef.current = depth;
      sendCommand("stop");
    } else {
      startSearch(searchFen, depth);
    }
  };

  useEffect(() => {
    if (!engineReady) return;
    
    if (infiniteEvalTimeoutRef.current) {
      clearTimeout(infiniteEvalTimeoutRef.current);
      infiniteEvalTimeoutRef.current = null;
    }

    if (isGameOver) {
      if (isSearchingRef.current) sendCommand("stop");
      return;
    }

    onEval('Calculating...');
    scheduleSearch(fen, 6);

    infiniteEvalTimeoutRef.current = setTimeout(() => {
      scheduleSearch(fen, 0); // 0 means infinite
    }, 3000);

    return () => {
      if (infiniteEvalTimeoutRef.current) clearTimeout(infiniteEvalTimeoutRef.current);
    }
  }, [fen, engineReady, isGameOver]);

  const onMessage = (event) => {
    const line = event.nativeEvent.data;

    if (line === "ENGINE_READY") {
      setEngineReady(true);
      return;
    }

    if (line.startsWith('bestmove')) {
      isSearchingRef.current = false;
      if (targetFenRef.current !== null) {
        startSearch(targetFenRef.current, targetDepthRef.current);
      }
      return;
    }

    // Ignore stale evaluations while waiting for engine to stop
    if (targetFenRef.current !== null) return;

    if (line && line.startsWith('info depth')) {
      let currentDepth = '';
      const depthMatch = line.match(/info depth (\d+)/);
      if (depthMatch) {
        currentDepth = depthMatch[1];
      }

      const match = line.match(/score cp (-?\d+)/);
      if (match) {
        let evalScore = parseInt(match[1]) / 100;
        if (turn === 'b') {
          evalScore = -evalScore;
        }
        onEval(`${evalScore > 0 ? '+' : ''}${evalScore.toFixed(2)} (Depth ${currentDepth})`);
      }
      
      const mateMatch = line.match(/score mate (-?\d+)/);
      if (mateMatch) {
        let mateIn = parseInt(mateMatch[1]);
        if (turn === 'b') {
          mateIn = -mateIn;
        }
        onEval(`M${mateIn > 0 ? '+' : ''}${mateIn} (Depth ${currentDepth})`);
      }
      
      if (onBestMove) {
        const pvMatch = line.match(/ pv (.*?)(?: |$)/);
        if (pvMatch && pvMatch[1]) {
          onBestMove(pvMatch[1]);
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
      style={{ width: 0, height: 0, display: 'none' }}
    />
  );
}
