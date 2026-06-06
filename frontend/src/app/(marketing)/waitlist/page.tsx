import { WaitlistForm } from './WaitlistForm';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

export const metadata = {
  title: 'Join the Waitlist | ClientHunter Pro',
  description: 'Reserve your spot for priority access to our AI lead generation platform.',
};

export default function WaitlistPage() {
  return (
    <div className="dm-scene-dark min-h-screen flex flex-col relative overflow-hidden">
      {/* Background ambient glow */}
      <div 
        className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, oklch(0.75 0.15 75 / 0.05) 0%, transparent 60%)',
          zIndex: 0
        }}
      />
      
      <Navbar />

      <main className="flex-1 flex flex-col justify-center items-center px-4 pt-32 pb-24 z-10">
        <div className="text-center mb-12 max-w-2xl mx-auto dm-fade-in">
          <div className="inline-block px-4 py-1.5 rounded-full border border-[var(--dm-border-subtle)] bg-[oklch(0.15_0.02_65/0.5)] backdrop-blur-md mb-6">
            <span className="text-[var(--dm-text-accent)] text-xs font-bold tracking-widest uppercase">
              Early Access
            </span>
          </div>
          
          <h1 className="text-[var(--dm-text-3xl)] font-bold mb-6 tracking-tight">
            Stop hunting.<br />
            <span className="dm-gradient-text">Start attracting.</span>
          </h1>
          
          <p className="text-[var(--dm-text-lg)] text-[var(--dm-text-muted)] max-w-xl mx-auto">
            ClientHunter Pro discovers, qualifies, and calls leads on autopilot. Join the waitlist to secure your allocation.
          </p>
        </div>

        <WaitlistForm />
      </main>

      <Footer />
    </div>
  );
}
