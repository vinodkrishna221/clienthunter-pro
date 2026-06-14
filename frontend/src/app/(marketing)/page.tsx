import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HeroScene } from './components/HeroScene';
import { ProblemScene } from './components/ProblemScene';
import ArchitectureScene from './components/ArchitectureScene';
import { DashboardScene } from './components/DashboardScene';
import { PricingScene } from './components/PricingScene';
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
        <LazyScene>
          <ProblemScene />
        </LazyScene>

        {/* Scene 3 & 4: Architecture Pipeline */}
        <LazyScene>
          <ArchitectureScene />
        </LazyScene>

        {/* Scene 5: Dashboard Preview — Phase 4 */}
        <LazyScene>
          <DashboardScene />
        </LazyScene>

        {/* Scene 6: Pricing Tease — Phase 4 */}
        <LazyScene>
          <PricingScene />
        </LazyScene>

        {/* Scene 7: Final CTA — Phase 4 */}
        <LazyScene>
          <FinalCTAScene />
        </LazyScene>
      </main>
      <Footer />
    </>
  );
}
