import { useState, FormEvent } from 'react';
import { X, Calendar, Clock } from 'lucide-react';
import { Apartment } from '../types';

interface InquiryModalProps {
  apartment: Apartment;
  onClose: () => void;
  onSuccess: (info: { id: number; requestType: 'visita' | 'reserva_temporal'; visitDate: string; reservationDays?: number | null }) => void;
}

export function InquiryModal({ apartment, onClose, onSuccess }: InquiryModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [requestType, setRequestType] = useState<'visita' | 'reserva_temporal'>(
    apartment.status === 'disponible' ? 'visita' : 'visita'
  );
  const [visitDate, setVisitDate] = useState(today);
  const [visitTimeSlot, setVisitTimeSlot] = useState('11:00 - 13:00');
  const [reservationDays, setReservationDays] = useState(7);
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [financingType, setFinancingType] = useState('credito_hipotecario');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apartmentId: apartment.id,
          buyerName,
          buyerEmail,
          buyerPhone,
          financingType,
          requestType,
          visitDate,
          visitTimeSlot: requestType === 'visita' ? visitTimeSlot : null,
          reservationDays: requestType === 'reserva_temporal' ? reservationDays : null,
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'No se pudo registrar la gestión');
      }
      onSuccess({
        id: json.data.id,
        requestType,
        visitDate,
        reservationDays: requestType === 'reserva_temporal' ? reservationDays : null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h3>Gestión de Visita / Reserva</h3>
            <p className="muted">
              Unidad <strong>{apartment.unit_code}</strong> — {apartment.tower}, Piso {apartment.floor} ({apartment.building_name})
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="inquiry-form">
          <div className="request-type-tabs">
            <button
              type="button"
              className={`tab-btn ${requestType === 'visita' ? 'active' : ''}`}
              onClick={() => setRequestType('visita')}
            >
              Agendar Visita por Día
            </button>
            <button
              type="button"
              className={`tab-btn ${requestType === 'reserva_temporal' ? 'active' : ''}`}
              disabled={apartment.status !== 'disponible'}
              onClick={() => setRequestType('reserva_temporal')}
            >
              Separación Temporal
            </button>
          </div>

          <div className="form-row-2">
            <label>
              <span><Calendar size={13} /> {requestType === 'visita' ? 'Día de visita' : 'Fecha de inicio'}</span>
              <input
                type="date"
                required
                min={today}
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
              />
            </label>

            {requestType === 'visita' ? (
              <label>
                <span><Clock size={13} /> Horario preferido</span>
                <select value={visitTimeSlot} onChange={(e) => setVisitTimeSlot(e.target.value)}>
                  <option value="09:00 - 11:00">09:00 - 11:00</option>
                  <option value="11:00 - 13:00">11:00 - 13:00</option>
                  <option value="15:00 - 17:00">15:00 - 17:00</option>
                  <option value="17:00 - 19:00">17:00 - 19:00</option>
                </select>
              </label>
            ) : (
              <label>
                <span>Vigencia de separación</span>
                <select
                  value={reservationDays}
                  onChange={(e) => setReservationDays(Number(e.target.value))}
                >
                  <option value={3}>3 días calendario</option>
                  <option value={7}>7 días calendario</option>
                  <option value={15}>15 días calendario</option>
                </select>
              </label>
            )}
          </div>

          <label>
            Nombre completo
            <input
              type="text"
              required
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Ej. María Fernanda López"
            />
          </label>

          <div className="form-row-2">
            <label>
              Correo electrónico
              <input
                type="email"
                required
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                placeholder="correo@ejemplo.com"
              />
            </label>

            <label>
              Teléfono / WhatsApp
              <input
                type="tel"
                required
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="+51 999 888 777"
              />
            </label>
          </div>

          <label>
            Modalidad de financiamiento
            <select value={financingType} onChange={(e) => setFinancingType(e.target.value)}>
              <option value="credito_hipotecario">Crédito Hipotecario</option>
              <option value="contado">Pago al Contado</option>
              <option value="leasing">Leasing Inmobiliario</option>
            </select>
          </label>

          <label>
            Comentarios adicionales (opcional)
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Consultas sobre acabados, cochera o crédito..."
            />
          </label>

          {error && <p className="error-banner">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting
                ? 'Registrando...'
                : requestType === 'reserva_temporal'
                  ? `Confirmar Reserva (${reservationDays} días)`
                  : 'Confirmar Visita'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
