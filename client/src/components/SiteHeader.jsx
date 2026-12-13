import { MdPerson } from "react-icons/md";

export default function SiteHeader({
  pages,
  activePage,
  profileOpen,
  onPageChange,
  onOpenProfile,
}) {
  return (
    <header className="site-header">
      <div className="brand-row">
        {/* Keep the logo, title, and profile button in separate grid columns. */}
        <a className="brand-identity" href="https://www2.lehigh.edu/">
          <img
            className="brand-logo"
            src={`${import.meta.env.BASE_URL}lehigh-logo-white.png`}
            alt="Lehigh University homepage"
          />
        </a>

        <span className="brand-name">Steal Stacks</span>

        <div className="header-actions">
          <button
            type="button"
            className="profile-avatar"
            aria-label="Open profile"
            aria-haspopup="dialog"
            aria-expanded={profileOpen}
            aria-controls={profileOpen ? "profile-drawer" : undefined}
            onClick={onOpenProfile}
          >
            <MdPerson size={24} aria-hidden="true" />
          </button>
        </div>
      </div>

      <nav className="site-nav" aria-label="Main navigation">
        <div className="nav-inner">
          {/* Render each tab and mark the active one for styling and screen readers. */}
          {pages.map((page) => (
            <button
              key={page.id}
              type="button"
              className="nav-button"
              aria-current={activePage === page.id ? "page" : undefined}
              onClick={() => onPageChange(page.id)}
            >
              {page.label}
            </button>
          ))}
        </div>
      </nav>
    </header>
  );
}
