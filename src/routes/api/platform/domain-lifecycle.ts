import { createFileRoute } from "@tanstack/react-router";
import { domainLifecycleHandlers } from "@/lib/white-label/domain-lifecycle-runtime.server";
export const Route = createFileRoute("/api/platform/domain-lifecycle")({
  server: {
    handlers: {
      GET: ({ request }) => domainLifecycleHandlers.GET(request),
      POST: ({ request }) => domainLifecycleHandlers.POST(request),
    },
  },
});
