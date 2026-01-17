import { useState, useEffect } from 'react';
import {
  getAllShifts,
  createShift,
  updateShift as updateShiftAPI,
  deleteShift as deleteShiftAPI,
  assignEmployeesToShift
} from '../../services/shiftAPI';
import { getAllEmployees } from '../../services/employeeAPI';
import './ShiftManagement.css';

const ShiftManagement = () => {
  const [shifts, setShifts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedShift, setSelectedShift] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [filterType, setFilterType] = useState('all');
  const [pendingAssignments, setPendingAssignments] = useState([]);
  const [assignSearchQuery, setAssignSearchQuery] = useState(''); // akid changes: Add search for the team modal

  const [formData, setFormData] = useState({
    name: '',
    startTime: '',
    endTime: '',
    breakDuration: 60,
    color: '#1e7b4e', // Hex to be mapped to Label
    daysOfWeek: [],   // Full names to be mapped to Short codes
    isActive: true
  });

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const dayMap = {
    'Monday': 'Mon', 'Tuesday': 'Tue', 'Wednesday': 'Wed', 'Thursday': 'Thu',
    'Friday': 'Fri', 'Saturday': 'Sat', 'Sunday': 'Sun'
  };

  const reverseDayMap = {
    'Mon': 'Monday', 'Tue': 'Tuesday', 'Wed': 'Wednesday', 'Thu': 'Thursday',
    'Fri': 'Friday', 'Sat': 'Saturday', 'Sun': 'Sunday'
  };

  const shiftColors = [
    { value: '#1e7b4e', label: 'Green' },
    { value: '#2e7d32', label: 'Dark Green' },
    { value: '#1976d2', label: 'Blue' },
    { value: '#f57c00', label: 'Orange' },
    { value: '#7b1fa2', label: 'Purple' },
    { value: '#c62828', label: 'Red' },
    { value: '#00897b', label: 'Teal' }
  ];

  useEffect(() => {
    fetchData();
  }, []);

  // akid changes: Ask the computer for shift details and people names
  // #r dirst: Getting all the toys from the box
  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [shiftsData, employeesData] = await Promise.all([
        getAllShifts(),
        getAllEmployees()
      ]);

      // akid changes: Turn computer code into names we can read
      // #r dirst: Making sure we know which color goes with which shift
      // Map backend shifts to frontend structure
      const mappedShifts = (shiftsData.data || []).map(s => ({
        id: s._id,
        name: s.shiftName,
        startTime: s.startTime,
        endTime: s.endTime,
        breakDuration: s.breakDuration,
        color: shiftColors.find(c => c.label === s.shiftColor)?.value || '#1e7b4e',
        daysOfWeek: (Array.isArray(s.workingDays) ? s.workingDays : [s.workingDays])
          .filter(Boolean)
          .map(day => reverseDayMap[day] || day),
        assignedEmployees: s.employeeIds || [],
        isActive: s.activeShift
      }));

      setShifts(mappedShifts);
      setEmployees(employeesData || []);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleDayToggle = (day) => {
    setFormData(prev => ({
      ...prev,
      daysOfWeek: prev.daysOfWeek.includes(day)
        ? prev.daysOfWeek.filter(d => d !== day)
        : [...prev.daysOfWeek, day]
    }));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      startTime: '',
      endTime: '',
      breakDuration: 60,
      color: '#1e7b4e',
      daysOfWeek: [],
      isActive: true
    });
  };

  const handleAddShift = () => {
    resetForm();
    setShowAddModal(true);
  };

  const handleEditShift = (shift) => {
    setSelectedShift(shift);
    setFormData({
      name: shift.name,
      startTime: shift.startTime,
      endTime: shift.endTime,
      breakDuration: shift.breakDuration,
      color: shift.color,
      daysOfWeek: shift.daysOfWeek,
      isActive: shift.isActive
    });
    setShowEditModal(true);
  };

  const handleDeleteShift = (shift) => {
    setSelectedShift(shift);
    setShowDeleteModal(true);
  };

  const handleAssignEmployees = (shift) => {
    setSelectedShift(shift);
    // akid changes: Remember which people go to this shift
    // #r dirst: Picking friends for the team
    // Initialize pending assignments with current ones
    setPendingAssignments(shift.assignedEmployees.map(emp =>
      typeof emp === 'object' ? emp._id : emp
    ));
    setShowAssignModal(true);
  };

  const saveShift = async (e) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.startTime || !formData.endTime) {
      alert('⚠️ Please fill in all required fields!');
      return;
    }

    if (formData.daysOfWeek.length === 0) {
      alert('⚠️ Please select at least one working day!');
      return;
    }

    // Backend expects 'workingDays' as a String (assuming first selected for now if schema is restricted)
    // IMPORTANT: If schema is fixed to array, this should be an array.
    const selectedColor = shiftColors.find(c => c.value === formData.color)?.label || 'Green';

    try {
      // We will loop if multiple days are selected, OR use the first one if schema is limited.
      // Based on schema being String, we'll send multiple requests if needed or just the first.
      // Better strategy: iterate exactly like createShift loop or fix schema.
      // For now, let's handle the first day to stay compatible with schema.
      const payload = {
        shiftName: formData.name,
        shiftColor: selectedColor,
        startTime: formData.startTime,
        endTime: formData.endTime,
        breakDuration: formData.breakDuration,
        activeShift: formData.isActive,
        workingDays: formData.daysOfWeek.map(day => dayMap[day])
      };

      await createShift(payload);
      await fetchData();
      setShowAddModal(false);
      resetForm();
      alert('✅ Shift created successfully!');
    } catch (error) {
      console.error("Error creating shift:", error);
      alert('❌ Failed to create shift');
    }
  };

  const updateShift = async (e) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.startTime || !formData.endTime) {
      alert('⚠️ Please fill in all required fields!');
      return;
    }

    const selectedColor = shiftColors.find(c => c.value === formData.color)?.label || 'Green';

    try {
      const payload = {
        shiftName: formData.name,
        shiftColor: selectedColor,
        startTime: formData.startTime,
        endTime: formData.endTime,
        breakDuration: formData.breakDuration,
        activeShift: formData.isActive,
        workingDays: formData.daysOfWeek.map(day => dayMap[day])
      };

      await updateShiftAPI(selectedShift.id, payload);
      await fetchData();
      setShowEditModal(false);
      resetForm();
      alert('✅ Shift updated successfully!');
    } catch (error) {
      console.error("Error updating shift:", error);
      alert('❌ Failed to update shift');
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteShiftAPI(selectedShift.id);
      await fetchData();
      setShowDeleteModal(false);
      setSelectedShift(null);
      alert('✅ Shift deleted successfully!');
    } catch (error) {
      console.error("Error deleting shift:", error);
      alert('❌ Failed to delete shift');
    }
  };

  const toggleEmployeeAssignment = (employeeId) => {
    setPendingAssignments(prev =>
      prev.includes(employeeId)
        ? prev.filter(id => id !== employeeId)
        : [...prev, employeeId]
    );
  };

  // akid changes: Tell the computer to save the team list
  // #r dirst: Pressing the save button to keep our work
  const saveAssignments = async () => {
    try {
      await assignEmployeesToShift(selectedShift.id, pendingAssignments);
      await fetchData();
      setShowAssignModal(false);
      alert('✅ Employee assignments updated successfully!');
    } catch (error) {
      console.error("Error saving assignments:", error);
      alert('❌ Failed to update assignments');
    }
  };

  const calculateShiftDuration = (start, end) => {
    const [startHour, startMin] = start.split(':').map(Number);
    const [endHour, endMin] = end.split(':').map(Number);

    let totalMinutes = (endHour * 60 + endMin) - (startHour * 60 + startMin);

    // Handle overnight shifts
    if (totalMinutes < 0) {
      totalMinutes += 24 * 60;
    }

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${minutes}m`;
  };

  const formatTime = (time) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getEmployeeName = (employeeId) => {
    const id = typeof employeeId === 'object' ? employeeId._id : employeeId;
    const employee = employees.find(e => e._id === id);
    return employee ? employee.name : 'Unknown';
  };

  const getShiftStats = () => {
    return {
      totalShifts: shifts.length,
      activeShifts: shifts.filter(s => s.isActive).length,
      inactiveShifts: shifts.filter(s => !s.isActive).length,
      totalAssignments: shifts.reduce((sum, s) => sum + s.assignedEmployees.length, 0)
    };
  };

  // NEW: Filter logic based on selected card
  const filteredShifts = shifts.filter(shift => {
    if (filterType === 'active') return shift.isActive;
    if (filterType === 'inactive') return !shift.isActive;
    if (filterType === 'assigned') return shift.assignedEmployees.length > 0;
    return true; // 'all' shows everything
  });

  if (isLoading) {
    return (
      <div className="shift-management-loading">
        <div className="spinner"></div>
        <p>Loading shift data...</p>
      </div>
    );
  }

  const stats = getShiftStats();

  return (
    <div className="shift-management">
      {/* Inline styles to visualize selected filter state */}
      <style>{`
        .shift-stat-card {
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
        }
        .shift-stat-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .shift-stat-card.selected-stat {
          border: 2px solid #1976d2;
          background-color: #f0f7ff;
        }
      `}</style>

      {/* Header */}
      <div className="shift-header">
        <div className="shift-header-left">
          <h2>
            <i className="fas fa-clock"></i>
            Shift Management
          </h2>
          <p>Create and manage work shifts and schedules</p>
        </div>
        <div className="shift-header-right">
          <button className="btn-primary" onClick={handleAddShift}>
            <i className="fas fa-plus"></i>
            Create New Shift
          </button>
        </div>
      </div>

      {/* Stats Cards - Now Clickable for Filtering */}
      <div className="shift-stats-grid">
        <div
          className={`shift-stat-card ${filterType === 'all' ? 'selected-stat' : ''}`}
          onClick={() => setFilterType('all')}
        >
          <div className="shift-stat-icon total">
            <i className="fas fa-clock"></i>
          </div>
          <div className="shift-stat-content">
            <div className="shift-stat-value">{stats.totalShifts}</div>
            <div className="shift-stat-label">Total Shifts</div>
          </div>
        </div>

        <div
          className={`shift-stat-card ${filterType === 'active' ? 'selected-stat' : ''}`}
          onClick={() => setFilterType('active')}
        >
          <div className="shift-stat-icon active">
            <i className="fas fa-check-circle"></i>
          </div>
          <div className="shift-stat-content">
            <div className="shift-stat-value">{stats.activeShifts}</div>
            <div className="shift-stat-label">Active Shifts</div>
          </div>
        </div>

        <div
          className={`shift-stat-card ${filterType === 'inactive' ? 'selected-stat' : ''}`}
          onClick={() => setFilterType('inactive')}
        >
          <div className="shift-stat-icon inactive">
            <i className="fas fa-pause-circle"></i>
          </div>
          <div className="shift-stat-content">
            <div className="shift-stat-value">{stats.inactiveShifts}</div>
            <div className="shift-stat-label">Inactive Shifts</div>
          </div>
        </div>

        <div
          className={`shift-stat-card ${filterType === 'assigned' ? 'selected-stat' : ''}`}
          onClick={() => setFilterType('assigned')}
        >
          <div className="shift-stat-icon assignments">
            <i className="fas fa-users"></i>
          </div>
          <div className="shift-stat-content">
            <div className="shift-stat-value">{stats.totalAssignments}</div>
            <div className="shift-stat-label">Total Assignments</div>
          </div>
        </div>
      </div>

      {/* Filter Status Indicator (Optional but helpful) */}
      <div className="view-controls">
        <div className="filter-status" style={{ fontSize: '14px', color: '#666', marginRight: 'auto' }}>
          Showing: <strong>{filterType === 'all' ? 'All Shifts' :
            filterType === 'active' ? 'Active Shifts' :
              filterType === 'inactive' ? 'Inactive Shifts' :
                'Shifts with Assignments'}</strong>
          {' '}({filteredShifts.length})
        </div>

        <div className="view-toggle-shift">
          <button
            className={`view-btn-shift ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
          >
            <i className="fas fa-th"></i>
            Grid View
          </button>
          <button
            className={`view-btn-shift ${viewMode === 'schedule' ? 'active' : ''}`}
            onClick={() => setViewMode('schedule')}
          >
            <i className="fas fa-calendar-week"></i>
            Schedule View
          </button>
        </div>
      </div>

      {/* Grid View - Uses filteredShifts */}
      {viewMode === 'grid' && (
        <div className="shifts-grid">
          {filteredShifts.length === 0 ? (
            <div style={{ textAlign: 'center', width: '100%', padding: '40px', color: '#888' }}>
              <i className="fas fa-filter" style={{ fontSize: '30px', marginBottom: '10px' }}></i>
              <p>No shifts match the selected filter.</p>
            </div>
          ) : (
            filteredShifts.map(shift => (
              <div key={shift.id} className="shift-card" style={{ borderTopColor: shift.color }}>
                <div className="shift-card-header">
                  <div className="shift-name-section">
                    <div className="shift-color-dot" style={{ background: shift.color }}></div>
                    <h3>{shift.name}</h3>
                  </div>
                  <div className="shift-status-badge" style={{
                    background: shift.isActive ? '#e8f5e9' : '#ffebee',
                    color: shift.isActive ? '#2e7d32' : '#c62828'
                  }}>
                    {shift.isActive ? 'Active' : 'Inactive'}
                  </div>
                </div>

                <div className="shift-card-body">
                  <div className="shift-time-info">
                    <div className="time-item">
                      <i className="fas fa-sun"></i>
                      <div>
                        <div className="time-label">Start Time</div>
                        <div className="time-value">{formatTime(shift.startTime)}</div>
                      </div>
                    </div>
                    <div className="time-divider">→</div>
                    <div className="time-item">
                      <i className="fas fa-moon"></i>
                      <div>
                        <div className="time-label">End Time</div>
                        <div className="time-value">{formatTime(shift.endTime)}</div>
                      </div>
                    </div>
                  </div>

                  <div className="shift-details">
                    <div className="detail-row">
                      <i className="far fa-clock"></i>
                      <span>Duration: <strong>{calculateShiftDuration(shift.startTime, shift.endTime)}</strong></span>
                    </div>
                    <div className="detail-row">
                      <i className="fas fa-coffee"></i>
                      <span>Break: <strong>{shift.breakDuration} minutes</strong></span>
                    </div>
                    <div className="detail-row">
                      <i className="fas fa-users"></i>
                      <span>Assigned: <strong>{shift.assignedEmployees.length} employees</strong></span>
                    </div>
                  </div>

                  <div className="shift-days">
                    <div className="days-label">Working Days:</div>
                    <div className="days-list">
                      {shift.daysOfWeek.map(day => (
                        <span key={day} className="day-badge" style={{ borderColor: shift.color }}>
                          {day.substring(0, 3)}
                        </span>
                      ))}
                    </div>
                  </div>

                  {shift.assignedEmployees.length > 0 && (
                    <div className="assigned-employees-preview">
                      <div className="employees-avatars">
                        {shift.assignedEmployees.slice(0, 5).map(emp => {
                          const empId = typeof emp === 'object' ? emp._id : emp;
                          return (
                            <div
                              key={empId}
                              className="employee-avatar-small"
                              style={{ background: shift.color }}
                              title={getEmployeeName(emp)}
                            >
                              {getEmployeeName(emp).charAt(0)}
                            </div>
                          );
                        })}
                        {shift.assignedEmployees.length > 5 && (
                          <div className="more-employees" style={{ borderColor: shift.color }}>
                            +{shift.assignedEmployees.length - 5}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="shift-card-footer">
                  <button
                    className="shift-action-btn assign"
                    onClick={() => handleAssignEmployees(shift)}
                    title="Assign Employees"
                  >
                    <i className="fas fa-user-plus"></i>
                    Assign
                  </button>
                  <button
                    className="shift-action-btn edit"
                    onClick={() => handleEditShift(shift)}
                    title="Edit Shift"
                  >
                    <i className="fas fa-edit"></i>
                    Edit
                  </button>
                  <button
                    className="shift-action-btn delete"
                    onClick={() => handleDeleteShift(shift)}
                    title="Delete Shift"
                  >
                    <i className="fas fa-trash"></i>
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Schedule View - Uses filteredShifts */}
      {viewMode === 'schedule' && (
        <div className="schedule-view">
          <div className="schedule-container">
            <div className="schedule-header">
              <div className="schedule-corner">Shift</div>
              {daysOfWeek.map(day => (
                <div key={day} className="schedule-day-header">
                  {day}
                </div>
              ))}
            </div>

            <div className="schedule-body">
              {filteredShifts.length === 0 ? (
                <div style={{ padding: '20px', textAlign: 'center', color: '#888' }}>
                  No shifts match the current filter.
                </div>
              ) : (
                filteredShifts.map(shift => (
                  <div key={shift.id} className="schedule-row">
                    <div className="schedule-shift-name" style={{ borderLeftColor: shift.color }}>
                      <div className="shift-name-cell">
                        <div className="shift-color-indicator" style={{ background: shift.color }}></div>
                        <div>
                          <div className="shift-name-text">{shift.name}</div>
                          <div className="shift-time-text">
                            {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {daysOfWeek.map(day => (
                      <div
                        key={day}
                        className={`schedule-cell ${shift.daysOfWeek.includes(day) ? 'active' : ''}`}
                        style={{
                          background: shift.daysOfWeek.includes(day) ? `${shift.color}20` : 'transparent',
                          borderColor: shift.daysOfWeek.includes(day) ? shift.color : 'transparent'
                        }}
                      >
                        {shift.daysOfWeek.includes(day) && (
                          <>
                            <i className="fas fa-check-circle" style={{ color: shift.color }}></i>
                            <div className="cell-employees-count">
                              {shift.assignedEmployees.length > 0 && (
                                <span>{shift.assignedEmployees.length} emp</span>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Shift Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                <i className="fas fa-plus"></i>
                Create New Shift
              </h3>
              <button className="modal-close-btn" onClick={() => setShowAddModal(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            <form onSubmit={saveShift}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label>
                      Shift Name <span className="required">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="e.g. Morning Shift"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>
                      Shift Color
                    </label>
                    <select
                      name="color"
                      value={formData.color}
                      onChange={handleInputChange}
                    >
                      {shiftColors.map(color => (
                        <option key={color.value} value={color.value}>
                          {color.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>
                      Start Time <span className="required">*</span>
                    </label>
                    <input
                      type="time"
                      name="startTime"
                      value={formData.startTime}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>
                      End Time <span className="required">*</span>
                    </label>
                    <input
                      type="time"
                      name="endTime"
                      value={formData.endTime}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>
                      Break Duration (minutes)
                    </label>
                    <input
                      type="number"
                      name="breakDuration"
                      value={formData.breakDuration}
                      onChange={handleInputChange}
                      min="0"
                      max="120"
                    />
                  </div>

                  <div className="form-group">
                    <label>
                      <input
                        type="checkbox"
                        name="isActive"
                        checked={formData.isActive}
                        onChange={handleInputChange}
                        style={{ width: 'auto', marginRight: '8px' }}
                      />
                      Active Shift
                    </label>
                  </div>

                  <div className="form-group full-width">
                    <label>
                      Working Days <span className="required">*</span>
                    </label>
                    <div className="days-selector">
                      {daysOfWeek.map(day => (
                        <button
                          key={day}
                          type="button"
                          className={`day-btn ${formData.daysOfWeek.includes(day) ? 'active' : ''}`}
                          onClick={() => handleDayToggle(day)}
                        >
                          {day.substring(0, 3)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {formData.startTime && formData.endTime && (
                  <div className="info-box">
                    <i className="fas fa-info-circle"></i>
                    <div>
                      <strong>Shift Duration:</strong> {calculateShiftDuration(formData.startTime, formData.endTime)}
                      {formData.breakDuration > 0 && (
                        <> (excluding {formData.breakDuration} min break)</>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  <i className="fas fa-save"></i>
                  Create Shift
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Shift Modal */}
      {showEditModal && selectedShift && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                <i className="fas fa-edit"></i>
                Edit Shift
              </h3>
              <button className="modal-close-btn" onClick={() => setShowEditModal(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            <form onSubmit={updateShift}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label>
                      Shift Name <span className="required">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Shift Color</label>
                    <select
                      name="color"
                      value={formData.color}
                      onChange={handleInputChange}
                    >
                      {shiftColors.map(color => (
                        <option key={color.value} value={color.value}>
                          {color.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>
                      Start Time <span className="required">*</span>
                    </label>
                    <input
                      type="time"
                      name="startTime"
                      value={formData.startTime}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>
                      End Time <span className="required">*</span>
                    </label>
                    <input
                      type="time"
                      name="endTime"
                      value={formData.endTime}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Break Duration (minutes)</label>
                    <input
                      type="number"
                      name="breakDuration"
                      value={formData.breakDuration}
                      onChange={handleInputChange}
                      min="0"
                      max="120"
                    />
                  </div>

                  <div className="form-group">
                    <label>
                      <input
                        type="checkbox"
                        name="isActive"
                        checked={formData.isActive}
                        onChange={handleInputChange}
                        style={{ width: 'auto', marginRight: '8px' }}
                      />
                      Active Shift
                    </label>
                  </div>

                  <div className="form-group full-width">
                    <label>
                      Working Days <span className="required">*</span>
                    </label>
                    <div className="days-selector">
                      {daysOfWeek.map(day => (
                        <button
                          key={day}
                          type="button"
                          className={`day-btn ${formData.daysOfWeek.includes(day) ? 'active' : ''}`}
                          onClick={() => handleDayToggle(day)}
                        >
                          {day.substring(0, 3)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  <i className="fas fa-save"></i>
                  Update Shift
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedShift && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-container modal-small" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header delete">
              <h3>
                <i className="fas fa-exclamation-triangle"></i>
                Confirm Deletion
              </h3>
              <button className="modal-close-btn" onClick={() => setShowDeleteModal(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="modal-body">
              <div className="delete-warning">
                <div className="warning-icon">
                  <i className="fas fa-clock"></i>
                </div>
                <p>
                  Are you sure you want to delete <strong>{selectedShift.name}</strong>?
                </p>
                {selectedShift.assignedEmployees.length > 0 && (
                  <p className="warning-text">
                    This shift has {selectedShift.assignedEmployees.length} assigned employee(s).
                    They will be unassigned from this shift.
                  </p>
                )}
                <p className="warning-text">
                  This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="btn-secondary"
                onClick={() => setShowDeleteModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn-danger"
                onClick={confirmDelete}
              >
                <i className="fas fa-trash"></i>
                Yes, Delete Shift
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Employees Modal */}
      {showAssignModal && selectedShift && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                <i className="fas fa-user-plus"></i>
                Assign Employees to {selectedShift.name}
              </h3>
              <button className="modal-close-btn" onClick={() => setShowAssignModal(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="modal-body">
              {/* akid changes: Quick shift summary at the top */}
              {/* #r dirst: A small sticker telling us which class we are picking friends for */}
              <div className="assign-header-summary">
                <div className="shift-mini-card" style={{ borderLeftColor: selectedShift.color }}>
                  <div className="shift-mini-info">
                    <span className="mini-shift-name">{selectedShift.name}</span>
                    <span className="mini-shift-time">
                      <i className="far fa-clock"></i> {formatTime(selectedShift.startTime)} - {formatTime(selectedShift.endTime)}
                    </span>
                  </div>
                  <div className="assignment-counter">
                    <span className="count-badge" style={{ background: selectedShift.color }}>
                      {pendingAssignments.length}
                    </span>
                    <span className="count-label">Selected</span>
                  </div>
                </div>

                {/* akid changes: A magic box to find friends by name */}
                {/* #r dirst: Using a magnifying glass to find our best buddies in the list */}
                <div className="assign-search-box">
                  <i className="fas fa-search"></i>
                  <input
                    type="text"
                    placeholder="Search employees by name or department..."
                    value={assignSearchQuery}
                    onChange={(e) => setAssignSearchQuery(e.target.value)}
                  />
                  {assignSearchQuery && (
                    <button className="clear-assign-search" onClick={() => setAssignSearchQuery('')}>
                      <i className="fas fa-times"></i>
                    </button>
                  )}
                </div>
              </div>

              <div className="employees-assign-grid">
                {employees
                  .filter(emp =>
                    emp.name.toLowerCase().includes(assignSearchQuery.toLowerCase()) ||
                    (emp.department && emp.department.toLowerCase().includes(assignSearchQuery.toLowerCase()))
                  )
                  .map(employee => {
                    const isAssigned = pendingAssignments.includes(employee._id);
                    return (
                      <div
                        key={employee._id}
                        className={`employee-assign-card ${isAssigned ? 'selected' : ''}`}
                        onClick={() => toggleEmployeeAssignment(employee._id)}
                      >
                        <div
                          className="card-selection-indicator"
                          style={{ background: isAssigned ? selectedShift.color : 'transparent' }}
                        >
                          {isAssigned && <i className="fas fa-check"></i>}
                        </div>

                        <div className="emp-assign-avatar" style={{
                          background: isAssigned ? selectedShift.color : '#f1f5f9',
                          color: isAssigned ? '#fff' : '#64748b'
                        }}>
                          {employee.name.charAt(0)}
                        </div>

                        <div className="emp-assign-details">
                          <div className="emp-assign-name">{employee.name}</div>
                          <div className="emp-assign-dept">
                            <i className="fas fa-building"></i> {employee.department || 'General'}
                          </div>
                        </div>

                        <div className="assign-hover-hint">
                          {isAssigned ? 'Click to unassign' : 'Click to assign'}
                        </div>
                      </div>
                    );
                  })}

                {employees.filter(emp =>
                  emp.name.toLowerCase().includes(assignSearchQuery.toLowerCase()) ||
                  (emp.department && emp.department.toLowerCase().includes(assignSearchQuery.toLowerCase()))
                ).length === 0 && (
                    <div className="no-assign-results">
                      <i className="fas fa-user-slash"></i>
                      <p>No employees found matching "{assignSearchQuery}"</p>
                    </div>
                  )}
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="btn-primary"
                onClick={saveAssignments}
              >
                <i className="fas fa-save"></i>
                Save Assignments
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShiftManagement;