import Link from 'next/link';

const footerLinks = [
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Contact', href: 'mailto:hello@clienthunterpro.com' },
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className="relative border-t"
      style={{
        borderColor: 'var(--dm-border-subtle)',
        background: 'var(--dm-bg)',
      }}
    >
      <div
        className="mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 px-6 lg:px-12 py-8"
        style={{ maxWidth: 'var(--dm-max-width)' }}
      >
        {/* Logo */}
        <div className="flex items-baseline gap-0.5">
          <span
            className="text-sm font-bold tracking-tight"
            style={{
              fontFamily: 'var(--dm-font-display)',
              color: 'var(--dm-text-muted)',
            }}
          >
            ClientHunter
          </span>
          <span
            className="text-sm font-bold tracking-tight"
            style={{
              fontFamily: 'var(--dm-font-display)',
              color: 'var(--dm-accent-coral)',
              opacity: 0.6,
            }}
          >
            Pro
          </span>
        </div>

        {/* Links */}
        <nav aria-label="Footer navigation">
          <ul className="flex items-center gap-6">
            {footerLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="transition-colors duration-200"
                  style={{
                    fontFamily: 'var(--dm-font-body)',
                    fontSize: 'var(--dm-text-xs)',
                    color: 'var(--dm-text-muted)',
                  }}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Copyright */}
        <p
          style={{
            fontFamily: 'var(--dm-font-body)',
            fontSize: 'var(--dm-text-xs)',
            color: 'var(--dm-text-muted)',
            opacity: 0.6,
          }}
        >
          © {currentYear} ClientHunter Pro
        </p>
      </div>
    </footer>
  );
}
