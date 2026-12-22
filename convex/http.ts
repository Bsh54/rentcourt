import { httpRouter } from "convex/server";
import { photon } from "./photon";

/**
 * HTTP routes.
 * POST https://<deployment>.convex.site/photon/webhook — Photon message webhook
 */
const http = httpRouter();
photon.registerRoutes(http);

export default http;
