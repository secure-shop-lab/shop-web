// Liveness for Kubernetes: the Next.js server is running. It does not call
// the API, so an API outage does not restart the web pods.
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ status: 'ok' });
}
