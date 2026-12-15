import { useState, FormEvent } from 'react';
import { X } from 'lucide-react';
import { Apartment } from '../types';

interface InquiryModalProps {
  apartment: Apartment;
  onClose: () => void;
  onSuccess: (inquiryId: number) => void;
}

export function InquiryModal({ apartment, onClose, onSuccess }: InquiryModalProps) {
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
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'No se pudo registrar la solicitud');
      }
      onSuccess(json.data.id);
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
            <h3>Solicitar Compra / Reserva</h3>
            <p className="muted">
              Unidad <strong>{apartment.unit_code}</strong> — {apartment.tower}, Piso {apartment.floor} ({apartment.building_name})
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="inquiry-form">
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

          <label>
            Modalidad de financiamiento
            <select value={financingType} onChange={(e) => setFinancingType(e.target.value)}>
              <option value="credito_hipotecario">Crédito Hipotecario</option>
              <option value="contado">Pago al Contado</option>
              <option value="leasing">Leasing Inmobiliario</option>
            </select>
          </label>

          <label>
            Comentarios (opcional)
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Horario preferido para visita o consulta..."
            />
          </label>

          {error && <p className="error-banner">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Enviando...' : 'Enviar Solicitud'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
