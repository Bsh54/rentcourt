import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Landing from "./components/Landing";
import Examples from "./components/Examples";
import Intake from "./components/Intake";
import Analyzing from "./components/Analyzing";
import Report from "./components/Report";
import LiveAnalyzing from "./components/LiveAnalyzing";
import LiveReport from "./components/LiveReport";
import { convexClient } from "./lib/convexClient";
import { staticReportData } from "./lib/reportData";
import { api } from "../convex/_generated/api";

type Screen = "landing" | "examples" | "intake" | "analyzing" | "report";

type AuthUser = {
  userId: string;
  email?: string | null;
  name?: string | null;
};

const STORAGE_KEY = "rentcourt_user";

function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.userId === "string") return parsed as AuthUser;
  } catch {
    // ignore corrupted local state
  }
  return null;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("landing");
  const [leaseId, setLeaseId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [user, setUser] = useState<AuthUser | null>(readStoredUser);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const callbackHandled = useRef(false);

  /** AuthKit redirects back here with ?code=... → exchange it for a Convex user. */
  useEffect(() => {
    if (!convexClient) return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    if (!code || callbackHandled.current) return;
    callbackHandled.current = true;

    (async () => {
      setAuthBusy(true);
      try {
        const res: any = await convexClient.action(api.workos.completeLogin, { code });
        if (res?.ok && res.userId) {
          const next: AuthUser = { userId: res.userId, email: res.email, name: res.name };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          setUser(next);
        } else {
          setAuthError(res?.reason ?? "Sign in failed");
        }
      } catch (err) {
        console.error("completeLogin failed", err);
        setAuthError("Sign in failed");
      } finally {
        setAuthBusy(false);
        window.history.replaceState({}, "", window.location.pathname);
      }
    })();
  }, []);

  /** Drop a stored user that no longer exists in this deployment. */
  useEffect(() => {
    if (!convexClient || !user) return;
    let live = true;
    convexClient
      .query(api.users.get, { userId: user.userId as any })
      .then((row: any) => {
        if (live && !row) {
          localStorage.removeItem(STORAGE_KEY);
          setUser(null);
        }
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [user]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [screen]);

  const signIn = async () => {
    if (!convexClient) return;
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res: any = await convexClient.action(api.workos.getAuthorizationUrl, {
        redirectUri: window.location.origin + "/",
      });
      if (res?.ok && res.url) {
        window.location.href = res.url;
      } else {
        setAuthError(res?.reason ?? "Sign in unavailable");
        setAuthBusy(false);
      }
    } catch (err) {
      console.error("getAuthorizationUrl failed", err);
      setAuthError("Sign in unavailable");
      setAuthBusy(false);
    }
  };

  const signOut = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setAuthError(null);
  };

  /** "See a sample report" → seed the NYC sample lease, then go to the voice-note intake. */
  const startSample = async () => {
    if (!convexClient) {
      setLeaseId(null);
      setScreen("analyzing");
      return;
    }
    try {
      const id: any = await convexClient.mutation(
        api.leases.createSample,
        user ? { userId: user.userId as any } : {},
      );
      await convexClient.mutation(api.leases.beginAnalysis, { leaseId: id });
      setLeaseId(id);
      setScreen("analyzing");
    } catch (err) {
      console.error("createSample failed", err);
      setLeaseId(null);
      setScreen("analyzing");
    }
  };

  /** Gallery: analyze one of the hosted real example leases. */
  const startExample = async (file: string, title: string) => {
    if (!convexClient) {
      setLeaseId(null);
      setScreen("analyzing");
      return;
    }
    try {
      const res = await fetch((import.meta.env.BASE_URL || "/") + file);
      const blob = await res.blob();
      const id: any = await convexClient.mutation(api.leases.create, {
        filename: `${title}.pdf`,
        city: "new-york",
        ...(user ? { userId: user.userId as any } : {}),
      });
      const uploadUrl: any = await convexClient.mutation(api.leases.generateUploadUrl, {});
      const up = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": "application/pdf" },
        body: blob,
      });
      const { storageId } = await up.json();
      await convexClient.mutation(api.leases.attachFile, { leaseId: id, fileId: storageId });
      await convexClient.mutation(api.leases.beginAnalysis, { leaseId: id });
      setLeaseId(id);
      setScreen("analyzing");
    } catch (err) {
      console.error("startExample failed", err);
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
        ...(user ? { userId: user.userId as any } : {}),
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
      setScreen("intake");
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
        user={user}
        onSignIn={convexClient ? signIn : undefined}
        onSignOut={signOut}
        authBusy={authBusy}
      />

      {authError && (
        <div className="border-b-4 border-retro-black bg-retro-yellow px-4 py-2 text-center font-retro text-[18px] uppercase tracking-wider text-retro-black">
          {authError}
        </div>
      )}

      {screen === "landing" && (
        <Landing onStart={startUpload} onSample={() => setScreen("examples")} />
      )}

      {screen === "examples" && (
        <Examples
          onUse={startExample}
          onSample={startSample}
          onHome={() => setScreen("landing")}
        />
      )}

      {screen === "intake" && convexClient && leaseId && (
        <Intake leaseId={leaseId} onStart={() => setScreen("analyzing")} />
      )}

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
