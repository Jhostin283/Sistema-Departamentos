import { Phone, MessageCircle, Briefcase } from 'lucide-react';

interface NavbarProps {
  districtFilter: string;
  onSelectDistrict: (district: string) => void;
  totalAvailable: number;
  onOpenAdmin: () => void;
}

const ZONES = [
  { label: 'Todas las zonas', value: '' },
  { label: 'Rupa-Rupa', value: 'Rupa-Rupa (Tingo María)' },
  { label: 'Castillo Grande', value: 'Castillo Grande' },
  { label: 'Las Palmas', value: 'Mariano Dámaso Beraún' },
];

export function Navbar({ districtFilter, onSelectDistrict, totalAvailable, onOpenAdmin }: NavbarProps) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <div className="brand-logo" aria-hidden="true">
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="36" height="36" rx="10" fill="#0F2942" />
              <path d="M9 27V13L16 9V27H9Z" fill="#14B8A6" />
              <path d="M16 27V15L27 11V27H16Z" fill="#FFFFFF" fillOpacity="0.92" />
              <rect x="19" y="16" width="2.5" height="2.5" rx="0.5" fill="#0F2942" />
              <rect x="23" y="16" width="2.5" height="2.5" rx="0.5" fill="#0F2942" />
              <rect x="19" y="20.5" width="2.5" height="2.5" rx="0.5" fill="#0F2942" />
              <rect x="23" y="20.5" width="2.5" height="2.5" rx="0.5" fill="#0F2942" />
              <circle cx="12.5" cy="14.5" r="2.2" fill="#FFFFFF" />
            </svg>
          </div>
          <div>
            <div className="brand-title-row">
              <h1>InmoGeo</h1>
              <span className="brand-tag">Tingo María</span>
            </div>
            <p>Proyectos inmobiliarios verificados • Huánuco, Perú</p>
          </div>
        </div>

        <nav className="nav-zones" aria-label="Zonas de Tingo María">
          {ZONES.map((z) => (
            <button
              key={z.label}
              type="button"
              className={`nav-zone-btn ${districtFilter === z.value ? 'active' : ''}`}
              onClick={() => onSelectDistrict(z.value)}
            >
              {z.label}
            </button>
          ))}
        </nav>

        <div className="nav-stats">
          <span className="nav-stat-pill accent">{totalAvailable} Disponibles</span>
          <a href="tel:+51962480120" className="nav-contact-btn">
            <Phone size={14} /> +51 962 480 120
          </a>
          <a
            href="https://wa.me/51962480120?text=Hola%20InmoGeo%2C%20deseo%20informaci%C3%B3n%20sobre%20departamentos%20en%20Tingo%20Mar%C3%ADa."
            target="_blank"
            rel="noopener noreferrer"
            className="nav-whatsapp-btn"
          >
            <MessageCircle size={14} /> WhatsApp
          </a>
          <button type="button" className="nav-contact-btn" onClick={onOpenAdmin}>
            <Briefcase size={14} /> Portal Asesores
          </button>
        </div>
      </div>
    </header>
  );
}
