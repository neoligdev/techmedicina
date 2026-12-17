import { createFileRoute } from "@tanstack/react-router";
import { journeyPolicyHandlers } from "@/lib/admin/journey-policies-runtime.server";
export const Route = createFileRoute("/api/platform/journey-policies")({
  server: {
    handlers: {
      GET: ({ request }) => journeyPolicyHandlers.GET(request),
      POST: ({ request }) => journeyPolicyHandlers.POST(request),
    },
  },
});
