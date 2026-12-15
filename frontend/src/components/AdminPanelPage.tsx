import { useEffect, useState, FormEvent } from 'react';
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Save,
  Search,
  Users,
} from 'lucide-react';
import { Apartment } from '../types';
import {
  adminLogin,
  AdminInquiryItem,
  fetchAdminInquiries,
  fetchApartments,
  updateAdminApartment,
} from '../services/realEstateApi';

interface AdminPanelPageProps {
  onBack: () => void;
  onDataUpdated: () => void;
}

export function AdminPanelPage({ onBack, onDataUpdated }: AdminPanelPageProps) {
  const [token, setToken] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<'inventory' | 'inquiries'>('inventory');
  const [tableSearch, setTableSearch] = useState('');
  const [inquiries, setInquiries] = useState<AdminInquiryItem[]>([]);
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [edits, setEdits] = useState<Record<number, { price: number; maint: number; status: Apartment['status'] }>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    Promise.all([fetchAdminInquiries(token), fetchApartments({})])
      .then(([inqList, aptList]) => {
        setInquiries(inqList);
        setApartments(aptList);
        const initial: Record<number, { price: number; maint: number; status: Apartment['status'] }> = {};
        for (const a of aptList) {
          initial[a.id] = { price: a.price_usd, maint: a.maintenance_fee_usd, status: a.status };
        }
        setEdits(initial);
      })
      .catch((err) => setAuthError(err instanceof Error ? err.message : 'Error cargando datos'));
  }, [token]);

  async function handleAccess(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);
    try {
      const jwt = await adminLogin(username, password);
      setToken(jwt);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'No se pudo validar el acceso');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveApartment(aptId: number) {
    if (!token || !edits[aptId]) return;
    setSavingId(aptId);
    setFeedback(null);
    try {
      const updated = await updateAdminApartment(token, aptId, {
        price_usd: edits[aptId].price,
        maintenance_fee_usd: edits[aptId].maint,
        status: edits[aptId].status,
      });
      setApartments((prev) => prev.map((a) => (a.id === aptId ? { ...a, ...updated } : a)));
      onDataUpdated();
      setFeedback(`Unidad ${updated.unit_code} actualizada con éxito.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Error al guardar cambios');
    } finally {
      setSavingId(null);
    }
  }

  const availableCount = apartments.filter((a) => a.status === 'disponible').length;
  const reservedCount = apartments.filter((a) => a.status === 'reservado').length;
  const filteredApartments = apartments.filter((a) => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      a.unit_code.toLowerCase().includes(q) ||
      (a.building_name ?? '').toLowerCase().includes(q) ||
      a.status.toLowerCase().includes(q)
    );
  });

  return (
    <main className="detail-page-shell">
      <div className="detail-page-topbar">
        <button type="button" className="btn-back" onClick={onBack}>
          <ArrowLeft size={16} /> Volver al catálogo
        </button>
        {token && (
          <button type="button" className="btn-secondary" onClick={() => setToken(null)}>
            <LogOut size={15} /> Salir del portal
          </button>
        )}
      </div>

      {!token ? (
        <section className="advisor-auth-shell">
          <div className="advisor-auth-visual">
            <img src="/images/building-exterior.jpg" alt="Proyectos InmoGeo Tingo María" />
            <div className="advisor-auth-overlay">
              <span className="eyebrow-light">InmoGeo • Tingo María</span>
              <h2>Portal de Asesores Comerciales</h2>
              <p>
                Administra disponibilidad en tiempo real, actualiza precios en Soles y da seguimiento
                a las visitas y separaciones agendadas por los clientes.
              </p>
              <ul className="advisor-highlights">
                <li><CheckCircle2 size={15} /> Control de inventario por torre y piso</li>
                <li><CheckCircle2 size={15} /> Agenda diaria de visitas y reservas</li>
                <li><CheckCircle2 size={15} /> Datos de clientes protegidos</li>
              </ul>
            </div>
          </div>

          <div className="advisor-auth-form-pane">
            <div className="advisor-form-head">
              <span className="advisor-icon-badge"><KeyRound size={20} /></span>
              <h3>Acceso para Asesores</h3>
              <p>Ingresa tus credenciales corporativas para continuar.</p>
            </div>

            <form onSubmit={handleAccess} className="inquiry-form">
              <label>
                Correo o usuario corporativo
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Ej. ventas@inmogeo.pe o admin"
                />
              </label>

              <label>
                Contraseña
                <div className="password-field-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ingresa tu contraseña"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Mostrar u ocultar contraseña"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              {authError && <p className="error-banner">{authError}</p>}

              <button type="submit" className="btn-primary full-width" disabled={loading}>
                {loading ? 'Verificando acceso...' : 'Ingresar al Portal'}
              </button>
            </form>
          </div>
        </section>
      ) : (
        <div className="admin-sections">
          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="kpi-icon"><Building2 size={20} /></span>
              <div>
                <span className="label-xs">Total de Unidades</span>
                <strong>{apartments.length}</strong>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon kpi-green"><CheckCircle2 size={20} /></span>
              <div>
                <span className="label-xs">Disponibles</span>
                <strong>{availableCount}</strong>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon kpi-amber"><CalendarClock size={20} /></span>
              <div>
                <span className="label-xs">Reservados</span>
                <strong>{reservedCount}</strong>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon kpi-blue"><Users size={20} /></span>
              <div>
                <span className="label-xs">Solicitudes Recibidas</span>
                <strong>{inquiries.length}</strong>
              </div>
            </div>
          </div>

          <div className="advisor-toolbar">
            <div className="advisor-tabs">
              <button
                type="button"
                className={`advisor-tab ${activeTab === 'inventory' ? 'active' : ''}`}
                onClick={() => setActiveTab('inventory')}
              >
                Inventario de Departamentos ({apartments.length})
              </button>
              <button
                type="button"
                className={`advisor-tab ${activeTab === 'inquiries' ? 'active' : ''}`}
                onClick={() => setActiveTab('inquiries')}
              >
                Solicitudes de Clientes ({inquiries.length})
              </button>
            </div>

            {activeTab === 'inventory' && (
              <div className="advisor-search-box">
                <Search size={15} />
                <input
                  type="search"
                  placeholder="Filtrar unidad, edificio o estado..."
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                />
              </div>
            )}
          </div>

          {feedback && <div className="inline-success-banner">{feedback}</div>}

          {activeTab === 'inventory' ? (
            <section className="panel">
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Proyecto</th>
                      <th>Unidad</th>
                      <th>Precio (S/)</th>
                      <th>Mant. (S/)</th>
                      <th>Estado</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredApartments.map((apt) => {
                      const row = edits[apt.id] || {
                        price: apt.price_usd,
                        maint: apt.maintenance_fee_usd,
                        status: apt.status,
                      };
                      return (
                        <tr key={apt.id}>
                          <td>{apt.building_name}</td>
                          <td>
                            <strong>{apt.unit_code}</strong>{' '}
                            <span className="muted small" style={{ display: 'inline' }}>• Piso {apt.floor}</span>
                          </td>
                          <td>
                            <input
                              type="number"
                              min={1000}
                              step={5000}
                              value={row.price}
                              onChange={(e) =>
                                setEdits((prev) => ({
                                  ...prev,
                                  [apt.id]: { ...row, price: Number(e.target.value) },
                                }))
                              }
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min={0}
                              step={10}
                              value={row.maint}
                              onChange={(e) =>
                                setEdits((prev) => ({
                                  ...prev,
                                  [apt.id]: { ...row, maint: Number(e.target.value) },
                                }))
                              }
                            />
                          </td>
                          <td>
                            <select
                              value={row.status}
                              onChange={(e) =>
                                setEdits((prev) => ({
                                  ...prev,
                                  [apt.id]: { ...row, status: e.target.value as Apartment['status'] },
                                }))
                              }
                            >
                              <option value="disponible">disponible</option>
                              <option value="reservado">reservado</option>
                              <option value="vendido">vendido</option>
                            </select>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              disabled={savingId === apt.id}
                              onClick={() => handleSaveApartment(apt.id)}
                            >
                              <Save size={14} /> {savingId === apt.id ? 'Guardando...' : 'Guardar'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ) : (
            <section className="panel">
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Proyecto / Unidad</th>
                      <th>Cliente</th>
                      <th>Contacto</th>
                      <th>Modalidad</th>
                      <th>Fecha Programada</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inquiries.map((inq) => (
                      <tr key={inq.id}>
                        <td>#{inq.id}</td>
                        <td>{inq.building_name} — <strong>{inq.unit_code}</strong></td>
                        <td>{inq.buyer_name}</td>
                        <td>{inq.buyer_email}</td>
                        <td>
                          <span className={`pill ${inq.request_type === 'reserva_temporal' ? 'pill-amber' : ''}`}>
                            {inq.request_type === 'reserva_temporal' ? 'Separación' : 'Visita guiada'}
                          </span>
                        </td>
                        <td>
                          {inq.visit_date}{' '}
                          {inq.visit_time_slot
                            ? `(${inq.visit_time_slot})`
                            : inq.reservation_days
                              ? `(${inq.reservation_days} días)`
                              : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
