import { useEffect, useRef, useState } from 'react';

const CameraStream = ({ onStreamReady, cameraType = 'in', wsPort = 5001 }) => {
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const detectionCanvasRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState('');
  const playerRef = useRef(null);
  const copyIntervalRef = useRef(null);

  useEffect(() => {
    const script = document.createElement('script');
    script.src = '/jsmpeg.min.js';
    script.async = true;
    script.onload = () => {
      console.log(`✅ JSMpeg loaded for ${cameraType.toUpperCase()} camera`);
      initializeStream();
    };
    script.onerror = () => {
      setError('Failed to load JSMpeg');
    };
    document.body.appendChild(script);

    return () => {
      cleanup();
      try {
        document.body.removeChild(script);
      } catch (e) {
        // Ignore
      }
    };
  }, [cameraType, wsPort]);

  const cleanup = () => {
    if (copyIntervalRef.current) {
      clearInterval(copyIntervalRef.current);
    }
    if (playerRef.current) {
      playerRef.current.destroy();
    }
  };

  const copyFramesToDetectionCanvas = () => {
    const canvas = canvasRef.current;
    const detCanvas = detectionCanvasRef.current;

    if (!canvas || !detCanvas) return;
    if (canvas.width === 0 || canvas.height === 0) return;

    const ctx = detCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    try {
      ctx.drawImage(canvas, 0, 0, detCanvas.width, detCanvas.height);
    } catch (err) {
      console.error('Frame copy error:', err);
    }
  };

  const initializeStream = () => {
    if (!window.JSMpeg) {
      console.error('❌ JSMpeg not available');
      return;
    }

    console.log(`🎥 Initializing ${cameraType.toUpperCase()} camera on port ${wsPort}...`);

    const canvas = canvasRef.current;
    const detCanvas = detectionCanvasRef.current;
    const overlay = overlayRef.current;

    if (!canvas || !detCanvas || !overlay) {
      console.error('❌ Canvas elements not available');
      return;
    }

    detCanvas.width = 1280;
    detCanvas.height = 720;
    overlay.width = 1280;
    overlay.height = 720;

    // ✅ Optimize canvas for frequent reads (Face Detection)
    detCanvas.getContext('2d', { willReadFrequently: true });

    try {
      const player = new window.JSMpeg.Player(`ws://localhost:${wsPort}`, {
        canvas: canvas,
        autoplay: true,
        audio: false,
        loop: false,
        disableGl: true,
        disableWebAssembly: false,
        preserveDrawingBuffer: true,
        progressive: true,
        throttled: false,
        chunkSize: 1024 * 1024,
        maxAudioLag: 0,
        videoBufferSize: 1024 * 1024,
        onVideoDecode: () => {
          if (!isConnected) {
            console.log(`✅ ${cameraType.toUpperCase()} camera playing!`);
            setIsConnected(true);
            setError('');

            if (copyIntervalRef.current) {
              clearInterval(copyIntervalRef.current);
            }
            copyIntervalRef.current = setInterval(copyFramesToDetectionCanvas, 40);

            onStreamReady(detCanvas, overlay);
            console.log(`✅ ${cameraType.toUpperCase()} stream initialized!`);
          }
        },
        onSourceCompleted: () => {
          console.log(`📡 ${cameraType.toUpperCase()} stream completed`);
          setIsConnected(false);
        }
      });

      playerRef.current = player;

      setTimeout(() => {
        if (!isConnected) {
          setError(`${cameraType.toUpperCase()} camera timeout - check connection`);
        }
      }, 10000);

    } catch (err) {
      console.error('❌ Player init error:', err);
      setError('Failed to initialize player');
    }
  };

  const getCameraLabel = () => {
    return cameraType === 'in' ? '🚪 IN Camera' : '👋 OUT Camera';
  };

  const getCameraColor = () => {
    return cameraType === 'in' ? '#32a629' : '#ff9900';
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      background: '#000',
      overflow: 'hidden'
    }}>
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: 'block',
          zIndex: 1
        }}
      />

      <canvas
        ref={detectionCanvasRef}
        style={{ display: 'none' }}
      />

      <canvas
        ref={overlayRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          pointerEvents: 'none',
          zIndex: 2
        }}
      />

      {!isConnected && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          color: error ? '#ff4444' : getCameraColor(),
          fontSize: '20px',
          textAlign: 'center',
          background: 'rgba(0, 0, 0, 0.95)',
          padding: '40px 60px',
          borderRadius: '16px',
          zIndex: 100,
          border: `3px solid ${error ? '#ff4444' : getCameraColor()}`
        }}>
          <div style={{
            fontSize: '48px',
            marginBottom: '20px',
            animation: error ? 'none' : 'spin 2s linear infinite'
          }}>
            {error ? '⚠️' : '⏳'}
          </div>
          {error || `Connecting to ${getCameraLabel()}...`}
          <div style={{
            fontSize: '14px',
            marginTop: '15px',
            color: '#888'
          }}>
            720p HD Mode
          </div>
          <style>{`
            @keyframes spin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      )}

      {isConnected && (
        <div style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          background: 'rgba(0, 0, 0, 0.8)',
          padding: '10px 16px',
          borderRadius: '8px',
          color: getCameraColor(),
          fontSize: '13px',
          fontWeight: 'bold',
          zIndex: 3
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: getCameraColor(),
              animation: 'pulse 2s infinite'
            }}></div>
            <span>{getCameraLabel()}</span>
          </div>
          <style>{`
            @keyframes pulse {
              0%, 100% { opacity: 1; transform: scale(1); }
              50% { opacity: 0.6; transform: scale(1.2); }
            }
          `}</style>
        </div>
      )}
    </div>
  );
};

export default CameraStream;