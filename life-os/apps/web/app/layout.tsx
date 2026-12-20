import "./globals.css";
export const metadata = { title: "Life OS — Mihir", description: "Track, manage and do the things of your life. 30-day lock-in edition." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
