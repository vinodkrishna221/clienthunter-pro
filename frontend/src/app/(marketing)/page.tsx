import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HeroScene } from './components/HeroScene';

const scenes = [
  {
    id: 'problem',
    title: 'The Problem',
    subtitle: 'The Feast-or-Famine Cycle',
    phase: 3,
  },
  {
    id: 'features',
    title: 'The Solution',
    subtitle: 'Meet ClientHunter Pro',
    phase: 3,
  },
  {
    id: 'how-it-works',
    title: 'How It Works',
    subtitle: 'Three Steps to Autopilot',
    phase: 3,
  },
  {
    id: 'dashboard',
    title: 'Dashboard Preview',
    subtitle: 'See your pipeline come alive',
    phase: 4,
  },
  {
    id: 'pricing',
    title: 'Pricing',
    subtitle: 'Early access pricing. Invite only.',
    phase: 4,
  },
  {
    id: 'cta',
    title: 'Final CTA',
    subtitle: 'Stop hunting. Start attracting.',
    phase: 4,
  },
];

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        {/* Scene 1: Hero — fully implemented in Phase 2 */}
        <HeroScene />

        {/* Scenes 2–7: Placeholder skeletons for Phase 3+ */}
        {scenes.map((scene, index) => (
          <section
            key={scene.id}
            id={scene.id}
            className="relative flex flex-col items-center justify-center px-6"
            style={{
              minHeight: '100vh',
              borderBottom:
                index < scenes.length - 1 ? '1px solid var(--dm-border-subtle)' : 'none',
            }}
          >
            {/* Scene number indicator */}
            <div
              className="absolute top-8 left-8"
              style={{
                fontFamily: 'var(--dm-font-display)',
                fontSize: 'var(--dm-text-xs)',
                color: 'var(--dm-text-muted)',
                letterSpacing: '0.1em',
                opacity: 0.5,
              }}
            >
              {String(index + 2).padStart(2, '0')} / 07
            </div>

            {/* Scene content placeholder */}
            <div className="text-center" style={{ maxWidth: 640 }}>
              {/* Large translucent scene number */}
              <div
                style={{
                  fontFamily: 'var(--dm-font-display)',
                  fontSize: 'clamp(6rem, 15vw, 12rem)',
                  fontWeight: 800,
                  lineHeight: 1,
                  color: 'var(--dm-text-primary)',
                  opacity: 0.04,
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  pointerEvents: 'none',
                  userSelect: 'none',
                }}
                aria-hidden="true"
              >
                {String(index + 2).padStart(2, '0')}
              </div>

              <h2
                style={{
                  fontFamily: 'var(--dm-font-display)',
                  fontSize: 'var(--dm-text-2xl)',
                  color: 'var(--dm-text-primary)',
                  fontWeight: 700,
                  marginBottom: '1rem',
                }}
              >
                {scene.title}
              </h2>

              <p
                style={{
                  fontFamily: 'var(--dm-font-body)',
                  fontSize: 'var(--dm-text-lg)',
                  color: 'var(--dm-text-muted)',
                  lineHeight: 1.6,
                }}
              >
                {scene.subtitle}
              </p>

              {/* Phase badge */}
              <div
                className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 mt-8"
                style={{
                  border: '1px solid var(--dm-border)',
                  fontFamily: 'var(--dm-font-body)',
                  fontSize: 'var(--dm-text-xs)',
                  color: 'var(--dm-text-muted)',
                }}
              >
                <span
                  className="inline-block w-2 h-2 rounded-full"
                  style={{
                    background: 'var(--dm-accent-sage)',
                    boxShadow: '0 0 8px oklch(0.68 0.06 155 / 0.3)',
                  }}
                />
                Scene {index + 2} — Coming in Phase {scene.phase}
              </div>
            </div>
          </section>
        ))}
      </main>
      <Footer />
    </>
  );
}

