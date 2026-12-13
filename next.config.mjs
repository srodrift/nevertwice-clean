// Browser-enforced limits: the page (and the playground worker) may only contact this site itself.
const csp = ["connect-src 'self'", "worker-src 'self' blob:", "frame-ancestors 'self'", "object-src 'none'", "base-uri 'self'"].join("; ");
export default {
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "Content-Security-Policy", value: csp }] }];
  },
};
