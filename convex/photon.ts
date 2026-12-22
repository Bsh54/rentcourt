import { PhotonComponent } from "@photon-ai/convex";
import { components, internal } from "./_generated/api";

/**
 * Photon (iMessage) — every message the tenant sends to the RentCourt number
 * becomes a turn, handled by `agent.respond`.
 */
export const photon: PhotonComponent = new PhotonComponent(components.photon, {
  onTurn: internal.agent.respond,
  mode: "immediate",
});
