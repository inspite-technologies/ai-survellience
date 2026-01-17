import { useState, useEffect, useRef } from 'react';
import * as faceapi from 'face-api.js';
import axios from 'axios';

const FaceRecognition = ({ videoCanvas, overlayCanvas, cameraType = 'in' }) => {
  const [isReady, setIsReady] = useState(false);
  const [name, setName] = useState('');
  const [status, setStatus] = useState('⏳ Loading face detection models...');
  const [knownFaces, setKnownFaces] = useState([]);
  const [detectionActive, setDetectionActive] = useState(false);
  const [currentDetections, setCurrentDetections] = useState([]); // ✅ NEW: Live detections
  const [employeeStatus, setEmployeeStatus] = useState({}); // ✅ NEW: Track employee IN/OUT status

  const detectionIntervalRef = useRef(null);
  const lastDetectionRef = useRef({});
  const lastLoggedRef = useRef({});

  const API_URL = 'http://localhost:5001/api';
  const DETECTION_COOLDOWN = 3000; // 3 seconds between detections
  const LOG_COOLDOWN = 10000; // 10 seconds between logging same person
  const FIFTEEN_MINUTES = 15 * 60 * 1000; // 15 minutes in milliseconds

  useEffect(() => {
    loadModels();
    loadKnownFaces();

    // Check for employees who haven't returned after 15 minutes
    const statusCheckInterval = setInterval(checkEmployeeStatus, 30000); // Check every 30 seconds

    return () => {
      clearInterval(statusCheckInterval);
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isReady && videoCanvas && overlayCanvas) {
      startDetection();
    }
    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
    };
  }, [isReady, videoCanvas, overlayCanvas, knownFaces, cameraType]);

  const loadModels = async () => {
    try {
      setStatus('⏳ Loading AI models from CDN...');

      // ✅ Use CDN instead of local files
      const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model';

      await Promise.all([
        faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      ]);

      setIsReady(true);
      setStatus('✅ Models loaded! Ready to detect faces.');
      console.log('✅ All face-api models loaded successfully from CDN');
    } catch (err) {
      console.error('❌ Model loading error:', err);
      setStatus('❌ Failed to load models: ' + err.message);
    }
  };

  const loadKnownFaces = async () => {
    try {
      const response = await axios.get(`${API_URL}/faces`);
      const faces = response.data
        .map(face => ({
          _id: face._id,
          name: face.name,
          descriptor: new Float32Array(face.descriptor),
        }))
        .filter(face => face.descriptor.length === 128); // ✅ Safety Check: Ensure valid descriptor length

      setKnownFaces(faces);
      console.log(`✅ Loaded ${faces.length} valid known faces`);
    } catch (err) {
      console.error('❌ Error loading faces:', err);
    }
  };

  // ✅ NEW: Check employee status (15-minute rule)
  const checkEmployeeStatus = () => {
    const now = Date.now();
    const updated = { ...employeeStatus };
    let changed = false;

    Object.keys(updated).forEach(employeeId => {
      const status = updated[employeeId];

      // If employee went OUT and hasn't returned in 15 minutes, mark as officially OUT
      if (status.currentStatus === 'in' && status.lastOutTime) {
        const timeSinceOut = now - status.lastOutTime;
        if (timeSinceOut > FIFTEEN_MINUTES && !status.markedOut) {
          console.log(`⏰ ${status.name} marked OUT (15 min passed)`);
          status.currentStatus = 'out';
          status.markedOut = true;
          changed = true;
        }
      }
    });

    if (changed) {
      setEmployeeStatus(updated);
    }
  };

  const startDetection = () => {
    if (!videoCanvas || !overlayCanvas || detectionIntervalRef.current) return;

    setDetectionActive(true);
    setStatus(`🎥 Detecting faces via ${cameraType.toUpperCase()} camera...`);

    detectionIntervalRef.current = setInterval(async () => {
      try {
        const detections = await faceapi
          .detectAllFaces(videoCanvas, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.5 }))
          .withFaceLandmarks()
          .withFaceDescriptors();


        const ctx = overlayCanvas.getContext('2d', { willReadFrequently: true });
        ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

        if (detections.length === 0) {
          setCurrentDetections([]);
          return;
        }

        const now = Date.now();
        const detectedPeople = [];

        for (const detection of detections) {
          let bestMatch = { name: 'Unknown', distance: 999, employeeId: null };

          for (const known of knownFaces) {
            const distance = faceapi.euclideanDistance(detection.descriptor, known.descriptor);
            // console.log(`Comparing with ${known.name}: ${distance}`); // Debug log
            if (distance < 0.65 && distance < bestMatch.distance) { // Relaxed to 0.65
              bestMatch = { name: known.name, distance, employeeId: known._id };
            }
          }

          const isKnown = bestMatch.name !== 'Unknown';
          const personKey = isKnown ? bestMatch.employeeId : 'unknown';

          // ✅ Amazing UI: Futuristic Bounding Box
          const box = detection.detection.box;
          const ctx = overlayCanvas.getContext('2d', { willReadFrequently: true });
          const color = isKnown ? '#00eeff' : '#ff0055'; // Cyan for known, Neon Red for unknown

          // Glow effect
          ctx.shadowBlur = 15;
          ctx.shadowColor = color;
          ctx.strokeStyle = color;
          ctx.lineWidth = 4;

          // Draw corners only (Futuristic bracket style)
          const cornerLength = 20;

          // Top-Left
          ctx.beginPath();
          ctx.moveTo(box.x, box.y + cornerLength);
          ctx.lineTo(box.x, box.y);
          ctx.lineTo(box.x + cornerLength, box.y);
          ctx.stroke();

          // Top-Right
          ctx.beginPath();
          ctx.moveTo(box.x + box.width - cornerLength, box.y);
          ctx.lineTo(box.x + box.width, box.y);
          ctx.lineTo(box.x + box.width, box.y + cornerLength);
          ctx.stroke();

          // Bottom-Left
          ctx.beginPath();
          ctx.moveTo(box.x, box.y + box.height - cornerLength);
          ctx.lineTo(box.x, box.y + box.height);
          ctx.lineTo(box.x + cornerLength, box.y + box.height);
          ctx.stroke();

          // Bottom-Right
          ctx.beginPath();
          ctx.moveTo(box.x + box.width - cornerLength, box.y + box.height);
          ctx.lineTo(box.x + box.width, box.y + box.height);
          ctx.lineTo(box.x + box.width, box.y + box.height - cornerLength);
          ctx.stroke();

          // Name Label with Glassmorphism
          ctx.shadowBlur = 0; // Reset shadow for text
          ctx.fillStyle = isKnown ? 'rgba(0, 238, 255, 0.2)' : 'rgba(255, 0, 85, 0.2)';
          ctx.fillRect(box.x, box.y - 35, box.width, 30);

          ctx.fillStyle = color;
          ctx.font = 'bold 16px Courier New';
          ctx.fillText(bestMatch.name.toUpperCase(), box.x + 10, box.y - 12);

          // Prevent detection spam for logging
          if (lastDetectionRef.current[personKey] && (now - lastDetectionRef.current[personKey]) < DETECTION_COOLDOWN) {
            continue;
          }
          lastDetectionRef.current[personKey] = now;

          // ✅ Log attendance with camera type
          if (isKnown) {
            if (!lastLoggedRef.current[personKey] || (now - lastLoggedRef.current[personKey]) > LOG_COOLDOWN) {
              await logAttendance(bestMatch.employeeId, bestMatch.name);
              lastLoggedRef.current[personKey] = now;
            }

            detectedPeople.push({
              employeeId: bestMatch.employeeId,
              name: bestMatch.name,
              camera: cameraType,
              time: new Date().toLocaleTimeString()
            });
          } else {
            // Log unknown person with camera type
            if (!lastLoggedRef.current[personKey] || (now - lastLoggedRef.current[personKey]) > LOG_COOLDOWN) {
              await logUnknownPerson(detection.descriptor, box);
              lastLoggedRef.current[personKey] = now;
            }
          }
        }

        setCurrentDetections(detectedPeople);

      } catch (err) {
        console.error('Detection error:', err);
      }
    }, 1000);
  };

  const stopDetection = () => {
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }
    setDetectionActive(false);
    setCurrentDetections([]);
    setStatus('⏸️ Detection stopped');
  };

  // ✅ UPDATED: Log attendance with camera validation
  const logAttendance = async (employeeId, employeeName) => {
    try {
      const now = new Date();

      // Determine event type based on camera
      // IN camera = entry event, OUT camera = exit event
      const eventType = cameraType; // 'in' or 'out'

      console.log(`📝 Logging: ${employeeName} ${eventType.toUpperCase()} via ${cameraType.toUpperCase()} camera`);

      const response = await axios.post(`${API_URL}/attendance/log`, {
        employeeId,
        eventType,
        cameraType
      });

      if (response.data.success) {
        const timeStr = now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });

        // ✅ Update employee status
        setEmployeeStatus(prev => ({
          ...prev,
          [employeeId]: {
            name: employeeName,
            currentStatus: eventType,
            lastInTime: eventType === 'in' ? now.getTime() : prev[employeeId]?.lastInTime,
            lastOutTime: eventType === 'out' ? now.getTime() : null,
            lastInTimeStr: eventType === 'in' ? timeStr : prev[employeeId]?.lastInTimeStr,
            lastOutTimeStr: eventType === 'out' ? timeStr : prev[employeeId]?.lastOutTimeStr,
            camera: cameraType,
            markedOut: false
          }
        }));

        console.log(`✅ ${employeeName} marked ${eventType.toUpperCase()} at ${timeStr}`);
      }
    } catch (err) {
      console.error('❌ Error logging attendance:', err);
    }
  };

  const logUnknownPerson = async (descriptor, box) => {
    try {
      // Capture face image
      const faceCanvas = document.createElement('canvas');
      faceCanvas.width = box.width;
      faceCanvas.height = box.height;
      const faceCtx = faceCanvas.getContext('2d', { willReadFrequently: true });
      faceCtx.drawImage(videoCanvas, box.x, box.y, box.width, box.height, 0, 0, box.width, box.height);
      const faceImage = faceCanvas.toDataURL('image/jpeg', 0.8);

      await axios.post(`${API_URL}/unknown/log`, {
        descriptor: Array.from(descriptor),
        confidence: 0.5,
        faceImage,
        cameraType // ✅ Include camera type
      });

      console.log('✅ Unknown person logged');
    } catch (err) {
      console.error('❌ Error logging unknown:', err);
    }
  };

  const handleSaveFace = async () => {
    if (!name.trim()) {
      alert('Please enter a name!');
      return;
    }

    if (!isReady) {
      alert('Please wait for models to load!');
      return;
    }

    setStatus('⏳ Detecting face...');

    try {
      const detection = await faceapi
        .detectSingleFace(videoCanvas, new faceapi.SsdMobilenetv1Options())
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detection) {
        setStatus('❌ No face detected. Please face the camera.');
        return;
      }

      const faceData = {
        name: name.trim(),
        descriptor: Array.from(detection.descriptor)
      };

      setStatus('⏳ Saving to database...');

      const response = await axios.post(`${API_URL}/faces/save`, faceData);

      if (response.data.success) {
        setStatus(`✅ ${response.data.message}`);
        setName('');
        await loadKnownFaces();
        setTimeout(() => setStatus(`🎥 Detecting faces via ${cameraType.toUpperCase()} camera...`), 2000);
      } else {
        setStatus(`❌ ${response.data.message}`);
        alert(response.data.message);
      }
    } catch (err) {
      console.error('Save error:', err);
      const errorMsg = err.response?.data?.message || 'Failed to save face';
      setStatus(`❌ ${errorMsg}`);
      alert(errorMsg);
    }
  };

  return (
    <div style={{
      padding: '20px',
      background: '#0a0a0a',
      borderRadius: '12px',
      marginBottom: '20px'
    }}>
      {/* ✅ Camera Type Indicator */}
      <div style={{
        padding: '12px',
        background: cameraType === 'in'
          ? 'linear-gradient(135deg, #32a629, #2d9524)'
          : 'linear-gradient(135deg, #ff9900, #e68a00)',
        borderRadius: '8px',
        marginBottom: '20px',
        textAlign: 'center',
        color: '#fff',
        fontWeight: 'bold',
        fontSize: '16px',
        boxShadow: '0 4px 15px rgba(0,0,0,0.3)'
      }}>
        <i className={`fas fa-${cameraType === 'in' ? 'door-open' : 'door-closed'}`}></i>
        {' '}{cameraType === 'in' ? 'IN' : 'OUT'} Camera Active
      </div>

      {/* Status Display */}
      <div style={{
        padding: '15px',
        background: '#1a1a1a',
        borderRadius: '8px',
        marginBottom: '20px',
        borderLeft: '4px solid #32a629'
      }}>
        <div style={{ color: '#f1fff0', fontSize: '12px', fontFamily: 'monospace' }}>
          <div><i className="fas fa-info-circle"></i> {status}</div>
          <div style={{ marginTop: '5px', color: currentDetections.length > 0 ? '#00eeff' : '#666' }}>
            ☢ FACES DETECTED: {currentDetections.length}
          </div>
          <div style={{ color: '#888' }}>
            ⏱ LAST SCAN: {new Date().toLocaleTimeString()}
          </div>
        </div>
      </div>

      {/* ✅ Currently Detected People */}
      {currentDetections.length > 0 && (
        <div style={{
          padding: '15px',
          background: '#1a1a1a',
          borderRadius: '8px',
          marginBottom: '20px',
          border: '2px solid #32a629'
        }}>
          <h4 style={{ color: '#32a629', margin: '0 0 10px 0', fontSize: '14px' }}>
            <i className="fas fa-users"></i> Currently Detected ({currentDetections.length})
          </h4>
          {currentDetections.map((person, idx) => (
            <div key={idx} style={{
              padding: '8px',
              background: '#0a0a0a',
              borderRadius: '6px',
              marginBottom: '8px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span style={{ color: '#f1fff0', fontSize: '13px' }}>
                <i className="fas fa-user"></i> {person.name}
              </span>
              <span style={{
                color: person.camera === 'in' ? '#32a629' : '#ff9900',
                fontSize: '12px',
                fontWeight: 'bold'
              }}>
                {person.camera.toUpperCase()} @ {person.time}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* ✅ Employee Status Board */}
      {Object.keys(employeeStatus).length > 0 && (
        <div style={{
          padding: '15px',
          background: '#1a1a1a',
          borderRadius: '8px',
          marginBottom: '20px',
          border: '2px solid #32a629'
        }}>
          <h4 style={{ color: '#32a629', margin: '0 0 10px 0', fontSize: '14px' }}>
            <i className="fas fa-clipboard-list"></i> Today's Attendance Status
          </h4>
          {Object.values(employeeStatus).map((emp, idx) => (
            <div key={idx} style={{
              padding: '10px',
              background: '#0a0a0a',
              borderRadius: '6px',
              marginBottom: '8px',
              borderLeft: `4px solid ${emp.currentStatus === 'in' ? '#32a629' : '#ff4444'}`
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '5px'
              }}>
                <span style={{ color: '#f1fff0', fontWeight: 'bold', fontSize: '14px' }}>
                  {emp.name}
                </span>
                <span style={{
                  padding: '4px 12px',
                  borderRadius: '12px',
                  background: emp.currentStatus === 'in' ? '#32a629' : '#ff4444',
                  color: '#fff',
                  fontSize: '11px',
                  fontWeight: 'bold'
                }}>
                  {emp.currentStatus.toUpperCase()}
                </span>
              </div>

              {emp.lastInTimeStr && (
                <div style={{ color: '#888', fontSize: '12px', marginTop: '5px' }}>
                  <i className="fas fa-sign-in-alt" style={{ color: '#32a629' }}></i> IN: {emp.lastInTimeStr}
                  {emp.markedOut && ' (Auto marked OUT after 15 min)'}
                </div>
              )}

              {emp.lastOutTimeStr && (
                <div style={{ color: '#888', fontSize: '12px', marginTop: '3px' }}>
                  <i className="fas fa-sign-out-alt" style={{ color: '#ff4444' }}></i> OUT: {emp.lastOutTimeStr}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Register New Employee */}
      <div style={{
        padding: '15px',
        background: '#1a1a1a',
        borderRadius: '8px',
        marginBottom: '20px'
      }}>
        <h4 style={{ color: '#32a629', margin: '0 0 15px 0', fontSize: '14px' }}>
          <i className="fas fa-user-plus"></i> Register New Employee
        </h4>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter employee name..."
          style={{
            width: '100%',
            padding: '10px',
            marginBottom: '10px',
            border: '2px solid #333',
            borderRadius: '6px',
            background: '#0a0a0a',
            color: '#f1fff0',
            fontSize: '14px'
          }}
        />
        <button
          onClick={handleSaveFace}
          disabled={!isReady || !name.trim()}
          style={{
            width: '100%',
            padding: '12px',
            border: 'none',
            borderRadius: '8px',
            background: isReady && name.trim()
              ? 'linear-gradient(135deg, #32a629, #2d9524)'
              : '#666',
            color: '#fff',
            fontWeight: 'bold',
            cursor: isReady && name.trim() ? 'pointer' : 'not-allowed',
            fontSize: '14px'
          }}
        >
          <i className="fas fa-save"></i> Save Face
        </button>
      </div>

      {/* Door Monitoring Controls */}
      <div style={{
        padding: '15px',
        background: '#1a1a1a',
        borderRadius: '8px'
      }}>
        <h4 style={{ color: '#32a629', margin: '0 0 15px 0', fontSize: '14px' }}>
          <i className="fas fa-door-open"></i> Door Monitoring
        </h4>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={startDetection}
            disabled={!isReady || detectionActive}
            style={{
              flex: 1,
              padding: '12px',
              border: 'none',
              borderRadius: '8px',
              background: detectionActive
                ? '#666'
                : 'linear-gradient(135deg, #32a629, #2d9524)',
              color: '#fff',
              fontWeight: 'bold',
              cursor: detectionActive ? 'not-allowed' : 'pointer',
              fontSize: '14px'
            }}
          >
            <i className="fas fa-play"></i> Start
          </button>
          <button
            onClick={stopDetection}
            disabled={!detectionActive}
            style={{
              flex: 1,
              padding: '12px',
              border: 'none',
              borderRadius: '8px',
              background: !detectionActive
                ? '#666'
                : 'linear-gradient(135deg, #ff4444, #cc0000)',
              color: '#fff',
              fontWeight: 'bold',
              cursor: !detectionActive ? 'not-allowed' : 'pointer',
              fontSize: '14px'
            }}
          >
            <i className="fas fa-stop"></i> Stop
          </button>
        </div>
      </div>

      {/* Break Schedule */}
      <div style={{
        marginTop: '20px',
        padding: '15px',
        background: '#1a1a1a',
        borderRadius: '8px',
        border: '2px solid #333'
      }}>
        <h4 style={{ color: '#32a629', margin: '0 0 10px 0', fontSize: '14px' }}>
          <i className="fas fa-clock"></i> Break Schedule
        </h4>
        <div style={{ color: '#888', fontSize: '12px', lineHeight: '1.8' }}>
          <div><i className="fas fa-coffee" style={{ color: '#8B4513' }}></i> ☕ Tea: 10:00 AM - 11:00 AM</div>
          <div><i className="fas fa-utensils" style={{ color: '#FFD700' }}></i> 🍽️ Lunch: 12:00 PM - 2:00 PM</div>
          <div><i className="fas fa-cookie" style={{ color: '#D2691E' }}></i> 🍪 Snacks: 4:00 PM - 5:00 PM</div>
          <div style={{ marginTop: '10px', color: '#ff9900' }}>
            <i className="fas fa-exclamation-circle"></i> If employee doesn't return within 15 minutes, automatically marked OUT
          </div>
        </div>
      </div>
    </div>
  );
};

export default FaceRecognition;