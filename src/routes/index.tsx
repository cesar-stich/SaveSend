import { createFileRoute, useRouter } from "@tanstack/react-router";
import { ArrowLeftRight, Home, Send, User, LockKeyhole } from "lucide-react";
import { getWalletAccess, lockWallet, unlockWallet } from "@/lib/gate.functions";
import { PasswordForm } from "@/components/belo/PasswordForm";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { CardLuxScreen } from "@/components/belo/CardLuxScreen";
import { DashboardScreen } from "@/components/belo/DashboardScreen";
import { OnboardingScreen } from "@/components/belo/OnboardingScreen";
import { ProfileScreen } from "@/components/belo/ProfileScreen";
import { GuruChat } from "@/components/belo/GuruChat";
import { QrPayScreen } from "@/components/belo/QrPayScreen";
import { StatsScreen } from "@/components/belo/StatsScreen";
import { ContactsScreen } from "@/components/belo/ContactsScreen";
import { SwapScreen } from "@/components/belo/SwapScreen";
import { TransferScreen } from "@/components/belo/TransferScreen";
import { ParticleField } from "@/components/belo/ParticleField";
import { TUTORIAL_SEEN_KEY, TutorialTour } from "@/components/belo/TutorialTour";
import { WalletProvider, useWallet, type WalletView } from "@/lib/wallet-store";

export const Route = createFileRoute("/")({
  loader: () => getWalletAccess(),
  head: () => ({
    meta: [
      { title: "SafeSend AI — Tu pasaporte financiero" },
      {
        name: "description",
        content: "Billetera digital multimoneda interactiva para freelancers y trabajadores remotos.",
      },
      { property: "og:title", content: "SafeSend AI — Tu pasaporte financiero" },
      {
        property: "og:description",
        content: "Billetera digital multimoneda interactiva para freelancers y trabajadores remotos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const IDLE_LOGOUT_MS = 15 * 60 * 1000;
const LOGOUT_REASON_KEY = "safesend-logout-reason";

const NAV_ITEMS: { view: WalletView; label: string; icon: typeof Home }[] = [
  { view: "home", label: "Inicio", icon: Home },
  { view: "swap", label: "Cambiar", icon: ArrowLeftRight },
  { view: "transfer", label: "Transferir", icon: Send },
  { view: "profile", label: "Perfil", icon: User },
];

function WalletShell() {
  const { hasOnboarded, hydrated, completeOnboarding } = useWallet();
  const [currentView, setCurrentView] = useState<WalletView>("onboarding");

  useEffect(() => {
    if (hydrated && hasOnboarded && currentView === "onboarding") {
      setCurrentView("home");
    }
  }, [hydrated, hasOnboarded, currentView]);

  // Navigation is instant: each screen already plays its own fade-in animation.
  const navigateTo = (nextView: WalletView) => {
    if (nextView === currentView) return;
    setCurrentView(nextView);
  };

  const handleStart = () => {
    completeOnboarding();
    navigateTo("home");
  };

  // Tutorial: opens by itself the first time the user reaches Inicio, and again from the "?" button.
  const [tutorialOpen, setTutorialOpen] = useState(false);
  useEffect(() => {
    if (!hydrated || currentView !== "home") return;
    try {
      if (!window.localStorage.getItem(TUTORIAL_SEEN_KEY)) setTutorialOpen(true);
    } catch {
      // Storage unavailable: just don't auto-open.
    }
  }, [hydrated, currentView]);
  const closeTutorial = () => {
    setTutorialOpen(false);
    try {
      window.localStorage.setItem(TUTORIAL_SEEN_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  };

  // Logout: clears the server session; also triggered after 15 minutes without activity.
  const router = useRouter();
  const logout = async (reason?: string) => {
    try {
      if (reason) window.sessionStorage.setItem(LOGOUT_REASON_KEY, reason);
    } catch { /* ignore */ }
    try {
      await lockWallet();
    } finally {
      void router.invalidate();
    }
  };
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        void logout("Cerramos tu sesión por 15 minutos sin uso. Ingresa tu clave para continuar.");
      }, IDLE_LOGOUT_MS);
    };
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((name) => window.addEventListener(name, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, reset));
    };
    // logout only depends on the stable router
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showNav = currentView !== "onboarding" && currentView !== "transfer";

  return (
    <div className="app-canvas flex min-h-screen w-full justify-center">
      <main className="app-canvas relative min-h-screen w-full max-w-[480px] md:border-x md:border-border">
        {currentView === "onboarding" ? (
          <OnboardingScreen onStart={handleStart} />
        ) : (
          <>
            {currentView === "home" && <DashboardScreen onNavigate={navigateTo} onStartTutorial={() => setTutorialOpen(true)} />}
            {currentView === "transfer" && <TransferScreen onBack={() => navigateTo("home")} />}
            {currentView === "swap" && <SwapScreen onBack={() => navigateTo("home")} />}
            {currentView === "card" && <CardLuxScreen onBack={() => navigateTo("profile")} />}
            {currentView === "qr" && <QrPayScreen onBack={() => navigateTo("home")} />}
            {currentView === "stats" && <StatsScreen onBack={() => navigateTo("home")} />}
            {currentView === "contacts" && <ContactsScreen onBack={() => navigateTo("profile")} />}
            {currentView === "profile" && <ProfileScreen onOpenCard={() => navigateTo("card")} onReplayOnboarding={() => navigateTo("onboarding")} onOpenContacts={() => navigateTo("contacts")} onLogout={() => { void logout("Cerraste tu sesión. Ingresa tu clave para volver."); }} />}
          </>
        )}

        {/* Keep Guru mounted (hidden) on Transfer so the conversation survives the visit. */}
        {currentView !== "onboarding" && (
          <div hidden={!showNav}>
            <GuruChat />
          </div>
        )}

        {showNav && (
          <nav
            aria-label="Navegación principal"
            className="glass-card fixed bottom-3 left-1/2 z-40 w-[calc(100%-24px)] max-w-[456px] -translate-x-1/2 rounded-[26px] bg-card/90 px-2 py-2 backdrop-blur-xl"
          >
            <div className="grid grid-cols-4 gap-1">
              {NAV_ITEMS.map(({ view, label, icon: Icon }) => {
                const active =
                   currentView === view || (view === "home" && (currentView === "qr" || currentView === "stats")) || (view === "profile" && (currentView === "card" || currentView === "contacts"));
                return (
                  <Button
                    variant="ghost"
                    key={view}
                    type="button"
                    onClick={() => navigateTo(view)}
                    aria-current={active ? "page" : undefined}
                    className={`h-auto flex flex-col items-center gap-1 rounded-[18px] px-0 py-2.5 text-[10px] font-semibold ${
                      active ? "soft-inset bg-accent/60 text-primary" : "text-muted-foreground hover:-translate-y-0.5 hover:bg-accent/35 hover:text-foreground"
                    }`}
                  >
                    <Icon className={`h-5 w-5 transition-transform duration-300 ${active ? "scale-110" : ""}`} strokeWidth={active ? 2 : 1.6} />
                    <span>{label}</span>
                  </Button>
                );
              })}
            </div>
          </nav>
        )}

        {tutorialOpen && currentView === "home" && <TutorialTour onClose={closeTutorial} />}
      </main>
    </div>
  );
}

/** Explains why the user is back on the lock screen (manual logout or inactivity). */
function LogoutNotice() {
  const [reason, setReason] = useState<string | null>(null);
  useEffect(() => {
    try {
      setReason(window.sessionStorage.getItem(LOGOUT_REASON_KEY));
      window.sessionStorage.removeItem(LOGOUT_REASON_KEY);
    } catch { /* ignore */ }
  }, []);
  if (!reason) return null;
  return <p role="status" className="soft-inset mt-4 rounded-2xl px-4 py-3 text-xs font-medium text-primary">{reason}</p>;
}

function Index() {
  const { unlocked } = Route.useLoaderData();
  const router = useRouter();
  if (!unlocked) {
    return (
      <main className="app-canvas relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center overflow-hidden px-7 py-6">
        <ParticleField />
        <div className="relative mb-6">
          <span className="relative mb-5 inline-flex">
            <img src="/logo.png" alt="SafeSend AI" width={72} height={72} className="size-18 object-contain drop-shadow-md" />
            <span className="glass-card absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full text-primary"><LockKeyhole className="size-3.5" /></span>
          </span>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Acceso seguro</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em]">Bienvenido de nuevo</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Ingresa tu clave para entrar a tu billetera.</p>
          <LogoutNotice />
        </div>
        <div className="relative"><PasswordForm
          verify={(password) => unlockWallet({ data: { password } })}
          onSuccess={() => { void router.invalidate(); }}
          // Shown on purpose: this is a demo with simulated data, so judges and testers can get in.
          hint={<>(Demo: la clave es <b className="font-bold tracking-[0.2em] text-primary">0000</b>)</>}
        /></div>
      </main>
    );
  }
  return (
    <WalletProvider>
      <WalletShell />
    </WalletProvider>
  );
}
