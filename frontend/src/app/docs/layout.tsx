import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Documentation | ClientHunter Pro',
  description: 'Technical documentation, configuration references, and quickstart guides for ClientHunter Pro.',
};

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground relative select-text">
      {/* Cybersecurity-styled terminal/grid overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(hsl(220_10%_20%/_0.04)_1px,transparent_1px),linear-gradient(90deg,hsl(220_10%_20%/_0.04)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />
      
      {/* Subtle ambient glow to evoke cyberpunk console */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[300px] h-[300px] bg-accent/3 rounded-full blur-[100px] pointer-events-none" />
      
      <div className="relative z-10 w-full min-h-screen flex flex-col">
        {children}
      </div>
    </div>
  );
}
