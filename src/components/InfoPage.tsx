import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { BUSINESS } from '@/lib/business';

// Shared layout for About / Contact / policy pages.
export default function InfoPage({
  title,
  intro,
  showUpdated = true,
  children,
}: {
  title: string;
  intro?: string;
  showUpdated?: boolean;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-beige-50 flex flex-col">
      <Navbar />
      <div className="flex-grow pt-28 pb-16 px-4">
        <article className="container mx-auto max-w-3xl bg-white rounded-2xl border border-beige-200 shadow-sm p-6 md:p-10">
          <h1 className="font-serif text-3xl md:text-4xl text-heading mb-3">{title}</h1>
          {intro && <p className="text-burgundy-700 mb-2">{intro}</p>}
          {showUpdated && <p className="text-xs text-burgundy-500 mb-8">Last updated: {BUSINESS.lastUpdated}</p>}
          <div className="space-y-6 text-burgundy-800 leading-relaxed [&_h2]:font-serif [&_h2]:text-xl [&_h2]:text-heading [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_a]:text-softgold-700 [&_a]:underline">
            {children}
          </div>
        </article>
      </div>
      <Footer />
    </main>
  );
}
