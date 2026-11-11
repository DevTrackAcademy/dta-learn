import { z } from "zod";
import { getViewer } from "@/lib/auth";
import { startSubscription } from "@/lib/billing/service";
import { HttpError, assertSameOrigin, handle, readJson } from "@/lib/http";

const bodySchema = z.object({ interval: z.enum(["month", "year"]).default("month") });

/** Create a Razorpay Subscription on the monthly or yearly plan and return the Checkout options. */
export async function POST(request: Request) {
  return handle(async () => {
    assertSameOrigin(request);
    const viewer = await getViewer();
    if (!viewer) throw new HttpError(401, "Sign in required");
    const { interval } = await readJson(request, bodySchema);
    return Response.json(await startSubscription(viewer, interval));
  });
}
