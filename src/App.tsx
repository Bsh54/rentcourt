import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Landing from "./components/Landing";
import Analyzing from "./components/Analyzing";
import Report from "./components/Report";
import LiveAnalyzing from "./components/LiveAnalyzing";
import LiveReport from "./components/LiveReport";
import { convexClient } from "./lib/convexClient";
import { staticReportData } from "./lib/reportData";
import { api } from "../convex/_generated/api";

type Screen = "landing" | "analyzing" | "report";

export default function App() {
  const [screen, setScreen] = useState<Screen>("landing");
  const [leaseId, setLeaseId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [screen]);

  /** "See a sample report" → seed the NYC sample lease in Convex and run the real pipeline. */
  const startSample = async () => {
    if (!convexClient) {
      setLeaseId(null);
      setScreen("analyzing");
      return;
    }
    try {
      const id: any = await convexClient.mutation(api.leases.startSample, {});
      setLeaseId(id);
      setScreen("analyzing");
    } catch (err) {
      console.error("startSample failed", err);
      setLeaseId(null);
      setScreen("analyzing");
    }
  };

  /** "Upload your lease" → open the file picker. */
  const startUpload = () => {
    if (!convexClient) {
      setLeaseId(null);
      setScreen("analyzing");
      return;
    }
    fileRef.current?.click();
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !convexClient) return;
    try {
      const id: any = await convexClient.mutation(api.leases.create, {
        filename: file.name,
        city: "new-york",
      });
      const uploadUrl: any = await convexClient.mutation(api.leases.generateUploadUrl, {});
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type || "application/pdf" },
        body: file,
      });
      const { storageId } = await res.json();
      await convexClient.mutation(api.leases.attachFile, {
        leaseId: id,
        fileId: storageId,
      });
      setLeaseId(id);
      setScreen("analyzing");
    } catch (err) {
      console.error("upload failed", err);
      setLeaseId(null);
      setScreen("analyzing");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <input
        ref={fileRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={onFile}
      />

      <Header
        showNav={screen === "landing"}
        onHome={() => setScreen("landing")}
        onStart={startUpload}
        onReport={screen === "landing" ? startSample : undefined}
      />

      {screen === "landing" && <Landing onStart={startUpload} onSample={startSample} />}

      {screen === "analyzing" &&
        (convexClient && leaseId ? (
          <LiveAnalyzing leaseId={leaseId} onDone={() => setScreen("report")} />
        ) : (
          <Analyzing onDone={() => setScreen("report")} />
        ))}

      {screen === "report" &&
        (convexClient && leaseId ? (
          <LiveReport leaseId={leaseId} onRestart={() => setScreen("landing")} />
        ) : (
          <Report data={staticReportData()} onRestart={() => setScreen("landing")} />
        ))}

      <Footer />
    </div>
  );
}
