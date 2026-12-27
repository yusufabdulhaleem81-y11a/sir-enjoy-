import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  Activity,
  ArrowUpRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  Camera,
  Check,
  Eye,
  EyeOff,
  FileText,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Plus,
  Search,
  Settings,
  Shield,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { ApiError, apiRequest, jsonBody } from "../api/client";
import { SmartImage } from "../components/ui/SmartImage";

interface AdminIdentity {
  id: string;
  email: string;
  displayName: string;
  role: "owner" | "editor";
}

interface AdminTab {
  id: string;
  label: string;
  icon: typeof LayoutDashboard;
}

const tabs: AdminTab[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "career", label: "Career", icon: BriefcaseBusiness },
  { id: "ventures", label: "Ventures", icon: Building2 },
  { id: "achievements", label: "Achievements", icon: BadgeCheck },
  { id: "publications", label: "Media & publications", icon: FileText },
  { id: "media", label: "Media library", icon: Camera },
  { id: "enquiries", label: "Enquiries", icon: Mail },
  { id: "contact", label: "Contact information", icon: Mail },
  { id: "settings", label: "Website settings", icon: Settings },
  { id: "account", label: "Account & security", icon: Shield },
  { id: "activity", label: "Activity history", icon: Activity },
];

const adminStyles = {
  input: "w-full rounded-lg border border-[#ded8d2] bg-white px-3 py-2.5 text-sm text-[#28221e] outline-none transition focus:border-[#9b7658] focus:ring-2 focus:ring-[#9b7658]/15",
  button: "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#3a2418] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#513523] disabled:cursor-not-allowed disabled:opacity-50",
  secondary: "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#ded8d2] bg-white px-4 py-2 text-sm font-semibold text-[#3a312b] transition hover:bg-[#f7f4f1] disabled:opacity-50",
  label: "mb-1.5 block text-xs font-semibold tracking-wide text-[#514740]",
};

interface ApiNoticeProps {
  error?: string;
  success?: string;
}

function ApiNotice({ error, success }: ApiNoticeProps) {
  const text = error || success;
  if (!text) return null;
  return (
    <p
      role={error ? "alert" : "status"}
      className={`rounded-lg px-3 py-2 text-sm ${error ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}
    >
      {text}
    </p>
  );
}

function Login({ onLogin }: { onLogin: (identity: AdminIdentity) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recovery, setRecovery] = useState(() => new URLSearchParams(window.location.hash.slice(1)).has("reset"));
  const [resetToken, setResetToken] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("reset") ?? "");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await apiRequest<{ admin: AdminIdentity }>("/auth/login", {
        method: "POST",
        body: jsonBody({ email, password }),
      });
      onLogin(response.admin);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  };

  if (recovery) {
    return (
      <PasswordRecovery
        email={email}
        token={resetToken}
        onBack={() => { setResetToken(""); setRecovery(false); }}
      />
    );
  }

  return (
    <main className="grid min-h-svh place-items-center bg-[#f3f0ed] px-4 py-12 text-[#28221e]">
      <div className="w-full max-w-md rounded-2xl border border-[#e1dbd5] bg-white p-8 shadow-[0_24px_70px_rgba(47,32,23,0.12)] sm:p-10">
        <div className="mb-8 grid size-12 place-items-center rounded-xl bg-[#3a2418] font-serif text-lg text-[#e2d4c7]">SE</div>
        <p className="text-xs font-bold tracking-[0.22em] text-[#927253] uppercase">Sir Enjoy</p>
        <h1 className="mt-2 font-serif text-3xl text-[#2b211b]">Admin sign in</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#746a63]">Use your administrator account to manage the portfolio.</p>
        <form className="mt-8 space-y-5" onSubmit={submit}>
          <label className="block">
            <span className={adminStyles.label}>Email address</span>
            <input
              className={adminStyles.input}
              type="email"
              autoComplete="username"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="block">
            <span className={adminStyles.label}>Password</span>
            <input
              className={adminStyles.input}
              type="password"
              autoComplete="current-password"
              required
              maxLength={200}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <button
            type="button"
            className="-mt-3 text-xs font-semibold text-[#816345] hover:text-[#3a2418]"
            onClick={() => setRecovery(true)}
          >
            Forgot password?
          </button>
          <ApiNotice error={error} />
          <button type="submit" className={`${adminStyles.button} w-full`} disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <a href="/" className="mt-6 inline-flex items-center gap-1 text-xs font-semibold text-[#816345] hover:text-[#3a2418]">
          Return to public website <ArrowUpRight aria-hidden="true" size={14} />
        </a>
      </div>
    </main>
  );
}

function PasswordRecovery({
  email,
  token,
  onBack,
}: {
  email: string;
  token: string;
  onBack: () => void;
}) {
  const [address, setAddress] = useState(email);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [completed, setCompleted] = useState(false);
  const isReset = token.length > 0;

  useEffect(() => {
    if (isReset) window.history.replaceState(null, "", window.location.pathname);
  }, [isReset]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (isReset) {
        if (newPassword !== confirmPassword) {
          setError("The passwords do not match.");
          return;
        }
        await apiRequest("/auth/reset-password", {
          method: "POST",
          body: jsonBody({ token, newPassword }),
        });
        setCompleted(true);
        setNotice("Your password has been reset. You can now sign in.");
      } else {
        const response = await apiRequest<{ message: string }>("/auth/forgot-password", {
          method: "POST",
          body: jsonBody({ email: address }),
        });
        setNotice(response.message);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not complete the password reset.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-svh place-items-center bg-[#f3f0ed] px-4 py-12 text-[#28221e]">
      <div className="w-full max-w-md rounded-2xl border border-[#e1dbd5] bg-white p-8 shadow-[0_24px_70px_rgba(47,32,23,0.12)] sm:p-10">
        <div className="mb-8 grid size-12 place-items-center rounded-xl bg-[#3a2418] font-serif text-lg text-[#e2d4c7]">SE</div>
        <p className="text-xs font-bold tracking-[0.22em] text-[#927253] uppercase">Sir Enjoy</p>
        <h1 className="mt-2 font-serif text-3xl text-[#2b211b]">{isReset ? "Set a new password" : "Forgot password"}</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#746a63]">
          {isReset
            ? "Choose a new password for your administrator account."
            : "Enter your administrator email and, if an active account matches, we’ll send a reset link."}
        </p>
        {!completed && (
          <form className="mt-8 space-y-5" onSubmit={submit}>
            {isReset ? (
              <>
                <label className="block">
                  <span className={adminStyles.label}>New password</span>
                  <input className={adminStyles.input} type="password" autoComplete="new-password" minLength={10} maxLength={200} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
                </label>
                <label className="block">
                  <span className={adminStyles.label}>Confirm new password</span>
                  <input className={adminStyles.input} type="password" autoComplete="new-password" minLength={10} maxLength={200} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
                </label>
              </>
            ) : (
              <label className="block">
                <span className={adminStyles.label}>Email address</span>
                <input className={adminStyles.input} type="email" autoComplete="username" maxLength={254} required value={address} onChange={(event) => setAddress(event.target.value)} />
              </label>
            )}
            <ApiNotice error={error} success={notice} />
            <button type="submit" className={`${adminStyles.button} w-full`} disabled={busy}>
              {busy ? "Please wait…" : isReset ? "Reset password" : "Send reset link"}
            </button>
          </form>
        )}
        {completed && <ApiNotice success={notice} />}
        <button type="button" onClick={onBack} className="mt-6 text-xs font-semibold text-[#816345] hover:text-[#3a2418]">
          Back to sign in
        </button>
      </div>
    </main>
  );
}

export default function Admin() {
  const [identity, setIdentity] = useState<AdminIdentity | null>(null);
  const [resetRequested] = useState(() => new URLSearchParams(window.location.hash.slice(1)).has("reset"));
  const [checking, setChecking] = useState(!resetRequested);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    if (resetRequested) return;
    let active = true;
    apiRequest<{ admin: AdminIdentity }>("/auth/me", { signal: AbortSignal.timeout(8000) })
      .then(({ admin }) => {
        if (active) setIdentity(admin);
      })
      .catch((error: unknown) => {
        if (active && !(error instanceof ApiError)) setAuthError("Session check failed. Please sign in again.");
        if (active && error instanceof ApiError && error.status !== 401) {
          setAuthError(error.message);
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [resetRequested]);

  const logout = async () => {
    await apiRequest<{ ok: boolean }>("/auth/logout", { method: "POST" });
    setIdentity(null);
  };

  if (checking) {
    return <main className="grid min-h-svh place-items-center bg-[#f3f0ed] text-sm text-[#514740]">Checking administrator session…</main>;
  }
  if (!identity) {
    return (
      <>
        {authError && <p role="alert" className="bg-red-50 px-4 py-2 text-center text-sm text-red-800">{authError}</p>}
        <Login onLogin={setIdentity} />
      </>
    );
  }
  return <AdminDashboard identity={identity} onLogout={logout} />;
}

function AdminDashboard({ identity, onLogout }: { identity: AdminIdentity; onLogout: () => Promise<void> }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [unread, setUnread] = useState(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const active = tabs.find((tab) => tab.id === activeTab) ?? tabs[0];

  const refreshUnread = async () => {
    try {
      const { counts } = await apiRequest<{ counts: { unreadEnquiries: number } }>("/admin/overview");
      setUnread(counts.unreadEnquiries);
    } catch (reason) {
      setLogoutError(reason instanceof Error ? reason.message : "Could not refresh enquiry notifications.");
    }
  };

  useEffect(() => {
    void refreshUnread();
    const timer = window.setInterval(() => void refreshUnread(), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const chooseTab = (tab: string) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-svh bg-[#f5f3f0] text-[#28221e]">
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-[#e4ded8] bg-white px-4 sm:px-7">
        <a href="/" className="flex items-center gap-3" aria-label="Sir Enjoy public website">
          <span className="grid size-9 place-items-center rounded-lg bg-[#3a2418] font-serif text-sm text-[#e2d4c7]">SE</span>
          <span className="hidden text-sm font-bold tracking-[0.16em] text-[#352921] sm:block">SIR ENJOY <span className="font-normal tracking-normal text-[#8d8177]">/ CMS</span></span>
        </a>
        <div className="flex items-center gap-3">
          <a href="/" target="_blank" rel="noreferrer" className="hidden items-center gap-1 text-xs font-semibold text-[#776b61] hover:text-[#3a2418] sm:inline-flex">
            View website <ArrowUpRight aria-hidden="true" size={13} />
          </a>
          <span className="hidden text-sm text-[#62574f] md:inline">{identity.displayName}</span>
          <button
            type="button"
            className={adminStyles.secondary}
            onClick={() => void onLogout().catch((error: unknown) => setLogoutError(error instanceof Error ? error.message : "Sign out failed."))}
          >
            <LogOut aria-hidden="true" size={15} /> <span className="hidden sm:inline">Sign out</span>
          </button>
          <button
            type="button"
            className={`${adminStyles.secondary} lg:hidden`}
            aria-expanded={mobileNavOpen}
            aria-controls="admin-navigation"
            aria-label={mobileNavOpen ? "Close admin navigation" : "Open admin navigation"}
            onClick={() => setMobileNavOpen((open) => !open)}
          >
            {mobileNavOpen ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </header>
      {logoutError && <div className="px-4 pt-3 sm:px-7"><ApiNotice error={logoutError} /></div>}

      <div className="mx-auto flex max-w-[1600px]">
        <aside
          id="admin-navigation"
          className={`${mobileNavOpen ? "block" : "hidden"} fixed inset-x-0 top-16 z-20 max-h-[calc(100svh-4rem)] overflow-y-auto border-b border-[#e4ded8] bg-white p-3 lg:sticky lg:top-16 lg:block lg:h-[calc(100svh-4rem)] lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0 lg:p-5`}
        >
          <p className="mb-3 px-3 pt-2 text-[10px] font-bold tracking-[0.2em] text-[#9a8d82] uppercase">Workspace</p>
          <nav aria-label="Admin" className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => chooseTab(tab.id)}
                  aria-current={activeTab === tab.id ? "page" : undefined}
                  className={`flex min-h-10 items-center justify-between gap-3 rounded-lg px-3 text-left text-sm transition ${
                    activeTab === tab.id ? "bg-[#eee8e2] font-semibold text-[#3a2418]" : "text-[#62574f] hover:bg-[#f7f5f3]"
                  }`}
                >
                  <span className="flex items-center gap-3"><Icon aria-hidden="true" size={16} />{tab.label}</span>
                  {tab.id === "enquiries" && unread > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-[#9a6042] px-1.5 py-0.5 text-[10px] font-bold text-white">{unread}</span>}
                </button>
              );
            })}
          </nav>
          <div className="mt-8 hidden rounded-xl border border-[#e9e1d9] bg-[#faf8f6] p-4 text-xs leading-relaxed text-[#81766d] lg:block">
            Portfolio changes are saved to the site database. Drafts remain private until published.
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-7 lg:p-10">
          <div className="mb-7">
            <p className="text-[10px] font-bold tracking-[0.2em] text-[#9a7656] uppercase">Portfolio management</p>
            <h1 className="mt-1 font-serif text-3xl text-[#30241d] sm:text-4xl">{active.label}</h1>
          </div>
          {activeTab === "overview" && <Overview onOpen={chooseTab} />}
          {["career", "ventures", "achievements", "publications"].includes(activeTab) && (
            <CollectionManager key={activeTab} collection={activeTab as CollectionKey} />
          )}
          {activeTab === "profile" && <SingleEditor kind="profile" />}
          {activeTab === "contact" && <SingleEditor kind="contact" />}
          {activeTab === "settings" && <WebsiteSettings />}
          {activeTab === "enquiries" && <Enquiries onUnread={setUnread} />}
          {activeTab === "media" && <MediaLibrary />}
          {activeTab === "account" && <AccountSettings identity={identity} />}
          {activeTab === "activity" && <ActivityHistory />}
        </main>
      </div>
    </div>
  );
}

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-[#e7e1dc] bg-white p-5 shadow-sm sm:p-6 ${className}`}>{children}</section>;
}

function Overview({ onOpen }: { onOpen: (tab: string) => void }) {
  const [counts, setCounts] = useState<Record<string, number | string | null> | null>(null);
  const [activity, setActivity] = useState<Record<string, unknown>[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      apiRequest<{ counts: Record<string, number | string | null> }>("/admin/overview"),
      apiRequest<{ items: Record<string, unknown>[] }>("/admin/activity?limit=8"),
    ])
      .then(([overview, recent]) => {
        setCounts(overview.counts);
        setActivity(recent.items);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load the dashboard."));
  }, []);

  const cards = [
    { key: "unreadEnquiries", label: "Unread enquiries", tab: "enquiries" },
    { key: "newEnquiries7d", label: "Enquiries this week", tab: "enquiries" },
    { key: "publishedItems", label: "Published items", tab: "career" },
    { key: "draftItems", label: "Unpublished items", tab: "career" },
    { key: "mediaAssets", label: "Media assets", tab: "media" },
    { key: "totalEnquiries", label: "Total enquiries", tab: "enquiries" },
  ];

  return (
    <div className="space-y-6">
      <ApiNotice error={error} />
      {!counts && !error && <Loading />}
      {counts && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <button type="button" key={card.key} onClick={() => onOpen(card.tab)} className="rounded-xl border border-[#e7e1dc] bg-white p-5 text-left shadow-sm transition hover:border-[#b49a83]">
              <span className="text-xs font-semibold text-[#786d64]">{card.label}</span>
              <span className="mt-2 block font-serif text-3xl text-[#3a2418]">{counts[card.key] ?? 0}</span>
            </button>
          ))}
        </div>
      )}
      <Panel>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-serif text-xl">Recent activity</h2>
          <button type="button" onClick={() => onOpen("activity")} className="text-xs font-bold text-[#866346] hover:text-[#3a2418]">View history</button>
        </div>
        {activity.length === 0 && counts && <EmptyState>No recent admin activity yet.</EmptyState>}
        <ul className="mt-4 divide-y divide-[#eee9e5]">
          {activity.map((item, index) => (
            <li key={`${String(item.id ?? index)}`} className="py-3">
              <p className="text-sm text-[#423831]">{String(item.summary ?? "Activity")}</p>
              <p className="mt-1 text-xs text-[#8b8178]">{String(item.adminName ?? "System")} · {formatDate(item.createdAt)}</p>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function Loading() {
  return <p role="status" className="py-8 text-sm text-[#786d64]">Loading…</p>;
}

function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-[#ddd5ce] px-5 py-8 text-center text-sm text-[#81766d]">{children}</p>;
}

function formatDate(value: unknown): string {
  if (typeof value !== "string" && !(value instanceof Date)) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
}

type CollectionKey = "career" | "ventures" | "achievements" | "publications";
type FieldKind = "text" | "textarea" | "lines" | "number" | "select" | "media" | "checkbox" | "repeater";

interface RepeaterFieldSpec {
  key: string;
  label: string;
  kind: "text" | "textarea" | "select" | "checkbox";
  options?: string[];
}

interface FieldSpec {
  key: string;
  label: string;
  kind: FieldKind;
  options?: string[];
  itemFields?: RepeaterFieldSpec[];
}

const collectionFields: Record<CollectionKey, FieldSpec[]> = {
  career: [
    { key: "period", label: "Period", kind: "text" },
    { key: "role", label: "Role", kind: "text" },
    { key: "organisation", label: "Organisation", kind: "text" },
    { key: "summary", label: "Summary", kind: "textarea" },
    { key: "highlights", label: "Highlights (one per line, up to 8)", kind: "lines" },
    { key: "imageMediaId", label: "Image from media library", kind: "media" },
    { key: "imageUrl", label: "Image URL (optional)", kind: "text" },
    { key: "imageAlt", label: "Image description", kind: "text" },
    { key: "sortOrder", label: "Display order", kind: "number" },
  ],
  ventures: [
    { key: "name", label: "Business or initiative", kind: "text" },
    { key: "sector", label: "Sector", kind: "text" },
    { key: "role", label: "Role", kind: "text" },
    { key: "description", label: "Description", kind: "textarea" },
    { key: "website", label: "Website URL (optional)", kind: "text" },
    { key: "imageMediaId", label: "Image from media library", kind: "media" },
    { key: "imageUrl", label: "Image URL (optional)", kind: "text" },
    { key: "imageAlt", label: "Image description", kind: "text" },
    { key: "sortOrder", label: "Display order", kind: "number" },
  ],
  achievements: [
    { key: "title", label: "Title", kind: "text" },
    { key: "organisation", label: "Organisation", kind: "text" },
    { key: "period", label: "Year or period", kind: "text" },
    { key: "category", label: "Category", kind: "select", options: ["Award", "Certification", "Milestone", "Recognition"] },
    { key: "description", label: "Description", kind: "textarea" },
    { key: "imageMediaId", label: "Image from media library", kind: "media" },
    { key: "imageUrl", label: "Image URL (optional)", kind: "text" },
    { key: "imageAlt", label: "Image description", kind: "text" },
    { key: "sortOrder", label: "Display order", kind: "number" },
  ],
  publications: [
    { key: "title", label: "Title", kind: "text" },
    { key: "outlet", label: "Publication or outlet", kind: "text" },
    { key: "dateLabel", label: "Date label", kind: "text" },
    { key: "category", label: "Category", kind: "select", options: ["Interview", "Article", "Podcast", "Speaking", "Press"] },
    { key: "description", label: "Description", kind: "textarea" },
    { key: "url", label: "Link (optional)", kind: "text" },
    { key: "isFeatured", label: "Feature on the public site", kind: "checkbox" },
    { key: "imageMediaId", label: "Image from media library", kind: "media" },
    { key: "imageUrl", label: "Image URL (optional)", kind: "text" },
    { key: "imageAlt", label: "Image description", kind: "text" },
    { key: "sortOrder", label: "Display order", kind: "number" },
  ],
};

function emptyCollectionData(collection: CollectionKey): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const field of collectionFields[collection]) {
    if (field.kind === "checkbox") values[field.key] = false;
    else if (field.kind === "number") values[field.key] = 0;
    else if (field.kind === "media") values[field.key] = null;
    else if (field.kind === "select") values[field.key] = field.options?.[0] ?? "";
    else if (field.kind === "lines" || field.kind === "repeater") values[field.key] = [];
    else values[field.key] = "";
  }
  return values;
}

function recordTitle(collection: CollectionKey, item: Record<string, unknown>): string {
  const key = collection === "career" ? "role" : collection === "ventures" ? "name" : "title";
  return typeof item[key] === "string" && item[key] ? String(item[key]) : "Untitled item";
}

function CollectionManager({ collection }: { collection: CollectionKey }) {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorData, setEditorData] = useState<Record<string, unknown> | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [media, setMedia] = useState<Record<string, unknown>[]>([]);

  const load = useCallback(async () => {
    setError("");
    try {
      const [list, library] = await Promise.all([
        apiRequest<{ items: Record<string, unknown>[] }>(`/admin/content/${collection}?q=${encodeURIComponent(search)}&status=${status}&limit=100`),
        apiRequest<{ items: Record<string, unknown>[] }>("/admin/media?limit=100"),
      ]);
      setItems(list.items);
      setMedia(library.items);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load content.");
    }
  }, [collection, search, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const beginEdit = (item?: Record<string, unknown>) => {
    setError("");
    setNotice("");
    if (!item) {
      setEditingId(null);
      setEditorData(emptyCollectionData(collection));
      return;
    }
    const draft = item.draftData && typeof item.draftData === "object"
      ? item.draftData as Record<string, unknown>
      : item;
    const initial: Record<string, unknown> = {};
    for (const field of collectionFields[collection]) initial[field.key] = draft[field.key] ?? emptyCollectionData(collection)[field.key];
    setEditingId(String(item.id));
    setEditorData(initial);
  };

  const save = async (publish: boolean) => {
    if (!editorData) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = decodeFields(collectionFields[collection], editorData);
      if (editingId) {
        await apiRequest(`/admin/content/${collection}/${editingId}`, {
          method: "PUT",
          body: jsonBody({ data, publish }),
        });
      } else {
        await apiRequest(`/admin/content/${collection}`, {
          method: "POST",
          body: jsonBody({ data, published: publish }),
        });
      }
      setEditorData(null);
      setNotice(publish ? "Changes published to the public site." : "Draft saved. It is not visible publicly.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save this item.");
    } finally {
      setBusy(false);
    }
  };

  const togglePublished = async (item: Record<string, unknown>) => {
    const id = String(item.id);
    const published = item.isPublished === true;
    try {
      await apiRequest(`/admin/content/${collection}/${id}/publish`, {
        method: "POST",
        body: jsonBody({ published: !published }),
      });
      setNotice(published ? "Item unpublished." : "Draft published.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not change publication status.");
    }
  };

  const remove = async (item: Record<string, unknown>) => {
    if (!window.confirm(`Permanently delete "${recordTitle(collection, item)}"?`)) return;
    try {
      await apiRequest(`/admin/content/${collection}/${String(item.id)}`, { method: "DELETE" });
      setNotice("Item deleted.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete the item.");
    }
  };

  return (
    <div className="space-y-5">
      <ApiNotice error={error} success={notice} />
      <Panel>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block flex-1 sm:max-w-sm">
            <Search aria-hidden="true" className="absolute top-1/2 left-3 -translate-y-1/2 text-[#92877e]" size={16} />
            <input className={`${adminStyles.input} pl-9`} placeholder="Search records" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <div className="flex gap-2">
            <select className={adminStyles.input} aria-label="Filter by publication status" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
            </select>
            <button type="button" className={adminStyles.button} onClick={() => beginEdit()}>
              <Plus aria-hidden="true" size={16} /> Add new
            </button>
          </div>
        </div>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-left text-sm">
            <thead className="border-b border-[#ece7e2] text-xs text-[#786d64]">
              <tr><th className="px-3 py-3 font-semibold">Title</th><th className="px-3 py-3 font-semibold">Status</th><th className="px-3 py-3 font-semibold">Updated</th><th className="px-3 py-3 text-right font-semibold">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-[#f0ece8]">
              {items.map((item) => (
                <tr key={String(item.id)}>
                  <td className="px-3 py-3 font-semibold text-[#41372f]">{recordTitle(collection, item)}</td>
                  <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${item.isPublished ? "bg-emerald-50 text-emerald-800" : "bg-[#f3eee9] text-[#71645a]"}`}>{item.isPublished ? "Published" : "Draft"}</span></td>
                  <td className="px-3 py-3 text-xs text-[#81766d]">{formatDate(item.updatedAt)}</td>
                  <td className="px-3 py-3">
                    <div className="flex justify-end gap-2">
                      <button type="button" className={adminStyles.secondary} onClick={() => beginEdit(item)}>Edit</button>
                      <button type="button" className={adminStyles.secondary} onClick={() => void togglePublished(item)}>{item.isPublished ? "Unpublish" : "Publish"}</button>
                      <button type="button" className="grid size-10 place-items-center rounded-lg text-red-700 hover:bg-red-50" aria-label={`Delete ${recordTitle(collection, item)}`} onClick={() => void remove(item)}><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 && <EmptyState>No records match this view.</EmptyState>}
        </div>
      </Panel>

      {editorData && (
        <Panel>
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-serif text-2xl">{editingId ? "Edit item" : "Create item"}</h2>
            <button type="button" className={adminStyles.secondary} onClick={() => setEditorData(null)}><X size={15} /> Close</button>
          </div>
          <RecordForm
            fields={collectionFields[collection]}
            values={editorData}
            media={media}
            onChange={(key, value) => setEditorData((current) => current ? { ...current, [key]: value } : current)}
          />
          <ApiNotice error={error} />
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" className={adminStyles.secondary} onClick={() => setPreviewOpen(true)}>Preview</button>
            <button type="button" className={adminStyles.secondary} disabled={busy} onClick={() => void save(false)}>Save draft</button>
            <button type="button" className={adminStyles.button} disabled={busy} onClick={() => void save(true)}>{busy ? "Saving…" : "Publish changes"}</button>
          </div>
          {previewOpen && <Preview title="Content preview" value={decodeFields(collectionFields[collection], editorData)} onClose={() => setPreviewOpen(false)} />}
        </Panel>
      )}
    </div>
  );
}

function RecordForm({
  fields,
  values,
  media,
  onChange,
}: {
  fields: FieldSpec[];
  values: Record<string, unknown>;
  media: Record<string, unknown>[];
  onChange: (key: string, value: unknown) => void;
}) {
  return (
    <div className="mt-5 grid gap-4 md:grid-cols-2">
      {fields.map((field) => {
        const entries = arrayValue(values[field.key]);
        if (field.kind === "repeater") {
          return (
          <fieldset key={field.key} className="rounded-lg border border-[#e9e3de] p-4 md:col-span-2">
          <legend className="px-1 text-xs font-semibold tracking-wide text-[#514740]">{field.label}</legend>
          <div className="space-y-4">
            {entries.map((entry, index) => {
              const row = entry !== null && typeof entry === "object" ? entry as Record<string, unknown> : {};
              return (
                <div key={`${field.key}-${index}`} className="rounded-lg bg-[#faf8f6] p-3">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-bold text-[#776b61]">Entry {index + 1}</p>
                    <button
                      type="button"
                      className="text-xs font-semibold text-red-700 hover:underline"
                      onClick={() => onChange(field.key, entries.filter((_, itemIndex) => itemIndex !== index))}
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {field.itemFields?.map((itemField) => (
                      <label key={itemField.key} className="block">
                        <span className={adminStyles.label}>{itemField.label}</span>
                        {itemField.kind === "checkbox" ? (
                          <span className="flex items-center gap-2 text-sm"><input type="checkbox" checked={row[itemField.key] === true} onChange={(event) => onChange(field.key, replaceRepeaterEntry(entries, index, { ...row, [itemField.key]: event.target.checked }))} /> Enabled</span>
                        ) : itemField.kind === "select" ? (
                          <select className={adminStyles.input} value={String(row[itemField.key] ?? "")} onChange={(event) => onChange(field.key, replaceRepeaterEntry(entries, index, { ...row, [itemField.key]: event.target.value }))}>
                            {itemField.options?.map((option) => <option key={option} value={option}>{option}</option>)}
                          </select>
                        ) : itemField.kind === "textarea" ? (
                          <textarea className={`${adminStyles.input} min-h-20`} value={String(row[itemField.key] ?? "")} onChange={(event) => onChange(field.key, replaceRepeaterEntry(entries, index, { ...row, [itemField.key]: event.target.value }))} />
                        ) : (
                          <input className={adminStyles.input} value={String(row[itemField.key] ?? "")} onChange={(event) => onChange(field.key, replaceRepeaterEntry(entries, index, { ...row, [itemField.key]: event.target.value }))} />
                        )}
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            className={`${adminStyles.secondary} mt-3`}
            onClick={() => onChange(field.key, [...entries, emptyRepeaterEntry(field)])}
          >
            <Plus size={14} /> Add entry
          </button>
          </fieldset>
          );
        }
        return (
        <label key={field.key} className={`block ${field.kind === "textarea" || field.kind === "lines" ? "md:col-span-2" : ""}`}>
          <span className={adminStyles.label}>{field.label}</span>
          {field.kind === "checkbox" ? (
            <span className="flex items-center gap-2 text-sm text-[#514740]">
              <input type="checkbox" checked={values[field.key] === true} onChange={(event) => onChange(field.key, event.target.checked)} />
              Enabled
            </span>
          ) : field.kind === "select" ? (
            <select className={adminStyles.input} value={String(values[field.key] ?? "")} onChange={(event) => onChange(field.key, event.target.value)}>
              {field.options?.map((option) => <option key={option}>{option}</option>)}
            </select>
          ) : field.kind === "media" ? (
            <>
            <select className={adminStyles.input} value={String(values[field.key] ?? "")} onChange={(event) => onChange(field.key, event.target.value || null)}>
              <option value="">No library image (use URL if provided)</option>
              {media.map((asset) => <option key={String(asset.id)} value={String(asset.id)}>{String(asset.altText || asset.publicId || asset.id)}</option>)}
            </select>
            {media.filter((asset) => asset.id === values[field.key]).map((asset) => (
              <img key={String(asset.id)} src={String(asset.url)} alt={String(asset.altText || "Selected image")} className="mt-2 h-36 max-w-full rounded-lg object-contain" />
            ))}
            </>
          ) : field.kind === "textarea" || field.kind === "lines" ? (
            <textarea
              className={`${adminStyles.input} min-h-28 resize-y`}
              value={formatFieldValue(field.kind, values[field.key])}
              onChange={(event) => onChange(field.key, event.target.value)}
              spellCheck
            />
          ) : (
            <input className={adminStyles.input} type={field.kind === "number" ? "number" : "text"} min={field.kind === "number" ? 0 : undefined} value={String(values[field.key] ?? "")} onChange={(event) => onChange(field.key, field.kind === "number" ? event.target.value : event.target.value)} />
          )}
        </label>
        );
      })}
    </div>
  );
}

function formatFieldValue(kind: FieldKind, value: unknown): string {
  if (kind === "lines") return Array.isArray(value) ? value.join("\n") : String(value ?? "");
  return String(value ?? "");
}

function decodeFields(fields: FieldSpec[], values: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const field of fields) {
    const value = values[field.key];
    if (field.kind === "lines") {
      result[field.key] = String(value ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    } else if (field.kind === "repeater") {
      result[field.key] = Array.isArray(value) ? value : [];
    } else if (field.kind === "number") {
      result[field.key] = Number(value) || 0;
    } else if (field.kind === "media") {
      result[field.key] = value || null;
    } else {
      result[field.key] = value;
    }
  }
  return result;
}

function replaceRepeaterEntry(value: unknown, index: number, entry: Record<string, unknown>): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.map((current, currentIndex) => currentIndex === index ? entry : current as Record<string, unknown>);
}

function arrayValue(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function emptyRepeaterEntry(field: FieldSpec): Record<string, unknown> {
  return Object.fromEntries((field.itemFields ?? []).map((item) => [
    item.key,
    item.kind === "checkbox" ? false : item.kind === "select" ? item.options?.[0] ?? "" : "",
  ]));
}

function SingleEditor({ kind }: { kind: "profile" | "contact" }) {
  const fields = useMemo<FieldSpec[]>(() => kind === "profile" ? [
    { key: "name", label: "Name", kind: "text" },
    { key: "wordmark", label: "Wordmark", kind: "text" },
    { key: "role", label: "Professional title", kind: "text" },
    { key: "heroHeadline", label: "Home headline (two lines)", kind: "lines" },
    { key: "heroIntro", label: "Home introduction", kind: "textarea" },
    { key: "heroTraits", label: "Home themes (one per line)", kind: "lines" },
    { key: "heroImageMediaId", label: "Home image from media library", kind: "media" },
    { key: "heroImageUrl", label: "Home image URL", kind: "text" },
    { key: "heroImageAlt", label: "Home image description", kind: "text" },
    { key: "aboutHeading", label: "About heading (two lines)", kind: "lines" },
    { key: "aboutIntro", label: "Biography paragraphs (one per line)", kind: "lines" },
    { key: "philosophy", label: "Leadership philosophy", kind: "textarea" },
    { key: "values", label: "Professional values", kind: "repeater", itemFields: [
      { key: "title", label: "Value", kind: "text" },
      { key: "description", label: "Description", kind: "textarea" },
    ] },
    { key: "approach", label: "Leadership approach", kind: "repeater", itemFields: [
      { key: "step", label: "Step number", kind: "text" },
      { key: "title", label: "Step title", kind: "text" },
      { key: "description", label: "Description", kind: "textarea" },
    ] },
    { key: "portraitMediaId", label: "About image from media library", kind: "media" },
    { key: "portraitUrl", label: "About image URL", kind: "text" },
    { key: "portraitAlt", label: "About image description", kind: "text" },
  ] : [
    { key: "heading", label: "Contact heading (two lines)", kind: "lines" },
    { key: "invitation", label: "Invitation", kind: "textarea" },
    { key: "email", label: "Email address", kind: "text" },
    { key: "emailSubject", label: "Email subject line", kind: "text" },
    { key: "note", label: "Contact note", kind: "textarea" },
    { key: "socials", label: "Social links", kind: "repeater", itemFields: [
      { key: "label", label: "Platform name", kind: "text" },
      { key: "href", label: "Profile URL", kind: "text" },
      { key: "icon", label: "Icon", kind: "select", options: ["linkedin", "x", "facebook", "instagram", "youtube"] },
      { key: "placeholder", label: "Is this a placeholder link?", kind: "checkbox" },
    ] },
  ], [kind]);
  const [values, setValues] = useState<Record<string, unknown> | null>(null);
  const [media, setMedia] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const [response, library] = await Promise.all([
        apiRequest<{ record: { data: Record<string, unknown>; draftData: Record<string, unknown> | null } | null }>(`/admin/site/${kind}`),
        apiRequest<{ items: Record<string, unknown>[] }>("/admin/media?limit=100"),
      ]);
      const source = response.record?.draftData ?? response.record?.data ?? {};
      const initial: Record<string, unknown> = {};
      for (const field of fields) initial[field.key] = source[field.key] ?? (field.kind === "lines" || field.kind === "repeater" ? [] : field.kind === "media" ? null : "");
      setValues(initial);
      setMedia(library.items);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load this record.");
    } finally {
      setLoading(false);
    }
  }, [fields, kind]);

  useEffect(() => { void load(); }, [load]);

  const save = async () => {
    if (!values) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/admin/site/${kind}`, { method: "PUT", body: jsonBody({ data: decodeFields(fields, values), publish: false }) });
      setNotice("Draft saved. It is private until published.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the draft.");
    } finally {
      setBusy(false);
    }
  };

  const publish = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/admin/site/${kind}/publish`, { method: "POST", body: jsonBody({}) });
      setNotice("Published changes are now live on the public website.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not publish this record.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <p className="mb-5 text-sm text-[#786d64]">
        Update this information, save a private draft, preview it, then publish when ready.
      </p>
      <ApiNotice error={error} success={notice} />
      {loading && <Loading />}
      {values && (
        <>
          <RecordForm fields={fields} values={values} media={media} onChange={(key, value) => setValues((current) => current ? { ...current, [key]: value } : current)} />
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" className={adminStyles.secondary} onClick={() => setPreviewOpen(true)}>Preview</button>
            <button type="button" className={adminStyles.secondary} disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Save draft"}</button>
            <button type="button" className={adminStyles.button} disabled={busy} onClick={() => void publish()}>Publish saved draft</button>
          </div>
          {previewOpen && <Preview title={`${kind === "profile" ? "Profile" : "Contact"} preview`} value={decodeFields(fields, values)} onClose={() => setPreviewOpen(false)} />}
        </>
      )}
    </Panel>
  );
}

function Preview({ title, value, onClose }: { title: string; value: unknown; onClose: () => void }) {
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const record = value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const headline = stringList(record.heroHeadline ?? record.heading ?? record.aboutHeading);
  const primaryTitle = String(record.name ?? record.title ?? record.role ?? headline.join(" ") ?? title);
  const imageUrl = record.heroImageUrl ?? record.portraitUrl ?? record.imageUrl;
  const imageAlt = String(record.heroImageAlt ?? record.portraitAlt ?? record.imageAlt ?? "");
  const description = String(record.heroIntro ?? record.invitation ?? record.summary ?? record.description ?? "");
  const paragraphs = stringList(record.aboutIntro);
  const highlights = stringList(record.highlights ?? record.heroTraits);
  const repeaterEntries = ["values", "approach", "socials"]
    .flatMap((key) => Array.isArray(record[key]) ? record[key].map((entry) => ({ key, entry })) : []);
  onCloseRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
      if (event.key === "Tab") {
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
        );
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="preview-title" className="max-h-[85svh] w-full max-w-2xl overflow-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="preview-title" className="font-serif text-2xl">{title}</h2>
          <button ref={closeRef} type="button" className={adminStyles.secondary} onClick={onClose}><X size={15} /> Close</button>
        </div>
        <div className="mt-5 overflow-hidden rounded-xl border border-[#e7e1dc] bg-[#211711] text-[#eee4da]">
          {typeof imageUrl === "string" && imageUrl && (
            <SmartImage src={imageUrl} alt={imageAlt} className="aspect-[16/7] w-full object-cover" />
          )}
          <div className="p-6 sm:p-8">
            {headline.length > 0 && <p className="text-xs font-bold tracking-[0.2em] text-[#c2a17e] uppercase">{headline.join(" ")}</p>}
            <h3 className="mt-2 font-serif text-3xl">{primaryTitle}</h3>
            <p className="mt-2 text-sm text-[#d8c8b9]">
              {[record.period, record.organisation, record.sector, record.outlet, record.email]
                .filter((item): item is string => typeof item === "string" && item.length > 0)
                .join(" · ")}
            </p>
            {description && <p className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-[#e2d7cd]">{description}</p>}
            {paragraphs.map((paragraph, index) => <p key={`paragraph-${index}`} className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-[#e2d7cd]">{paragraph}</p>)}
            {typeof record.philosophy === "string" && <blockquote className="mt-6 border-l-2 border-[#a88462] pl-4 font-serif text-lg italic">{record.philosophy}</blockquote>}
            {highlights.length > 0 && (
              <ul className="mt-5 list-inside list-disc space-y-2 text-sm text-[#e2d7cd]">
                {highlights.map((entry, index) => <li key={`highlight-${index}`}>{entry}</li>)}
              </ul>
            )}
            {repeaterEntries.map(({ key, entry }, index) => {
              const row = entry !== null && typeof entry === "object" ? entry as Record<string, unknown> : {};
              return (
                <article key={`${key}-${index}`} className="mt-4 rounded-lg border border-white/10 bg-white/5 p-4">
                  <p className="font-serif text-lg">{String(row.title ?? row.label ?? row.step ?? "")}</p>
                  {typeof row.description === "string" && <p className="mt-2 text-sm leading-relaxed text-[#d8c8b9]">{row.description}</p>}
                  {typeof row.href === "string" && <p className="mt-2 break-all text-xs text-[#c2a17e]">{row.href}</p>}
                </article>
              );
            })}
          </div>
        </div>
        <p className="mt-3 text-xs text-[#81766d]">This preview is private and does not publish changes.</p>
      </section>
    </div>
  );
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

const defaultSettings = {
  seoTitle: "Sir Enjoy | Executive Portfolio",
  seoDescription: "The professional portfolio of Sir Enjoy.",
  sections: { home: true, about: true, career: true, ventures: true, achievements: true, media: true, contact: true, footer: true },
  demoBannerEnabled: false,
  demoBannerText: "",
};

function WebsiteSettings() {
  const [settings, setSettings] = useState(defaultSettings);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiRequest<{ settings: { data: typeof defaultSettings } | null }>("/admin/settings")
      .then(({ settings: saved }) => {
        if (saved?.data) {
          setSettings({
            ...defaultSettings,
            ...saved.data,
            sections: { ...defaultSettings.sections, ...saved.data.sections },
          });
        }
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load settings."));
  }, []);

  const save = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiRequest("/admin/settings", { method: "PUT", body: jsonBody(settings) });
      setNotice("Website settings saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save settings.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <p className="mb-5 text-sm text-[#786d64]">Manage search metadata, an optional site notice and which public sections are visible.</p>
      <div className="space-y-5">
        <label className="block"><span className={adminStyles.label}>SEO title</span><input className={adminStyles.input} value={settings.seoTitle} onChange={(event) => setSettings({ ...settings, seoTitle: event.target.value })} /></label>
        <label className="block"><span className={adminStyles.label}>SEO description</span><textarea className={`${adminStyles.input} min-h-24`} value={settings.seoDescription} onChange={(event) => setSettings({ ...settings, seoDescription: event.target.value })} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.demoBannerEnabled} onChange={(event) => setSettings({ ...settings, demoBannerEnabled: event.target.checked })} /> Show site notice</label>
        <label className="block"><span className={adminStyles.label}>Site notice text</span><input className={adminStyles.input} value={settings.demoBannerText} onChange={(event) => setSettings({ ...settings, demoBannerText: event.target.value })} /></label>
        <fieldset><legend className={`${adminStyles.label} mb-3`}>Public sections</legend><div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(settings.sections).map(([key, enabled]) => (
            <label key={key} className="flex items-center gap-2 rounded-lg border border-[#eee9e5] px-3 py-2 text-sm capitalize">
              <input type="checkbox" checked={enabled} onChange={(event) => setSettings({ ...settings, sections: { ...settings.sections, [key]: event.target.checked } })} /> {key}
            </label>
          ))}
        </div></fieldset>
      </div>
      <ApiNotice error={error} success={notice} />
      <button type="button" className={`${adminStyles.button} mt-6`} disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Save website settings"}</button>
    </Panel>
  );
}

type EnquiryStatus = "new" | "read" | "in_progress" | "responded" | "completed" | "archived";
const enquiryStatuses: EnquiryStatus[] = ["new", "read", "in_progress", "responded", "completed", "archived"];
const statusLabels: Record<EnquiryStatus, string> = {
  new: "New",
  read: "Read",
  in_progress: "In progress",
  responded: "Responded",
  completed: "Completed",
  archived: "Archived",
};

function Enquiries({ onUnread }: { onUnread: (count: number) => void }) {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [selected, setSelected] = useState<Record<string, unknown> | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [read, setRead] = useState("all");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const result = await apiRequest<{ items: Record<string, unknown>[]; unread: number }>(
        `/admin/enquiries?q=${encodeURIComponent(query)}&status=${status}&read=${read}&limit=100`,
      );
      setItems(result.items);
      onUnread(result.unread);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load enquiries.");
    }
  }, [onUnread, query, read, status]);

  useEffect(() => { void load(); }, [load]);

  const openEnquiry = useCallback(async (id: string) => {
    setError("");
    try {
      const result = await apiRequest<{ enquiry: Record<string, unknown> }>(`/admin/enquiries/${id}`);
      setSelected(result.enquiry);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not open this enquiry.");
    }
  }, []);

  const updateStatus = async (newStatus: EnquiryStatus) => {
    if (!selected) return;
    try {
      const result = await apiRequest<{ enquiry: Record<string, unknown> }>(`/admin/enquiries/${String(selected.id)}/status`, {
        method: "PATCH",
        body: jsonBody({ status: newStatus }),
      });
      setSelected(result.enquiry);
      setNotice(`Enquiry status updated to ${statusLabels[newStatus]}.`);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update enquiry status.");
    }
  };

  const toggleRead = async () => {
    if (!selected) return;
    try {
      const result = await apiRequest<{ enquiry: Record<string, unknown> }>(`/admin/enquiries/${String(selected.id)}/read`, {
        method: "PATCH",
        body: jsonBody({ read: !selected.readAt }),
      });
      setSelected(result.enquiry);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update read status.");
    }
  };

  const addNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || !note.trim()) return;
    try {
      await apiRequest(`/admin/enquiries/${String(selected.id)}/notes`, { method: "POST", body: jsonBody({ body: note }) });
      setNote("");
      await openEnquiry(String(selected.id));
      setNotice("Private note added.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not add the note.");
    }
  };

  const remove = async () => {
    if (!selected || !window.confirm("Permanently delete this enquiry?")) return;
    try {
      await apiRequest(`/admin/enquiries/${String(selected.id)}`, { method: "DELETE" });
      setSelected(null);
      setNotice("Enquiry deleted.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete the enquiry.");
    }
  };

  return (
    <div className="space-y-5">
      <ApiNotice error={error} success={notice} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]">
        <Panel>
          <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
            <label className="relative"><span className="sr-only">Search enquiries</span><Search className="absolute top-1/2 left-3 -translate-y-1/2 text-[#92877e]" size={16} /><input className={`${adminStyles.input} pl-9`} placeholder="Search people or subject" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
            <select className={adminStyles.input} aria-label="Filter by enquiry status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option>{enquiryStatuses.map((item) => <option key={item} value={item}>{statusLabels[item]}</option>)}</select>
            <select className={adminStyles.input} aria-label="Filter by read status" value={read} onChange={(event) => setRead(event.target.value)}><option value="all">Read and unread</option><option value="unread">Unread</option><option value="read">Read</option></select>
          </div>
          <ul className="mt-4 divide-y divide-[#eee9e5]">
            {items.map((item) => (
              <li key={String(item.id)}>
                <button type="button" onClick={() => void openEnquiry(String(item.id))} className={`w-full rounded-lg px-3 py-3 text-left hover:bg-[#faf8f6] ${selected?.id === item.id ? "bg-[#f3eee9]" : ""}`}>
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-[#41372f]">{String(item.fullName)}</span>
                    <span className="shrink-0 text-[10px] text-[#8b8178]">{formatDate(item.createdAt)}</span>
                  </span>
                  <span className="mt-1 block truncate text-xs text-[#746a63]">{String(item.subject)}</span>
                  <span className="mt-2 flex items-center justify-between">
                    <span className="text-[10px] text-[#92877e]">{String(item.email)}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${item.readAt ? "bg-[#f1eeeb] text-[#786d64]" : "bg-amber-50 text-amber-800"}`}>{item.readAt ? (statusLabels[item.status as EnquiryStatus] ?? "Read") : "Unread"}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {items.length === 0 && <EmptyState>No enquiries found.</EmptyState>}
        </Panel>
        <Panel>
          {!selected ? <EmptyState>Select an enquiry to view its complete details.</EmptyState> : (
            <div>
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-xs text-[#8b8178]">{formatDate(selected.createdAt)}</p><h2 className="mt-1 font-serif text-2xl">{String(selected.subject)}</h2></div>
                <button type="button" className="grid size-9 place-items-center rounded-lg text-red-700 hover:bg-red-50" aria-label="Delete enquiry" onClick={() => void remove()}><Trash2 size={16} /></button>
              </div>
              <dl className="mt-5 grid gap-3 text-sm">
                <div><dt className="text-xs font-semibold text-[#8b8178]">From</dt><dd className="mt-0.5 font-semibold">{String(selected.fullName)}</dd></div>
                <div><dt className="text-xs font-semibold text-[#8b8178]">Email</dt><dd><a className="text-[#805e42] underline" href={`mailto:${String(selected.email)}`}>{String(selected.email)}</a></dd></div>
                {typeof selected.organisation === "string" && selected.organisation && <div><dt className="text-xs font-semibold text-[#8b8178]">Organisation</dt><dd>{selected.organisation}</dd></div>}
                {typeof selected.website === "string" && selected.website && <div><dt className="text-xs font-semibold text-[#8b8178]">Website</dt><dd><a className="break-all text-[#805e42] underline" href={selected.website} target="_blank" rel="noreferrer">{selected.website}</a></dd></div>}
                <div><dt className="text-xs font-semibold text-[#8b8178]">Enquiry type</dt><dd>{String(selected.enquiryType)}</dd></div>
                <div><dt className="text-xs font-semibold text-[#8b8178]">Message</dt><dd className="mt-1 whitespace-pre-wrap rounded-lg bg-[#f8f6f4] p-3 leading-relaxed">{String(selected.message)}</dd></div>
              </dl>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="enquiry-status">Enquiry status</label>
                <select id="enquiry-status" className={`${adminStyles.input} max-w-48`} value={String(selected.status)} onChange={(event) => void updateStatus(event.target.value as EnquiryStatus)}>
                  {enquiryStatuses.map((item) => <option key={item} value={item}>{statusLabels[item]}</option>)}
                </select>
                <button type="button" className={adminStyles.secondary} onClick={() => void toggleRead()}>{selected.readAt ? "Mark unread" : "Mark read"}</button>
              </div>
              <div className="mt-6 border-t border-[#eee9e5] pt-5">
                <h3 className="text-sm font-bold">Private notes</h3>
                <ul className="mt-3 space-y-2">
                  {Array.isArray(selected.notes) && selected.notes.map((item) => {
                    const current = item as Record<string, unknown>;
                    return <li key={String(current.id)} className="rounded-lg bg-[#faf8f6] p-3 text-sm"><p className="whitespace-pre-wrap">{String(current.body)}</p><p className="mt-2 text-[10px] text-[#8b8178]">{String(current.adminName ?? "Admin")} · {formatDate(current.createdAt)}</p></li>;
                  })}
                </ul>
                <form className="mt-3 space-y-2" onSubmit={addNote}>
                  <label htmlFor="enquiry-note" className="sr-only">Add a private note</label>
                  <textarea id="enquiry-note" className={`${adminStyles.input} min-h-20`} maxLength={2000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Write an internal note…" />
                  <button type="submit" className={adminStyles.secondary} disabled={!note.trim()}>Add private note</button>
                </form>
              </div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

function MediaLibrary() {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const [query, setQuery] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [edited, setEdited] = useState<Record<string, { altText: string; caption: string }>>({});

  const load = useCallback(async () => {
    try {
      const response = await apiRequest<{ items: Record<string, unknown>[] }>(`/admin/media?q=${encodeURIComponent(query)}&limit=100`);
      setItems(response.items);
      setEdited(Object.fromEntries(response.items.map((item) => [String(item.id), {
        altText: String(item.altText ?? ""),
        caption: String(item.caption ?? ""),
      }])));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load the media library.");
    }
  }, [query]);

  useEffect(() => { void load(); }, [load]);

  const upload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) return;
    const form = event.currentTarget;
    setUploading(true);
    setError("");
    setNotice("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      await apiRequest("/admin/media", { method: "POST", body: formData });
      setFile(null);
      form.reset();
      setNotice("Image saved. Select it in the relevant section, save the draft and publish.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const updateAsset = async (id: string) => {
    const metadata = edited[id];
    if (!metadata) return;
    try {
      await apiRequest(`/admin/media/${id}`, { method: "PATCH", body: jsonBody(metadata) });
      setNotice("Image details updated.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update image details.");
    }
  };

  const removeAsset = async (asset: Record<string, unknown>) => {
    if (!window.confirm("Delete this image from Cloudinary and the media library?")) return;
    try {
      await apiRequest(`/admin/media/${String(asset.id)}`, { method: "DELETE" });
      setNotice("Image deleted.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete this image.");
    }
  };

  return (
    <div className="space-y-5">
      <Panel>
        <h2 className="font-serif text-xl">Upload an image</h2>
        <p className="mt-1 text-sm text-[#786d64]">Upload a JPEG/JPG, PNG, WebP or AVIF file up to 10 MB. Then select it from the media library in Profile; no image URL is needed.</p>
        {file && preview && <img className="mt-4 h-40 max-w-full rounded-xl object-contain" src={preview} alt={file.name} />}
        <form className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={upload}>
          <label className="block flex-1"><span className={adminStyles.label}>Image file</span><input className={adminStyles.input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" required onChange={(event) => setFile(event.target.files?.[0] ?? null)} /></label>
          <button className={adminStyles.button} type="submit" disabled={!file || uploading}><Upload size={15} />{uploading ? "Uploading…" : "Upload image"}</button>
        </form>
      </Panel>
      <ApiNotice error={error} success={notice} />
      <Panel>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-serif text-xl">Image library</h2>
          <label className="relative block sm:w-72"><span className="sr-only">Search images</span><Search className="absolute top-1/2 left-3 -translate-y-1/2 text-[#92877e]" size={16} /><input className={`${adminStyles.input} pl-9`} placeholder="Search image details" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        </div>
        {items.length === 0 ? <EmptyState>No media assets found. Upload an image after Cloudinary is configured.</EmptyState> : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((asset) => {
              const id = String(asset.id);
              const values = edited[id] ?? { altText: "", caption: "" };
              return (
                <article key={id} className="overflow-hidden rounded-xl border border-[#e9e3de]">
                  <SmartImage src={String(asset.url ?? "")} alt={String(values.altText)} className="aspect-[16/10] w-full bg-[#f2efec] object-cover" />
                  <div className="space-y-3 p-4">
                    <p className="truncate text-[10px] text-[#8b8178]" title={String(asset.publicId)}>{String(asset.publicId)}</p>
                    <label className="block"><span className={adminStyles.label}>Alt text</span><input className={adminStyles.input} maxLength={500} value={values.altText} onChange={(event) => setEdited({ ...edited, [id]: { ...values, altText: event.target.value } })} /></label>
                    <label className="block"><span className={adminStyles.label}>Caption</span><input className={adminStyles.input} maxLength={500} value={values.caption} onChange={(event) => setEdited({ ...edited, [id]: { ...values, caption: event.target.value } })} /></label>
                    <div className="flex justify-between gap-2">
                      <button type="button" className={adminStyles.secondary} onClick={() => void updateAsset(id)}><Check size={14} /> Save details</button>
                      <button type="button" className="grid size-10 place-items-center rounded-lg text-red-700 hover:bg-red-50" aria-label="Delete image" onClick={() => void removeAsset(asset)}><Trash2 size={16} /></button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Panel>
    </div>
  );
}

function AccountSettings({ identity }: { identity: AdminIdentity }) {
  const [displayName, setDisplayName] = useState(identity.displayName);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [sessions, setSessions] = useState<number | null>(null);

  useEffect(() => {
    apiRequest<{ account: { activeSessions: number } }>("/admin/account")
      .then(({ account }) => setSessions(account.activeSessions))
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load account information."));
  }, []);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiRequest("/admin/account", { method: "PUT", body: jsonBody({ displayName }) });
      setNotice("Account name updated. Sign in again to refresh the header.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update account.");
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await apiRequest<{ revokedSessions: number }>("/admin/account/password", {
        method: "PUT",
        body: jsonBody({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setNotice(`Password changed. ${result.revokedSessions} other session(s) were signed out.`);
    } catch (reason) {
      if (reason instanceof ApiError) {
        const details = Object.entries(reason.details ?? {}).map(([field, message]) => `${field}: ${message}`);
        setError(details.length > 0 ? `${reason.message}: ${details.join("; ")}` : reason.message);
      } else {
        setError(reason instanceof Error ? reason.message : "Could not change the password.");
      }
    } finally {
      setBusy(false);
    }
  };

  const revokeSessions = async () => {
    setError("");
    try {
      const result = await apiRequest<{ revokedSessions: number }>("/admin/account/sessions/revoke-others", { method: "POST", body: jsonBody({}) });
      setNotice(`${result.revokedSessions} other session(s) signed out.`);
      setSessions(1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not revoke other sessions.");
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel>
        <h2 className="font-serif text-xl">Administrator profile</h2>
        <p className="mt-2 text-sm text-[#786d64]">{identity.email} · {identity.role}</p>
        <form className="mt-5 space-y-4" onSubmit={saveProfile}>
          <label className="block"><span className={adminStyles.label}>Display name</span><input className={adminStyles.input} maxLength={120} required value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></label>
          <button className={adminStyles.button} type="submit" disabled={busy}>Save profile</button>
        </form>
        <p className="mt-5 text-xs text-[#81766d]">Active sessions: {sessions ?? "Loading…"}</p>
        <button type="button" className={`${adminStyles.secondary} mt-3`} onClick={() => void revokeSessions()}>Sign out other sessions</button>
      </Panel>
      <Panel>
        <h2 className="font-serif text-xl">Change password</h2>
        <p className="mt-2 text-sm text-[#786d64]">Use at least 10 characters and include both letters and numbers.</p>
        <form className="mt-5 space-y-4" onSubmit={changePassword}>
          <label className="block">
            <span className={adminStyles.label}>Current password</span>
            <span className="relative block">
              <input className={`${adminStyles.input} pr-11`} type={showCurrentPassword ? "text" : "password"} autoComplete="current-password" maxLength={200} required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
              <button
                type="button"
                className="absolute inset-y-0 right-2 grid w-8 place-items-center text-[#786d64] hover:text-[#3a2418]"
                aria-label={showCurrentPassword ? "Hide current password" : "Show current password"}
                aria-pressed={showCurrentPassword}
                onClick={() => setShowCurrentPassword((visible) => !visible)}
              >
                {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </label>
          <label className="block">
            <span className={adminStyles.label}>New password</span>
            <span className="relative block">
              <input className={`${adminStyles.input} pr-11`} type={showNewPassword ? "text" : "password"} autoComplete="new-password" minLength={10} maxLength={200} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
              <button
                type="button"
                className="absolute inset-y-0 right-2 grid w-8 place-items-center text-[#786d64] hover:text-[#3a2418]"
                aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                aria-pressed={showNewPassword}
                onClick={() => setShowNewPassword((visible) => !visible)}
              >
                {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </label>
          <button className={adminStyles.button} type="submit" disabled={busy}>Update password</button>
        </form>
      </Panel>
      <div className="xl:col-span-2"><ApiNotice error={error} success={notice} /></div>
    </div>
  );
}

function ActivityHistory() {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    apiRequest<{ items: Record<string, unknown>[] }>("/admin/activity?limit=100")
      .then(({ items: rows }) => setItems(rows))
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load activity history."));
  }, []);

  return (
    <Panel>
      <ApiNotice error={error} />
      {items.length === 0 && !error ? <Loading /> : (
        <ol className="divide-y divide-[#eee9e5]">
          {items.map((item, index) => (
            <li key={String(item.id ?? index)} className="flex gap-4 py-4">
              <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-[#f2ede8] text-[#806143]"><Activity size={14} /></span>
              <div className="min-w-0 flex-1"><p className="text-sm text-[#423831]">{String(item.summary ?? "Activity")}</p><p className="mt-1 text-xs text-[#8b8178]">{String(item.adminName ?? "System")} · {formatDate(item.createdAt)}</p></div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
