import "./globals.css";
import { Snow } from "./scene";
export const metadata = {
  title: "NeverTwice · Silent Night Edition",
  description: "Not a creature was stirring. Not even a bug. Fix today. Sleep tonight.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>
    <div className="sky" aria-hidden><div className="moon" /></div>
    <Snow />
    <main className="wrap">
      <nav>
        <a href="/" className="brand">NeverTwice<small>Silent Night Edition</small></a>
        <span className="links"><a href="/mission">Mission Control</a><a href="/#try">Try it</a><a href="/">The story</a><a href="/immunity">Readiness report</a></span>
      </nav>
      {children}
      <footer>
        <span className="tag">Fix today. Sleep tonight.</span>
        <span>Factory Droids · Vercel · synthetic data · every result shown is produced by real test runs at build time</span>
      </footer>
    </main>
  </body></html>;
}
