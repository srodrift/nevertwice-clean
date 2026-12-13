import "./globals.css";
export const metadata = { title: "NeverTwice · Silent Night Edition", description: "Fix today. Sleep tonight." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><main className="wrap">
    <nav><span className="brand">NeverTwice<small>Silent Night Edition</small></span>
      <span className="links"><a href="/">Service monitor</a><a href="/immunity">Holiday Readiness Report</a></span></nav>
    {children}
    <footer>Fix today. Sleep tonight. · All data is synthetic. Results are produced by real test runs at build time.</footer>
  </main></body></html>;
}
