import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HeroScene } from './components/HeroScene';
import { ProblemScene } from './components/ProblemScene';
import ArchitectureScene from './components/ArchitectureScene';
import { PrivacyScene } from './components/PrivacyScene';
import { FinalCTAScene } from './components/FinalCTAScene';
import { LazyScene } from './components/LazyScene';

/**
 * Landing Page — Assembles all 7 scenes
 *
 * Phase 2 (complete): HeroScene
 * Phase 3 (complete): ProblemScene, SolutionScene, HowItWorksScene
 * Phase 4 (complete): DashboardScene, PricingScene, FinalCTAScene
 * Phase 5 (complete): LazyScene wrappers, id="main-content"
 */

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        {/* Scene 1: Hero — Phase 2 (above fold, no lazy loading) */}
        <HeroScene />

        {/* Scene 2: The Problem — Phase 3 */}
        <LazyScene id="problem">
          <ProblemScene />
        </LazyScene>

        {/* Scene 3 & 4: Architecture Pipeline */}
        <LazyScene id="architecture">
          <ArchitectureScene />
        </LazyScene>

        {/* Scene 5: Your Privacy (BYOK) — Phase 4 */}
        <LazyScene id="privacy">
          <PrivacyScene />
        </LazyScene>

        {/* Scene 6: Final CTA — Phase 4 */}
        <LazyScene id="join-waitlist">
          <FinalCTAScene />
        </LazyScene>
      </main>
      <Footer />
    </>
  );
}
