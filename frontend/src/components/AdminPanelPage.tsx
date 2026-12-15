import { useEffect, useState, FormEvent } from 'react';
import { ArrowLeft, Lock, LogOut, Save, ShieldCheck } from 'lucide-react';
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
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [inquiries, setInquiries] = useState<AdminInquiryItem[]>([]);
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [edits, setEdits] = useState<Record<number, { price: number; maint: number; status: Apartment['status'] }>>({});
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
      .catch((err) => setLoginError(err instanceof Error ? err.message : 'Error cargando datos'));
  }, [token]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setLoginError(null);
    try {
      const jwt = await adminLogin(username, password);
      setToken(jwt);
      setPassword('');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveApartment(aptId: number) {
    if (!token || !edits[aptId]) return;
    setFeedback(null);
    try {
      const updated = await updateAdminApartment(token, aptId, {
        price_usd: edits[aptId].price,
        maintenance_fee_usd: edits[aptId].maint,
        status: edits[aptId].status,
      });
      setApartments((prev) => prev.map((a) => (a.id === aptId ? { ...a, ...updated } : a)));
      onDataUpdated();
      setFeedback(`Departamento ${updated.unit_code} actualizado correctamente.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Error al guardar');
    }
  }

  return (
    <main className="detail-page-shell">
      <div className="detail-page-topbar">
        <button type="button" className="btn-back" onClick={onBack}>
          <ArrowLeft size={16} /> Volver al portal público
        </button>
        {token && (
          <button type="button" className="btn-secondary" onClick={() => setToken(null)}>
            <LogOut size={15} /> Cerrar sesión Admin
          </button>
        )}
      </div>

      {!token ? (
        <section className="panel admin-login-card">
          <div className="panel-header">
            <div>
              <span className="eyebrow">Acceso Restringido • JWT HS256</span>
              <h2>Panel de Administración InmoGeo</h2>
            </div>
            <Lock size={22} />
          </div>
          <form onSubmit={handleLogin} className="inquiry-form">
            <label>
              Usuario administrador
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </label>
            <label>
              Contraseña
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Contraseña de administrador"
              />
            </label>
            {loginError && <p className="error-banner">{loginError}</p>}
            <button type="submit" className="btn-primary full-width" disabled={loading}>
              <ShieldCheck size={16} /> {loading ? 'Validando...' : 'Iniciar Sesión Admin'}
            </button>
          </form>
        </section>
      ) : (
        <div className="admin-sections">
          {feedback && <div className="inline-success-banner">{feedback}</div>}

          <section className="panel">
            <div className="panel-header">
              <h2>Gestión de Departamentos (Editar Precio / Mantenimiento / Estado)</h2>
              <span className="badge">{apartments.length} unidades</span>
            </div>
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
                  {apartments.map((apt) => {
                    const row = edits[apt.id] || {
                      price: apt.price_usd,
                      maint: apt.maintenance_fee_usd,
                      status: apt.status,
                    };
                    return (
                      <tr key={apt.id}>
                        <td>{apt.building_name}</td>
                        <td><strong>{apt.unit_code}</strong> (Piso {apt.floor})</td>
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
                            onClick={() => handleSaveApartment(apt.id)}
                          >
                            <Save size={14} /> Guardar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2>Solicitudes de Visita y Reserva (PII Enmascarado)</h2>
              <span className="badge">{inquiries.length} registros</span>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Proyecto / Unidad</th>
                    <th>Comprador</th>
                    <th>Correo (PII)</th>
                    <th>Gestión</th>
                    <th>Fecha / Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {inquiries.map((inq) => (
                    <tr key={inq.id}>
                      <td>#{inq.id}</td>
                      <td>{inq.building_name} — <strong>{inq.unit_code}</strong></td>
                      <td>{inq.buyer_name}</td>
                      <td>{inq.buyer_email}</td>
                      <td>{inq.request_type}</td>
                      <td>
                        {inq.visit_date}{' '}
                        {inq.visit_time_slot ? `(${inq.visit_time_slot})` : inq.reservation_days ? `(${inq.reservation_days} días)` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
