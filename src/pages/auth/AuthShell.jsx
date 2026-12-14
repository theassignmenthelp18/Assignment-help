import { FaCheckCircle } from 'react-icons/fa';

const PERKS = ['Track every order in real time', 'Chat with your writer', 'Download free samples', 'Wallet credits and member offers'];

// Two-column frame shared by the login, register and password pages.
export default function AuthShell({ title, subtitle, children }) {
  return (
    <section className="auth-page">
      <div className="container auth-inner">
        <div className="auth-aside">
          <h2>Your student account</h2>
          <ul className="check-list light">
            {PERKS.map((p) => (
              <li key={p}>
                <FaCheckCircle aria-hidden="true" /> {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="auth-card">
          <h1>{title}</h1>
          {subtitle && <p className="muted">{subtitle}</p>}
          {children}
        </div>
      </div>
    </section>
  );
}
