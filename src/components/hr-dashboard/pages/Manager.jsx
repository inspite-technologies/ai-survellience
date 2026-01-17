import React, { useState, useEffect } from 'react';
// Import manager API service for backend communication
import { getAllManagers, createManager, updateManager, deleteManager } from '../../services/managerAPI';
import {
  FaSearch, FaPlus, FaUserTie, FaClock, FaEdit, FaTrash, FaEye,
  FaList, FaTh, FaSpinner, FaTimes,
  FaExclamationCircle, FaMapMarkerAlt, FaEnvelope, FaPhone,
  FaMoneyBillWave, FaBuilding, FaChartLine, FaStar, FaSlidersH
} from 'react-icons/fa';

const ManagerManagement = () => {
  // --- STATE ---
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterBranch, setFilterBranch] = useState('');
  const [filterJoinDate, setFilterJoinDate] = useState('');
  const [viewMode, setViewMode] = useState('grid');

  const [modalType, setModalType] = useState(null);
  const [formMode, setFormMode] = useState('add');
  const [selectedManager, setSelectedManager] = useState(null);

  const initialForm = {
    fullName: '',
    branch: '',
    email: '',
    phoneNumber: '',
    annualSalary: '',
    joinDate: new Date().toISOString().split('T')[0]
  };
  const [formData, setFormData] = useState(initialForm);

  // Default scores set to 3 (Average) for new adds
  const defaultScores = {
    teamPerformance: 3, attendanceRate: 3, punctuality: 3, taskCompletion: 3,
    teamSatisfaction: 3, leadership: 3, communication: 3, problemSolving: 3, notes: ''
  };
  const [scoreForm, setScoreForm] = useState(defaultScores);

  const branches = ['Downtown HQ', 'North Station', 'Westside Mall', 'Eastside Plaza', 'Airport Branch', 'Headquarters'];

  const scoreCategories = [
    { key: 'teamPerformance', label: 'Team Perf.', icon: 'fa-users' },
    { key: 'attendanceRate', label: 'Attendance', icon: 'fa-calendar-check' },
    { key: 'punctuality', label: 'Punctuality', icon: 'fa-clock' },
    { key: 'taskCompletion', label: 'Task Compl.', icon: 'fa-tasks' },
    { key: 'teamSatisfaction', label: 'Team Sat.', icon: 'fa-smile' },
    { key: 'leadership', label: 'Leadership', icon: 'fa-award' },
    { key: 'communication', label: 'Comm.', icon: 'fa-comments' },
    { key: 'problemSolving', label: 'Problem Solv.', icon: 'fa-lightbulb' }
  ];

  useEffect(() => {
    fetchManagers();
  }, []);

  /**
   * Fetches managers from backend and maps to frontend structure
   */
  const fetchManagers = async () => {
    setLoading(true);
    try {
      const data = await getAllManagers();

      // Map backend fields to frontend structure
      const mappedManagers = data.map(mgr => ({
        _id: mgr._id,
        name: mgr.fullName,  // Backend: fullName → Frontend: name
        branch: mgr.branch || 'Headquarters',
        email: mgr.email,
        phone: mgr.phoneNumber,  // Backend: phoneNumber → Frontend: phone
        salary: mgr.annualSalary,  // Backend: annualSalary → Frontend: salary
        experience: calculateExperience(mgr.joinDate),
        joinDate: new Date(mgr.joinDate).toISOString().split('T')[0],
        // Performance scores (stored in backend or default to 3.0)
        overallScore: mgr.overallScore || 3.0,
        scores: mgr.scores || defaultScores,
        notes: mgr.notes || ''
      }));

      setManagers(mappedManagers);
    } catch (err) {
      console.error('Error fetching managers:', err);
      alert('❌ Failed to load managers. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Calculate years of experience from join date
   */
  const calculateExperience = (joinDate) => {
    if (!joinDate) return '0 Years';
    const years = Math.floor((new Date() - new Date(joinDate)) / (1000 * 60 * 60 * 24 * 365));
    return years === 1 ? '1 Year' : `${years} Years`;
  };

  // --- SCORING HELPERS (1-5 Scale) ---
  const getScoreColor = (score) => {
    if (score >= 4.5) return '#15803d'; // 5 - Dark Green
    if (score >= 3.5) return '#22c55e'; // 4 - Green
    if (score >= 2.5) return '#eab308'; // 3 - Yellow/Orange
    if (score >= 1.5) return '#f97316'; // 2 - Orange
    return '#ef4444'; // 1 - Red
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);
  };

  const filteredManagers = managers.filter(mgr => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      mgr.name.toLowerCase().includes(query) ||
      mgr.branch.toLowerCase().includes(query) ||
      mgr.email.toLowerCase().includes(query);
    const matchesBranch = filterBranch ? mgr.branch === filterBranch : true;
    const matchesDate = filterJoinDate ? mgr.joinDate === filterJoinDate : true;
    return matchesSearch && matchesBranch && matchesDate;
  });

  const clearFilters = () => {
    setSearchQuery('');
    setFilterBranch('');
    setFilterJoinDate('');
  };

  // --- HANDLERS ---
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const openAddModal = () => {
    setFormMode('add');
    setFormData(initialForm);
    setModalType('form');
  };

  const openEditModal = (mgr) => {
    setFormMode('edit');
    setSelectedManager(mgr);
    // Map frontend to backend fields for editing
    setFormData({
      fullName: mgr.name,
      branch: mgr.branch,
      email: mgr.email,
      phoneNumber: mgr.phone,
      annualSalary: mgr.salary,
      joinDate: mgr.joinDate
    });
    setModalType('form');
  };

  const openViewModal = (mgr) => {
    setSelectedManager(mgr);
    setModalType('view');
  };

  const openDeleteModal = (mgr) => {
    setSelectedManager(mgr);
    setModalType('delete');
  };

  const openScoreModal = (mgr) => {
    setSelectedManager(mgr);
    // Load existing scores or use defaults
    setScoreForm({ ...(mgr.scores || defaultScores), notes: mgr.notes || '' });
    setModalType('score');
  };

  const closeModal = () => {
    setModalType(null);
    setSelectedManager(null);
  };

  // --- ACTIONS ---
  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Prepare data for backend
      const apiData = {
        fullName: formData.fullName,
        email: formData.email,
        phoneNumber: formData.phoneNumber,
        branch: formData.branch,
        joinDate: formData.joinDate,
        annualSalary: formData.annualSalary
      };

      if (formMode === 'add') {
        // Create new manager with default scores
        const response = await createManager({ ...apiData, scores: defaultScores, overallScore: 3.0 });
        if (response.msg || response.data) {
          alert('✅ Manager added successfully!');
          fetchManagers();
        }
      } else {
        // Update existing manager
        const response = await updateManager(selectedManager._id, apiData);
        if (response.msg || response.data) {
          alert('✅ Manager updated successfully!');
          fetchManagers();
        }
      }

      closeModal();
    } catch (err) {
      console.error('Error saving manager:', err);
      if (err.response?.data?.msg?.includes('already exist')) {
        alert('❌ This phone number is already registered to another manager.');
      } else {
        alert('❌ Failed to save manager: ' + (err.response?.data?.msg || err.message || 'Server error'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      const response = await deleteManager(selectedManager._id);
      if (response.msg) {
        alert(`✅ ${selectedManager.name} has been removed successfully.`);
        fetchManagers();
        closeModal();
      }
    } catch (err) {
      console.error('Error deleting manager:', err);
      alert('❌ Failed to delete manager: ' + (err.response?.data?.msg || 'Server error'));
    }
  };

  const handleScoreChange = (key, value) => {
    // Strictly ensure integer 1-5
    let val = parseInt(value);
    if (val > 5) val = 5;
    if (val < 1) val = 1;
    setScoreForm(prev => ({ ...prev, [key]: val }));
  };

  const saveScore = async (e) => {
    e.preventDefault();
    const { notes, ...scoresOnly } = scoreForm;
    const values = Object.values(scoresOnly);
    // Simple Average Calculation
    const newOverall = values.reduce((a, b) => a + b, 0) / values.length;

    try {
      // Update manager with new scores
      const response = await updateManager(selectedManager._id, {
        scores: scoresOnly,
        overallScore: newOverall,
        notes: notes
      });

      if (response.msg || response.data) {
        alert('✅ Performance scores updated successfully!');
        fetchManagers();
        closeModal();
      }
    } catch (err) {
      console.error('Error updating scores:', err);
      alert('❌ Failed to update scores: ' + (err.response?.data?.msg || 'Server error'));
    }
  };

  // --- STATS ---
  const stats = {
    total: managers.length,
    totalSalary: managers.reduce((acc, curr) => acc + Number(curr.salary), 0),
    avgSalary: managers.length > 0 ? Math.round(managers.reduce((acc, curr) => acc + Number(curr.salary), 0) / managers.length) : 0,
    branches: new Set(managers.map(m => m.branch)).size
  };

  return (
    <div className="mgr-wrapper">
      <style>{`
        .mgr-wrapper {
          --primary: #165d3c;
          --primary-hover: #145335;
          --bg-light: #f8fafc;
          --text-dark: #1e293b;
          --text-muted: #64748b;
          --border: #e2e8f0;
          --radius: 12px;
          font-family: 'Inter', system-ui, sans-serif;
          padding: 24px;
          background: transparent;
          min-height: 100vh;
        }

        .mgr-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        .mgr-title { font-size: 20px; font-weight: 700; color: var(--text-dark); display: flex; align-items: center; gap: 10px; }
        
        .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 24px; }
        .stat-card { background: white; padding: 12px 16px; border-radius: 8px; border: 1px solid var(--border); display: flex; align-items: center; gap: 12px; box-shadow: 0 1px 2px rgba(0,0,0,0.03); }
        .stat-icon { width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 16px; }
        .stat-info h4 { margin: 0; font-size: 18px; font-weight: 700; color: var(--text-dark); line-height: 1.2; }
        .stat-info p { margin: 0; font-size: 11px; color: var(--text-muted); font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px; }

        .toolbar { background: white; padding: 12px; border-radius: 8px; border: 1px solid var(--border); display: flex; gap: 12px; align-items: center; margin-bottom: 20px; flex-wrap: wrap; }
        .search-wrap { position: relative; flex: 1; min-width: 200px; }
        .search-input { width: 100%; padding: 8px 8px 8px 32px; border: 1px solid var(--border); border-radius: 6px; outline: none; font-size: 13px; }
        .search-input:focus { border-color: var(--primary); box-shadow: 0 0 0 2px rgba(22, 93, 60, 0.1); }
        .filter-select, .filter-date { padding: 8px; border: 1px solid var(--border); border-radius: 6px; outline: none; background: white; font-size: 13px; }
        
        .view-btn { padding: 6px 10px; border: 1px solid var(--border); background: white; cursor: pointer; border-radius: 6px; color: var(--text-muted); display: flex; align-items: center; gap: 6px; font-size: 13px; }
        .view-btn.active { background: #dcfce7; color: var(--primary); border-color: var(--primary); }

        .grid-view { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
        .mgr-card { background: white; border-radius: 12px; border: 1px solid var(--border); padding: 16px; transition: 0.2s; display: flex; flex-direction: column; animation: fadeIn 0.3s ease; }
        .mgr-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
        .card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
        .avatar { width: 36px; height: 36px; background: #f1f5f9; border-radius: 50%; display:flex; align-items:center; justifyContent:center; color: var(--text-muted); font-weight: 700; font-size: 14px; }
        .salary-badge { display: inline-flex; align-items: center; gap: 4px; background: #dcfce7; color: #165d3c; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; width: fit-content; }
        
        .card-footer { margin-top: auto; padding-top: 16px; border-top: 1px solid var(--border); display: flex; justify-content: flex-end; gap: 6px; }
        
        .icon-btn { width: 28px; height: 28px; border-radius: 6px; border: 1px solid transparent; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; background: transparent; color: var(--text-muted); font-size: 12px; }
        .icon-btn:hover { background: #f1f5f9; color: var(--text-dark); }
        .icon-btn.view:hover { color: #2563eb; background: #dbeafe; }
        .icon-btn.edit:hover { color: var(--primary); background: #dcfce7; }
        .icon-btn.delete:hover { color: #dc2626; background: #fee2e2; }
        .icon-btn.score:hover { color: #4f46e5; background: #e0e7ff; }

        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); backdrop-filter: blur(2px); z-index: 100; display: flex; align-items: center; justify-content: center; }
        .modal-content { background: white; width: 420px; max-width: 90%; border-radius: 12px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); overflow: hidden; animation: zoomIn 0.2s; border: 1px solid var(--border); }
        .modal-header { padding: 12px 16px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; background: #f8fafc; }
        .modal-body { padding: 16px; max-height: 70vh; overflow-y: auto; }
        .modal-footer { padding: 12px 16px; border-top: 1px solid var(--border); display: flex; justify-content: flex-end; gap: 8px; background: #f8fafc; }

        .form-group { margin-bottom: 12px; }
        .form-label { display: block; font-size: 11px; font-weight: 700; margin-bottom: 4px; color: var(--text-muted); text-transform: uppercase; }
        .form-control { width: 100%; padding: 8px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; outline: none; transition: 0.2s; }
        .form-control:focus { border-color: var(--primary); box-shadow: 0 0 0 2px rgba(22, 93, 60, 0.1); }
        
        .btn { padding: 8px 16px; border-radius: 6px; font-weight: 600; cursor: pointer; border: none; font-size: 13px; display: flex; align-items: center; gap: 6px; }
        .btn-primary { background: var(--primary); color: white; }
        .btn-secondary { background: white; border: 1px solid var(--border); color: var(--text-dark); }
        .btn-danger { background: #dc2626; color: white; }

        .score-row { display: flex; align-items: center; padding: 8px 0; border-bottom: 1px solid #f1f5f9; }
        .score-row:last-child { border-bottom: none; }
        .score-label { width: 130px; font-size: 12px; color: var(--text-dark); display: flex; align-items: center; gap: 6px; }
        .score-input-wrap { flex: 1; padding: 0 10px; }
        .score-slider { width: 100%; height: 6px; border-radius: 3px; -webkit-appearance: none; background: #e2e8f0; cursor: pointer; }
        .score-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; border-radius: 50%; background: white; cursor: pointer; border: 2px solid var(--border); box-shadow: 0 1px 2px rgba(0,0,0,0.1); }
        .score-val { width: 24px; text-align: right; font-size: 13px; font-weight: 700; }

        .view-grid { display: grid; grid-template-columns: 1fr; gap: 12px; margin-bottom: 16px; }
        .view-row { display: flex; justify-content: space-between; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; }
        .view-label { font-size: 12px; color: var(--text-muted); font-weight: 500; display: flex; align-items: center; gap: 6px; }
        .view-val { font-size: 13px; color: var(--text-dark); font-weight: 600; }

        @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes zoomIn { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }
      `}</style>

      {/* HEADER */}
      <div className="mgr-header">
        <div className="mgr-title">
          <FaUserTie style={{ color: 'var(--primary)' }} /> Manager Management
        </div>
      </div>

      {/* STATS */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#e0f2fe', color: '#0ea5e9' }}><FaUserTie /></div>
          <div className="stat-info"><h4>{stats.total}</h4><p>Total Managers</p></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#dcfce7', color: '#165d3c' }}><FaMoneyBillWave /></div>
          <div className="stat-info"><h4>{formatCurrency(stats.totalSalary)}</h4><p>Total Payroll</p></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}><FaChartLine /></div>
          <div className="stat-info"><h4>{formatCurrency(stats.avgSalary)}</h4><p>Avg Salary</p></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fee2e2', color: '#dc2626' }}><FaBuilding /></div>
          <div className="stat-info"><h4>{stats.branches}</h4><p>Unique Branches</p></div>
        </div>
      </div>

      {/* TOOLBAR */}
      <div className="toolbar">
        <div className="search-wrap">
          <FaSearch style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: '12px' }} />
          <input className="search-input" placeholder="Search manager..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
        </div>
        <select className="filter-select" value={filterBranch} onChange={(e) => setFilterBranch(e.target.value)}>
          <option value="">All Branches</option>
          {branches.map(b => <option key={b} value={b}>{b}</option>)}
        </select>
        <input type="date" className="filter-date" value={filterJoinDate} onChange={(e) => setFilterJoinDate(e.target.value)} />
        {(searchQuery || filterBranch || filterJoinDate) && (
          <button onClick={clearFilters} className="btn btn-secondary" style={{ padding: '8px', width: '34px', justifyContent: 'center' }}><FaTimes /></button>
        )}
        <div style={{ display: 'flex', gap: '8px', marginLeft: 'auto' }}>
          <button className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`} onClick={() => setViewMode('grid')}><FaTh /></button>
          <button className={`view-btn ${viewMode === 'table' ? 'active' : ''}`} onClick={() => setViewMode('table')}><FaList /></button>
        </div>
        <button className="btn btn-primary" onClick={openAddModal}><FaPlus /> Add</button>
      </div>

      {/* CONTENT */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
          <FaSpinner className="spin" style={{ fontSize: '24px', marginBottom: '12px', animation: 'spin 1s linear infinite' }} />
          <p style={{ fontSize: '13px' }}>Loading...</p>
        </div>
      ) : filteredManagers.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '12px', border: '1px solid var(--border)' }}>
          <FaExclamationCircle style={{ fontSize: '24px', color: '#cbd5e1', marginBottom: '12px' }} />
          <h3 style={{ fontSize: '16px', margin: 0 }}>No Managers Found</h3>
        </div>
      ) : (
        <>
          {viewMode === 'grid' && (
            <div className="grid-view">
              {filteredManagers.map(mgr => (
                <div key={mgr._id} className="mgr-card">
                  <div className="card-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div className="avatar">{mgr.name.charAt(0)}</div>
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--text-dark)', fontSize: '13px' }}>{mgr.name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{mgr.experience}</div>
                      </div>
                    </div>
                    {mgr.overallScore > 0 && (
                      <span style={{ fontSize: '11px', fontWeight: 'bold', color: getScoreColor(mgr.overallScore) }}>
                        {mgr.overallScore.toFixed(1)} / 5
                      </span>
                    )}
                  </div>
                  <div className="card-body">
                    <div style={{ display: 'grid', gap: '4px', marginBottom: '12px' }}>
                      <p style={{ margin: 0, fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' }}><FaMapMarkerAlt style={{ color: 'var(--primary)', width: '12px' }} /> {mgr.branch}</p>
                      <p style={{ margin: 0, fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' }}><FaPhone style={{ width: '12px' }} /> {mgr.phone}</p>
                    </div>
                    <div className="salary-badge"><FaMoneyBillWave style={{ fontSize: '10px' }} /> {formatCurrency(mgr.salary)}</div>
                  </div>
                  <div className="card-footer">
                    <button className="icon-btn view" onClick={() => openViewModal(mgr)}><FaEye /></button>
                    <button className="icon-btn score" onClick={() => openScoreModal(mgr)}><FaStar /></button>
                    <button className="icon-btn edit" onClick={() => openEditModal(mgr)}><FaEdit /></button>
                    <button className="icon-btn delete" onClick={() => openDeleteModal(mgr)}><FaTrash /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {viewMode === 'table' && (
            <div className="table-container" style={{ background: 'white', borderRadius: '12px', border: '1px solid var(--border)', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase' }}>Name</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase' }}>Branch</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase' }}>Exp.</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase' }}>Score</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredManagers.map(mgr => (
                    <tr key={mgr._id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '12px 16px', fontWeight: 600 }}>{mgr.name}</td>
                      <td style={{ padding: '12px 16px' }}>{mgr.branch}</td>
                      <td style={{ padding: '12px 16px' }}>{mgr.experience}</td>
                      <td style={{ padding: '12px 16px', fontWeight: 700, color: getScoreColor(mgr.overallScore) }}>{mgr.overallScore ? mgr.overallScore.toFixed(1) : '-'}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '4px' }}>
                        <button className="icon-btn view" onClick={() => openViewModal(mgr)}><FaEye /></button>
                        <button className="icon-btn score" onClick={() => openScoreModal(mgr)}><FaStar /></button>
                        <button className="icon-btn edit" onClick={() => openEditModal(mgr)}><FaEdit /></button>
                        <button className="icon-btn delete" onClick={() => openDeleteModal(mgr)}><FaTrash /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* --- MODALS --- */}

      {/* FORM MODAL */}
      {modalType === 'form' && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{formMode === 'add' ? 'Add Manager' : 'Edit Manager'}</h3>
              <button onClick={closeModal} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><FaTimes /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input required className="form-control" name="fullName" value={formData.fullName} onChange={handleInputChange} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group"><label className="form-label">Branch</label><select className="form-control" name="branch" value={formData.branch} onChange={handleInputChange}><option value="">Select...</option>{branches.map(b => <option key={b} value={b}>{b}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Join Date</label><input type="date" className="form-control" name="joinDate" value={formData.joinDate} onChange={handleInputChange} /></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group"><label className="form-label">Email</label><input className="form-control" name="email" value={formData.email} onChange={handleInputChange} /></div>
                  <div className="form-group"><label className="form-label">Phone</label><input className="form-control" name="phoneNumber" value={formData.phoneNumber} onChange={handleInputChange} /></div>
                </div>
                <div className="form-group"><label className="form-label">Annual Salary</label><input type="number" className="form-control" name="annualSalary" value={formData.annualSalary} onChange={handleInputChange} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SCORE MODAL */}
      {modalType === 'score' && selectedManager && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3><FaSlidersH style={{ color: 'var(--primary)' }} /> Performance</h3>
              <button onClick={closeModal} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><FaTimes /></button>
            </div>
            <form onSubmit={saveScore}>
              <div className="modal-body">
                <div style={{ padding: '10px', background: '#f8fafc', borderRadius: '6px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', fontWeight: 'bold' }}>{selectedManager.name}</span>
                  <span style={{ fontSize: '11px', color: '#64748b' }}>1 (Poor) - 5 (Excellent)</span>
                </div>
                {scoreCategories.map(cat => (
                  <div key={cat.key} className="score-row">
                    <div className="score-label"><i className={`fas ${cat.icon}`} style={{ width: '16px', color: '#94a3b8' }}></i> {cat.label}</div>
                    <div className="score-input-wrap">
                      <input
                        type="range" min="1" max="5" step="1"
                        className="score-slider"
                        value={scoreForm[cat.key]}
                        onChange={(e) => handleScoreChange(cat.key, e.target.value)}
                        style={{
                          background: `linear-gradient(to right, ${getScoreColor(scoreForm[cat.key])} 0%, ${getScoreColor(scoreForm[cat.key])} ${(scoreForm[cat.key] / 5) * 100}%, #e2e8f0 ${(scoreForm[cat.key] / 5) * 100}%, #e2e8f0 100%)`
                        }}
                      />
                    </div>
                    <div className="score-val" style={{ color: getScoreColor(scoreForm[cat.key]) }}>{scoreForm[cat.key]}</div>
                  </div>
                ))}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW MODAL */}
      {modalType === 'view' && selectedManager && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Profile</h3>
              <button onClick={closeModal} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><FaTimes /></button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', paddingBottom: '16px', borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ width: '40px', height: '40px', background: '#f1f5f9', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', fontWeight: 700, color: 'var(--text-muted)' }}>
                  {selectedManager.name.charAt(0)}
                </div>
                <div>
                  <h2 style={{ fontSize: '16px', margin: 0 }}>{selectedManager.name}</h2>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{selectedManager.branch}</span>
                </div>
                <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                  <div style={{ fontSize: '18px', fontWeight: 'bold', color: getScoreColor(selectedManager.overallScore || 0) }}>
                    {(selectedManager.overallScore || 0).toFixed(1)}
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>SCORE</div>
                </div>
              </div>

              <div className="view-grid">
                <div className="view-row"><span className="view-label"><FaEnvelope /> Email</span><span className="view-val">{selectedManager.email}</span></div>
                <div className="view-row"><span className="view-label"><FaPhone /> Phone</span><span className="view-val">{selectedManager.phone}</span></div>
                <div className="view-row"><span className="view-label"><FaClock /> Experience</span><span className="view-val">{selectedManager.experience}</span></div>
                <div className="view-row"><span className="view-label"><FaMoneyBillWave /> Salary</span><span className="view-val">{formatCurrency(selectedManager.salary)}</span></div>
              </div>

              {selectedManager.scores && (
                <div style={{ marginTop: '12px', background: '#f8fafc', padding: '12px', borderRadius: '8px' }}>
                  <label className="form-label">Performance Breakdown</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 24px', marginTop: '8px' }}>
                    {scoreCategories.slice(0, 6).map(cat => (
                      <div key={cat.key} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                        <span style={{ color: '#64748b' }}>{cat.label}</span>
                        <span style={{ fontWeight: '700', color: getScoreColor(selectedManager.scores[cat.key]) }}>
                          {selectedManager.scores[cat.key]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {modalType === 'delete' && selectedManager && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" style={{ width: '300px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-body" style={{ textAlign: 'center', padding: '24px 16px' }}>
              <FaExclamationCircle style={{ fontSize: '32px', color: '#dc2626', marginBottom: '12px' }} />
              <h3 style={{ margin: '0 0 8px', fontSize: '16px' }}>Delete?</h3>
              <p style={{ margin: 0, color: '#64748b', fontSize: '12px' }}>Confirm deletion of <strong>{selectedManager.name}</strong>.</p>
            </div>
            <div className="modal-footer" style={{ justifyContent: 'center' }}>
              <button className="btn btn-secondary" onClick={closeModal}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerManagement;