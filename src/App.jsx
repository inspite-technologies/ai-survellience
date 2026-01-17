import { useState } from 'react';
import CameraStream from './components/CameraStream';
import FaceRecognition from './components/FaceRecognition';
import RegisteredFaces from './components/RegisteredFaces';
import HRDashboard from './components/hr-dashboard/HRDashboard';
import AdminDashboard from './components/admin-dashboard/adminDashboard';
import LoginPage from './components/login';
import SignupPage from './components/signup';

import './App.css';

function App() {
  const [view, setView] = useState('login');
  const [role, setRole] = useState(null); // Track user role
  const [activeCamera, setActiveCamera] = useState('in'); // 'in' or 'out'

  // Camera 1 (IN) states
  const [videoCanvasIn, setVideoCanvasIn] = useState(null);
  const [overlayCanvasIn, setOverlayCanvasIn] = useState(null);

  // Camera 2 (OUT) states
  const [videoCanvasOut, setVideoCanvasOut] = useState(null);
  const [overlayCanvasOut, setOverlayCanvasOut] = useState(null);

  const [controlsOpen, setControlsOpen] = useState(false);

  const handleStreamReadyIn = (video, overlay) => {
    setVideoCanvasIn(video);
    setOverlayCanvasIn(overlay);
  };

  const handleStreamReadyOut = (video, overlay) => {
    setVideoCanvasOut(video);
    setOverlayCanvasOut(overlay);
  };

  return (
    <div className="App">

      {/* ================= AUTHENTICATION VIEWS ================= */}

      {view === 'login' && (
        <LoginPage setView={setView} setRole={setRole} />
      )}

      {view === 'register' && (
        <SignupPage setView={setView} />
      )}

      {/* ================= MAIN APP NAVIGATION ================= */}

      {view !== 'login' && view !== 'register' && (
        <div className="view-toggle-btn">
          <button
            className={view === 'face' ? 'active' : ''}
            onClick={() => setView('face')}
          >
            <i className="fas fa-camera"></i> Face Recognition
          </button>

          <button
            className={view === 'hr' ? 'active' : ''}
            onClick={() => setView('hr')}
          >
            <i className="fas fa-chart-line"></i> HR Dashboard
          </button>

          <button
            className={view === 'admin' ? 'active' : ''}
            onClick={() => setView('admin')}
          >
            <i className="fas fa-cog"></i> Admin Dashboard
          </button>
        </div>
      )}

      {/* ================= APPLICATION VIEWS ================= */}

      {/* 🎥 FACE RECOGNITION VIEW */}
      {view === 'face' && (
        <div className="face-recognition-view">

          {/* ✅ CAMERA SELECTOR (Top-Left) */}
          <div className="camera-selector">
            <button
              className={activeCamera === 'in' ? 'active' : ''}
              onClick={() => setActiveCamera('in')}
            >
              <i className="fas fa-door-open"></i> IN Camera
            </button>
            <button
              className={activeCamera === 'out' ? 'active' : ''}
              onClick={() => setActiveCamera('out')}
            >
              <i className="fas fa-door-closed"></i> OUT Camera
            </button>
          </div>

          {/* ✅ SETTINGS BUTTON (Top-Right) */}
          <button
            className="settings-btn"
            onClick={() => setControlsOpen(!controlsOpen)}
          >
            <i className="fas fa-cog"></i>
          </button>

          {/* ✅ BACKDROP */}
          {controlsOpen && (
            <div
              className="backdrop"
              onClick={() => setControlsOpen(false)}
            ></div>
          )}

          {/* ✅ CONTROLS PANEL */}
          <div className={`controls-panel ${controlsOpen ? 'open' : ''}`}>
            <div className="controls-header">
              <h3>
                <i className="fas fa-sliders-h"></i> Control Panel - {activeCamera === 'in' ? 'IN' : 'OUT'} Camera
              </h3>
              <button
                className="close-btn"
                onClick={() => setControlsOpen(false)}
              >
                ×
              </button>
            </div>

            {/* Face Recognition Controls */}
            <FaceRecognition
              videoCanvas={activeCamera === 'in' ? videoCanvasIn : videoCanvasOut}
              overlayCanvas={activeCamera === 'in' ? overlayCanvasIn : overlayCanvasOut}
              cameraType={activeCamera}
            />

            {/* Registered Faces List */}
            <RegisteredFaces />
          </div>

          {/* ✅ CAMERA STREAMS */}
          <div style={{ display: activeCamera === 'in' ? 'block' : 'none' }}>
            <CameraStream
              onStreamReady={handleStreamReadyIn}
              cameraType="in"
              wsPort={5001}
            />
          </div>

          <div style={{ display: activeCamera === 'out' ? 'block' : 'none' }}>
            <CameraStream
              onStreamReady={handleStreamReadyOut}
              cameraType="out"
              wsPort={5002}
            />
          </div>
        </div>
      )}

      {/* 🧑‍💼 HR DASHBOARD */}
      {view === 'hr' && <HRDashboard />}

      {/* 🛠 ADMIN DASHBOARD */}
      {view === 'admin' && <AdminDashboard />}

    </div>
  );
}

export default App;