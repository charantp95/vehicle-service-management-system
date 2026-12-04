import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2, Plus, Trash2, Wrench } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState, EmptyState } from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';

export default function MechanicJobs({ mode = 'active' }) {
  const { globalSearch } = useOutletContext() || { globalSearch: '' };
  const [jobs, setJobs] = useState([]);
  const [unassignedJobs, setUnassignedJobs] = useState([]);
  const [partsCatalog, setPartsCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [saving, setSaving] = useState(false);

  const [worklog, setWorklog] = useState({
    status: 'Inspection',
    inspection_notes: '',
    diagnostics_summary: '',
    repair_details: '',
    recommendations: '',
    labour_hours: 1,
    labour_charges: 95,
    parts_used: []
  });

  const { showToast } = useToast();

  const fetchData = useCallback(() => {
    setLoading(true);
    Promise.all([api.get('/mechanics/dashboard'), api.get('/parts')])
      .then(([dashRes, partRes]) => {
        setJobs(dashRes.data.data.jobs || []);
        setUnassignedJobs(dashRes.data.data.unassignedJobs || []);
        setPartsCatalog(partRes.data.data || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openJobModal = (job) => {
    setSelectedJob(job);
    setWorklog({
      status: job.status === 'Confirmed' ? 'Inspection' : job.status,
      inspection_notes: job.inspection_notes || '',
      diagnostics_summary: job.diagnostics_summary || '',
      repair_details: job.repair_details || '',
      recommendations: job.recommendations || '',
      labour_hours: job.labour_hours || 1,
      labour_charges: job.labour_charges || 95,
      parts_used: (job.parts_used || []).map((p) => ({
        spare_part_id: p.spare_part_id,
        quantity: p.quantity
      }))
    });
  };

  const addPartRow = () => {
    if (!partsCatalog.length) return;
    setWorklog((w) => ({
      ...w,
      parts_used: [...w.parts_used, { spare_part_id: partsCatalog[0].id, quantity: 1 }]
    }));
  };

  const updatePartRow = (index, field, value) => {
    setWorklog((w) => {
      const next = [...w.parts_used];
      next[index] = { ...next[index], [field]: Number(value) };
      return { ...w, parts_used: next };
    });
  };

  const removePartRow = (index) => {
    setWorklog((w) => ({
      ...w,
      parts_used: w.parts_used.filter((_, i) => i !== index)
    }));
  };

  const handleClaim = async (bookingId) => {
    try {
      const { data } = await api.post(`/mechanics/jobs/${bookingId}/claim`);
      showToast(data.message);
      fetchData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveWorklog = async (overrideStatus) => {
    setSaving(true);
    try {
      const payload = {
        ...worklog,
        status: overrideStatus || worklog.status
      };
      await api.put(`/mechanics/jobs/${selectedJob.id}/worklog`, payload);
      showToast(
        payload.status === 'Completed'
          ? 'Job marked Completed and invoice generated automatically!'
          : 'Worklog & status updated.'
      );
      setSelectedJob(null);
      fetchData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;

  const filtered = jobs.filter((j) => {
    const isCompleted = j.status === 'Completed' || j.status === 'Cancelled';
    if (mode === 'active' && isCompleted) return false;
    if (mode === 'history' && !isCompleted) return false;
    if (!globalSearch) return true;
    const q = globalSearch.toLowerCase();
    return (
      j.booking_ref.toLowerCase().includes(q) ||
      j.make.toLowerCase().includes(q) ||
      j.model.toLowerCase().includes(q) ||
      j.license_plate.toLowerCase().includes(q) ||
      j.customer_name.toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>
          {mode === 'history' ? 'Completed Service History' : 'Assigned Workshop Jobs'}
        </h1>
        <p style={{ color: '#A0A69F', fontSize: 13.5 }}>
          {mode === 'history'
            ? 'Archive of finished diagnostics, parts installed, and labour records.'
            : 'Inspect reported problems, log spare parts & labour, and advance job status.'}
        </p>
      </div>

      {mode === 'active' && unassignedJobs.length > 0 && (
        <div className="card" style={{ borderColor: 'rgba(232, 149, 72, 0.35)' }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12, color: '#E89548' }}>
            Unassigned Open Requests ({unassignedJobs.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {unassignedJobs.map((uj) => (
              <div
                key={uj.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  padding: 12,
                  borderRadius: 10,
                  background: '#111512',
                  border: '1px solid #292F2A'
                }}
              >
                <div>
                  <span className="font-mono" style={{ color: '#B7FF35', fontWeight: 600 }}>{uj.booking_ref}</span>
                  <span style={{ marginLeft: 10, fontWeight: 600 }}>
                    {uj.year} {uj.make} {uj.model} ({uj.license_plate})
                  </span>
                  <div style={{ fontSize: 12.5, color: '#A0A69F', marginTop: 2 }}>
                    {uj.service_name} &bull; Owner: {uj.customer_name} &bull; {String(uj.appointment_date).slice(0, 10)} {uj.time_slot}
                  </div>
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => handleClaim(uj.id)}>
                  Claim Job
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title={mode === 'history' ? 'No completed history yet' : 'No active jobs assigned'}
          description="Jobs assigned to you by the workshop administrator will appear here."
        />
      ) : (
        <div className="grid-2">
          {filtered.map((job) => (
            <div key={job.id} className="card card-interactive" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span className="font-mono" style={{ color: '#B7FF35', fontWeight: 700 }}>{job.booking_ref}</span>
                  <h3 style={{ fontSize: 17, fontWeight: 600, marginTop: 4 }}>
                    {job.year} {job.make} {job.model}
                  </h3>
                  <div className="font-mono" style={{ fontSize: 12, color: '#A0A69F' }}>
                    Plate: {job.license_plate} &bull; {job.fuel_type} &bull; {Number(job.mileage).toLocaleString()} mi
                  </div>
                </div>
                <StatusBadge status={job.status} />
              </div>

              <div style={{ padding: 12, borderRadius: 10, background: '#111512', border: '1px solid #292F2A', fontSize: 13 }}>
                <div style={{ color: '#A0A69F', marginBottom: 4 }}>
                  <strong style={{ color: '#fff' }}>Customer:</strong> {job.customer_name} ({job.customer_phone || job.customer_email})
                </div>
                <div style={{ color: '#A0A69F', marginBottom: 4 }}>
                  <strong style={{ color: '#fff' }}>Service:</strong> {job.service_name}
                </div>
                <div style={{ color: '#E89548' }}>
                  <strong>Reported Issue:</strong> {job.problem_description}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                <span style={{ fontSize: 12.5, color: '#A0A69F' }}>
                  {String(job.appointment_date).slice(0, 10)} &bull; {job.time_slot}
                </span>
                <button className="btn btn-primary btn-sm" onClick={() => openJobModal(job)}>
                  <Wrench size={14} /> {mode === 'history' ? 'View Worklog' : 'Update Worklog'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={!!selectedJob}
        onClose={() => setSelectedJob(null)}
        title={selectedJob ? `Worklog — ${selectedJob.booking_ref}` : ''}
        subtitle={
          selectedJob
            ? `${selectedJob.year} ${selectedJob.make} ${selectedJob.model} (${selectedJob.license_plate}) • Owner: ${selectedJob.customer_name}`
            : ''
        }
        large
      >
        {selectedJob && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ padding: 12, borderRadius: 10, background: '#111512', border: '1px solid #292F2A', fontSize: 13 }}>
              <strong style={{ color: '#E89548' }}>Customer Reported Problem:</strong> {selectedJob.problem_description}
            </div>

            <div className="grid-3" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Service Status</label>
                <select
                  className="form-control"
                  value={worklog.status}
                  onChange={(e) => setWorklog({ ...worklog, status: e.target.value })}
                >
                  <option value="Confirmed">Confirmed</option>
                  <option value="Inspection">Inspection</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Quality Check">Quality Check</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Labour Hours</label>
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  className="form-control"
                  value={worklog.labour_hours}
                  onChange={(e) => setWorklog({ ...worklog, labour_hours: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Labour Charges (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="form-control"
                  value={worklog.labour_charges}
                  onChange={(e) => setWorklog({ ...worklog, labour_charges: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Inspection Notes</label>
              <textarea
                rows={2}
                className="form-control"
                placeholder="Measured brake rotor runout, checked fault codes..."
                value={worklog.inspection_notes}
                onChange={(e) => setWorklog({ ...worklog, inspection_notes: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Diagnostics Summary</label>
              <input
                className="form-control"
                placeholder="ECU telemetry normal / fault code cleared..."
                value={worklog.diagnostics_summary}
                onChange={(e) => setWorklog({ ...worklog, diagnostics_summary: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Repair Details</label>
              <textarea
                rows={2}
                className="form-control"
                placeholder="Replaced OEM pads, torqued bolts to factory spec..."
                value={worklog.repair_details}
                onChange={(e) => setWorklog({ ...worklog, repair_details: e.target.value })}
              />
            </div>

            {/* Spare Parts Used */}
            <div style={{ padding: 14, borderRadius: 12, background: '#111512', border: '1px solid #292F2A' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: 13.5, fontWeight: 600 }}>Spare Parts Used</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={addPartRow}>
                  <Plus size={14} /> Add Part
                </button>
              </div>
              {worklog.parts_used.length === 0 ? (
                <p style={{ fontSize: 12.5, color: '#A0A69F' }}>No spare parts attached yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {worklog.parts_used.map((row, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <select
                        className="form-control"
                        value={row.spare_part_id}
                        onChange={(e) => updatePartRow(idx, 'spare_part_id', e.target.value)}
                      >
                        {partsCatalog.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (₹{Number(p.unit_price).toFixed(2)} • Stock: {p.stock_quantity})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        className="form-control"
                        style={{ width: 85 }}
                        value={row.quantity}
                        onChange={(e) => updatePartRow(idx, 'quantity', e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => removePartRow(idx)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn btn-secondary" onClick={() => setSelectedJob(null)}>
                Cancel
              </button>
              <button className="btn btn-secondary" onClick={() => handleSaveWorklog()} disabled={saving}>
                Save Progress
              </button>
              {selectedJob.status !== 'Completed' && (
                <button
                  className="btn btn-primary"
                  onClick={() => handleSaveWorklog('Completed')}
                  disabled={saving}
                >
                  <CheckCircle2 size={15} /> Complete Job &amp; Bill
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
