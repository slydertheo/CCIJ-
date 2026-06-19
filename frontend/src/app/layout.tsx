import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CCIJ – Réservation de salles',
  description: 'Espace de réservation de la salle de conférence du CCIJ',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
