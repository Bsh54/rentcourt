// Revyl — verification config for the RentCourt demo flow.
// `npx revyl verify` replays the golden path against the running app.
export default {
  appName: "RentCourt",
  baseUrl: process.env.VERIFY_BASE_URL || "http://localhost:5173",
  flows: [
    {
      name: "sample lease → live report",
      steps: [
        { action: "open", url: "/" },
        { action: "click", text: "See a sample report" },
        { action: "waitFor", text: "Reading your lease" },
        { action: "waitFor", text: "$4,700", timeoutMs: 30000 },
        { action: "assertVisible", text: "Letter to your landlord" },
      ],
    },
    {
      name: "upload → analyzing",
      steps: [
        { action: "open", url: "/" },
        { action: "click", text: "Check my lease" },
      ],
    },
  ],
};
