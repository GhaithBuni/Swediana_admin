"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { authStorage } from "@/app/lib/auth";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Loader2, ArrowRight, Eye, Sparkles, Truck, HardHat, CalendarDays, CalendarCheck2, Clock3, type LucideIcon } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL!;

type Status = "pending" | "confirmed" | "cancelled";

type MovingBooking = {
  _id: string;
  bookingNumber?: number;
  name?: string;
  email?: string;
  date?: string; // ISO
  status?: Status;
  createdAt?: string;
  service?: "moving";
};

type CleaningBooking = {
  _id: string;
  bookingNumber?: number;
  name?: string;
  email?: string;
  date?: string; // ISO or YYYY-MM-DD
  time?: string; // "HH:mm"
  status?: Status;
  createdAt?: string;
  service?: "cleaning";
};

type ByggBooking = {
  _id: string;
  bookingNumber?: number;
  name?: string;
  email?: string;
  date?: string; // ISO or YYYY-MM-DD
  status?: Status;
  createdAt?: string;
  service?: "bygg";
};

type AnyBooking = (MovingBooking | CleaningBooking | ByggBooking) & {
  service: "moving" | "cleaning" | "bygg";
};

export default function AdminDashboardPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const [moving, setMoving] = useState<MovingBooking[]>([]);
  const [cleaning, setCleaning] = useState<CleaningBooking[]>([]);
  const [bygg, setBygg] = useState<ByggBooking[]>([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError("");

      try {
        const token = authStorage.getToken?.();
        if (!token) {
          setError("Ingen token hittades. Logga in igen.");
          setLoading(false);
          return;
        }

        // Fetch all three in parallel
        const [resMoving, resCleaning, resBygg] = await Promise.all([
          fetch(`${API_URL}/moving`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          }),
          fetch(`${API_URL}/cleaning`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          }),
          fetch(`${API_URL}/bygg`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          }),
        ]);

        const [dataMoving, dataCleaning, dataBygg] = await Promise.all([
          resMoving.json().catch(() => []),
          resCleaning.json().catch(() => []),
          resBygg.json().catch(() => []),
        ]);

        if (!resMoving.ok) {
          setError(
            (prev) =>
              prev || dataMoving?.message || "Kunde inte hämta flytt-bokningar."
          );
          setMoving([]);
        } else {
          setMoving(
            (Array.isArray(dataMoving)
              ? dataMoving
              : Array.isArray(dataMoving?.data)
              ? dataMoving.data
              : []) as MovingBooking[]
          );
        }

        if (!resCleaning.ok) {
          setError(
            (prev) =>
              prev ||
              dataCleaning?.message ||
              "Kunde inte hämta städ-bokningar."
          );
          setCleaning([]);
        } else {
          setCleaning(
            (Array.isArray(dataCleaning)
              ? dataCleaning
              : Array.isArray(dataCleaning?.data)
              ? dataCleaning.data
              : []) as CleaningBooking[]
          );
        }

        if (!resBygg.ok) {
          setError(
            (prev) =>
              prev ||
              dataBygg?.message ||
              "Kunde inte hämta byggstäd-bokningar."
          );
          setBygg([]);
        } else {
          setBygg(
            (Array.isArray(dataBygg)
              ? dataBygg
              : Array.isArray(dataBygg?.data)
              ? dataBygg.data
              : []) as ByggBooking[]
          );
        }
      } catch {
        setError("Nätverksfel. Försök igen.");
        setMoving([]);
        setCleaning([]);
        setBygg([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Merge + sort by createdAt desc, take last 10
  const recent: AnyBooking[] = useMemo(() => {
    const m = (moving || []).map((b) => ({ ...b, service: "moving" as const }));
    const c = (cleaning || []).map((b) => ({
      ...b,
      service: "cleaning" as const,
    }));
    const g = (bygg || []).map((b) => ({ ...b, service: "bygg" as const }));
    const merged = [...m, ...c, ...g];

    const ts = (d?: string) => {
      if (!d) return 0;
      const t = new Date(d).getTime();
      return Number.isFinite(t) ? t : 0;
    };

    return merged.filter((b) => b.date && ts(b.date) >= Date.now() - 86400000 && b.status !== "cancelled").sort((a, b) => ts(a.date) - ts(b.date)).slice(0, 10);
  }, [moving, cleaning, bygg]);

  // Stats
  const totalMoving = moving.length;
  const totalCleaning = cleaning.length;
  const totalBygg = bygg.length;

  const todayYMD = ymdFromDate(new Date());
  const countToday = [...moving, ...cleaning, ...bygg].filter(
    (b) => toYMD(b.date) === todayYMD
  ).length;

  const countUpcoming = [...moving, ...cleaning, ...bygg].filter((b) => {
    if (!b.date) return false;
    const time = new Date(b.date).getTime();
    return !isNaN(time) && time >= Date.now() - 86400000 && b.status !== "cancelled";
  }).length;

  const countPending = [...moving, ...cleaning, ...bygg].filter(
    (b) => (b.status ?? "pending") === "pending"
  ).length;

  if (loading) {
    return (
      <Card className="admin-card rounded-2xl shadow-none">
        <CardHeader>
          <CardTitle>Översikt</CardTitle>
          <CardDescription>Hämtar bokningar…</CardDescription>
        </CardHeader>
        <CardContent className="py-10 grid place-items-center">
          <Loader2 className="size-6 animate-spin text-teal-700" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats – 6 cards: today/upcoming/pending first, totals after */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6" aria-label="Nyckeltal">
        <StatCard label="Idag" value={countToday} hint="Jobb idag" icon={CalendarDays} highlight />
        <StatCard label="Kommande" value={countUpcoming} hint="Från idag, ej avbokade" icon={CalendarCheck2} />
        <StatCard label="Väntar" value={countPending} hint="Behöver bekräftas" icon={Clock3} />
        <StatCard label="Flyttstäd totalt" value={totalCleaning} hint="Alla bokningar" icon={Sparkles} />
        <StatCard label="Flytt totalt" value={totalMoving} hint="Alla bokningar" icon={Truck} />
        <StatCard label="Byggstäd totalt" value={totalBygg} hint="Alla bokningar" icon={HardHat} />
      </section>

      {/* Quick links */}
      <section className="grid gap-3 sm:grid-cols-3 sm:gap-4" aria-label="Snabbval">
        <QuickLink title="Flyttstäd" hint="Visa alla flyttstäd-bokningar" icon={Sparkles} onClick={() => router.push("/service/flyttstad")} />
        <QuickLink title="Flytt" hint="Visa alla flyttbokningar" icon={Truck} onClick={() => router.push("/service/flytthjalp")} />
        <QuickLink title="Byggstäd" hint="Visa alla byggstäd-bokningar" icon={HardHat} onClick={() => router.push("/service/byggstad")} />
      </section>

      {/* Recent table */}
      <Card className="admin-card rounded-2xl shadow-none">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Kommande bokningar</CardTitle>
            <CardDescription>Nästa 10 bokningar från idag, alla tjänster.</CardDescription>
          </div>
          <span className="status-pill status-pill--neutral">{recent.length} st</span>
        </CardHeader>

        <CardContent>
          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          {recent.length === 0 ? (
            <div className="empty-state">
              <span className="grid size-12 place-items-center rounded-2xl bg-teal-100 text-teal-700">
                <CalendarCheck2 className="size-6" />
              </span>
              <p className="font-medium text-[#0b2239]">Inga kommande bokningar</p>
              <p className="max-w-sm text-sm">När en ny bokning kommer in från swediana.se visas den här, närmast i tid först.</p>
              <Button variant="outline" size="sm" className="mt-1 rounded-xl" onClick={() => router.push("/service/flyttstad")}>
                Visa flyttstäd-bokningar
              </Button>
            </div>
          ) : (
            <>
            {/* Mobile cards */}
            <div className="space-y-3 sm:hidden">
              {recent.map((b) => {
                const serviceLabel = b.service === "moving" ? "Flytt" : b.service === "cleaning" ? "Flyttstäd" : "Byggstäd";
                const viewHref = b.service === "moving" ? `/service/flytthjalp/${b._id}` : b.service === "cleaning" ? `/service/flyttstad/${b._id}` : `/service/byggstad/${b._id}`;
                return (
                  <div key={`m-${b.service}-${b._id}`} className="admin-card p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0b2239]">#{b.bookingNumber ?? b._id.slice(-6).toUpperCase()}</span>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="mt-1 text-sm font-medium">{b.name || "—"}</p>
                    <p className="text-sm text-muted-foreground">{serviceLabel} · {formatDateOnly(b.date)}</p>
                    <Button variant="outline" size="sm" className="mt-3 w-full rounded-xl" onClick={() => router.push(viewHref)}>
                      <Eye className="mr-1.5 size-4" /> Visa bokning
                    </Button>
                  </div>
                );
              })}
            </div>
            <div className="hidden overflow-x-auto rounded-2xl border border-[#d9e6e5] sm:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[140px]">Bokningsnr</TableHead>
                    <TableHead>Tjänst</TableHead>
                    <TableHead>Kund</TableHead>
                    <TableHead>Datum</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Skapad</TableHead>
                    <TableHead className="text-right">Åtgärder</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.map((b) => {
                    const id = b._id;
                    const number =
                      b.bookingNumber ??
                      (b._id ? b._id.slice(-6).toUpperCase() : "—");
                    const name = b.name || "—";
                    const dateLabel = formatDateOnly(b.date);

                    const serviceLabel =
                      b.service === "moving"
                        ? "Flytt"
                        : b.service === "cleaning"
                        ? "Flyttstäd"
                        : "Byggstäd";

                    const viewHref =
                      b.service === "moving"
                        ? `/service/flytthjalp/${id}`
                        : b.service === "cleaning"
                        ? `/service/flyttstad/${id}`
                        : `/service/byggstad/${id}`;

                    return (
                      <TableRow key={`${b.service}-${id}`}>
                        <TableCell className="font-semibold text-[#0b2239]">#{number}</TableCell>
                        <TableCell><span className="status-pill status-pill--neutral">{serviceLabel}</span></TableCell>
                        <TableCell>{name}</TableCell>
                        <TableCell>{dateLabel}</TableCell>
                        <TableCell>
                          <StatusBadge status={b.status} />
                        </TableCell>
                        <TableCell>
                          {b.createdAt
                            ? new Intl.DateTimeFormat("sv-SE", {
                                year: "numeric",
                                month: "short",
                                day: "2-digit",
                                hour: "2-digit",
                                minute: "2-digit",
                                timeZone: "Europe/Stockholm",
                              }).format(new Date(b.createdAt))
                            : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-xl"
                            onClick={() => router.push(viewHref)}
                          >
                            <Eye className="mr-1.5 size-4" />
                            Visa
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/* ---------- Small UI helpers ---------- */

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  highlight,
}: {
  label: string;
  value: number | string;
  hint: string;
  icon: LucideIcon;
  highlight?: boolean;
}) {
  return (
    <div className={`admin-card admin-card-hover p-4 sm:p-5 ${highlight ? "border-teal-300 bg-teal-50/60" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
        <span className={`grid size-8 shrink-0 place-items-center rounded-xl ${highlight ? "bg-teal-600 text-white" : "bg-teal-50 text-teal-700"}`}>
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-1 text-3xl font-semibold tabular-nums text-[#0b2239]">{value}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function QuickLink({
  title,
  hint,
  icon: Icon,
  onClick,
}: {
  title: string;
  hint: string;
  icon: LucideIcon;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="admin-card admin-card-hover group flex items-center gap-3 p-4 text-left sm:p-5"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#0b2239] text-teal-300">
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-[#0b2239]">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">{hint}</span>
      </span>
      <ArrowRight className="size-4 shrink-0 text-teal-700 transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}

function StatusBadge({ status }: { status?: Status }) {
  const label =
    status === "confirmed" ? "Bekräftad" : status === "cancelled" ? "Avbokad" : "Väntar";
  const tone =
    status === "confirmed"
      ? "status-pill--confirmed"
      : status === "cancelled"
      ? "status-pill--cancelled"
      : "status-pill--pending";
  return <span className={`status-pill ${tone}`}>{label}</span>;
}

/* ---------- Date helpers ---------- */

function toYMD(input?: string) {
  if (!input) return "";
  const d = new Date(input);
  if (isNaN(+d)) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function ymdFromDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDateOnly(input?: string) {
  if (!input) return "—";
  let date: Date;
  if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [y, m, d] = input.split("-").map(Number);
    date = new Date(Date.UTC(y, m - 1, d));
  } else {
    date = new Date(input);
  }
  if (isNaN(+date)) return "—";
  return new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    timeZone: "Europe/Stockholm",
  }).format(date);
}
