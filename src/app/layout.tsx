import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Providers from "@/components/Providers";

export const metadata: Metadata = {
  title: {
    default: "Trok — Échangez ce que vous avez contre ce que vous voulez",
    template: "%s · Trok"
  },
  description:
    "Trok est la plateforme de troc qui vous permet d'échanger vos objets sans argent. Publiez, trouvez, proposez, échangez.",
  openGraph: {
    title: "Trok — Le troc, simplement.",
    description: "Donnez une seconde vie à vos objets. Échangez sans argent, en toute confiance.",
    type: "website"
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <Providers>
          <Navbar />
          <main className="min-h-screen">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
