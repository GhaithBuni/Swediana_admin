// app/(dashboard)/admin/moving/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authStorage } from "@/app/lib/auth";
import { api } from "@/app/lib/api";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Loader2, Trash2, MailCheck, Eye } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL!;

// Mirror IMovingBooking shape you shared
type Address = {
  postcode: string;
  homeType: "lagenhet" | "Hus" | "forrad" | "kontor";
  floor: string;
  access: "stairs" | "elevator" | "large-elevator";
  parkingDistance: number;
};

type MovingBooking = {
  _id: string;
  bookingNumber?: number | string;
  size?: number;
  from?: Address;
  to?: Address;

  packa?: "JA" | "NEJ";
  packaKitchen?: "JA" | "NEJ";
  montera?: "JA" | "NEJ";
  flyttstad?: "JA" | "NEJ";

  name?: string;
  email?: string;
  phone?: string;

  date?: string; // ISO from API
  status?: "pending" | "confirmed" | "cancelled";

  createdAt?: string;
  updatedAt?: string;
};

export default function MovingPage() {
  const router = useRouter();
  const [bookings, setBookings] = useState<MovingBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const [actingId, setActingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("upcoming");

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

        const res = await api.getBookings(token); // <— moving endpoint
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          setError(data?.message || "Kunde inte hämta bokningar.");
          setBookings([]);
        } else {
          const list = Array.isArray(data)
            ? data
            : Array.isArray(data?.data)
            ? data.data
            : Array.isArray(data?.bookings)
            ? data.bookings
            : [];
          setBookings(list);
        }
      } catch {
        setError("Nätverksfel. Försök igen.");
        setBookings([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const total = bookings.length;

  function formatDateOnly(input?: string) {
    if (!input) return "—";
    const d = new Date(input);
    if (isNaN(+d)) return "—";
    return new Intl.DateTimeFormat("sv-SE", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      timeZone: "Europe/Stockholm",
    }).format(d);
  }

  const displayNumber = (b: MovingBooking) =>
    b.bookingNumber ?? b._id?.slice(-6).toUpperCase();

  const displayName = (b: MovingBooking) => b.name ?? "—";
  const formatWhen = (b: MovingBooking) => (b.date ? formatDateOnly(b.date) : "—");
  const visible = bookings
    .filter((b) => statusFilter === "all" || (b.status ?? "pending") === statusFilter)
    .filter((b) => !query || `${displayNumber(b)} ${displayName(b)}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => {
      const da = a.date ? +new Date(a.date) : 0, db = b.date ? +new Date(b.date) : 0;
      if (sort === "newest") return db - da;
      const now = Date.now();
      const fa = da >= now ? da : Number.MAX_SAFE_INTEGER - (now - da);
      const fb = db >= now ? db : Number.MAX_SAFE_INTEGER - (now - db);
      return fa - fb;
    });

  function StatusBadge({ status }: { status?: MovingBooking["status"] }) {
    const label = status === "confirmed" ? "Bekräftad" : status === "cancelled" ? "Avbokad" : "Väntar";
    const tone = status === "confirmed" ? "status-pill--confirmed" : status === "cancelled" ? "status-pill--cancelled" : "status-pill--pending";
    return <span className={`status-pill ${tone}`}>{label}</span>;
  }

  async function onDelete(id: string) {
    setActingId(id);
    try {
      const token = authStorage.getToken?.();
      const res = await fetch(`${API_URL}/moving/${id}`, {
        method: "DELETE",
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      if (!res.ok) throw new Error(await res.text());
      setBookings((prev) => prev.filter((b) => b._id !== id));
    } catch {
      setError("Kunde inte radera bokningen.");
    } finally {
      setActingId(null);
    }
  }

  async function onSendConfirmation(id: string) {
    setActingId(id);
    try {
      const token = authStorage.getToken?.();
      const res = await fetch(`${API_URL}/moving/send-confirmation/${id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`);
      setError(""); setSuccess("✅ Bekräftelsen är skickad.");
      // Status flips Väntar -> Bekräftad automatically once confirmation is sent
      setBookings((prev) => prev.map((b) => b._id === id ? { ...b, status: (data?.status ?? (b.status === "cancelled" ? "cancelled" : "confirmed")) as typeof b.status } : b));
    } catch (e) {
      setSuccess(""); setError(`Kunde inte skicka bekräftelsen: ${e instanceof Error ? e.message : "okänt fel"}`);
    } finally {
      setActingId(null);
    }
  }

  function onViewDetails(id: string) {
    // adjust if your detail page lives elsewhere (e.g. /admin/moving/[id])
    router.push(`/service/flytthjalp/${id}`);
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Flytt</CardTitle>
          <CardDescription>Hämtar bokningar…</CardDescription>
        </CardHeader>
        <CardContent className="py-10 grid place-items-center">
          <Loader2 className="size-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="admin-card rounded-2xl shadow-none">
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle>Flytt – Bokningar</CardTitle>
          <CardDescription>
            Översikt med bokningsnummer, namn, datum och status.
          </CardDescription>
        </div>
        <span className="status-pill status-pill--neutral">{total} st</span>
      </CardHeader>

      <CardContent>
        <div className="mb-4 flex flex-col gap-2 sm:flex-row">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Sök namn eller bokningsnr…" className="admin-input flex-1" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="admin-input">
            <option value="all">Alla statusar</option><option value="pending">Väntar</option><option value="confirmed">Bekräftad</option><option value="cancelled">Avbokad</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="admin-input">
            <option value="upcoming">Kommande först</option><option value="newest">Nyast först</option>
          </select>
        </div>
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
            {success}
          </div>
        )}

        {visible.length === 0 ? (
          <div className="empty-state"><p className="font-medium text-[#0b2239]">Inga bokningar matchar</p><p className="text-sm">Prova en annan sökning eller status.</p></div>
        ) : (
                    <>
          <div className="space-y-3 sm:hidden">
            {visible.map((b) => (
              <div key={b._id} className="admin-card p-4">
                <div className="flex items-center justify-between gap-2"><span className="font-semibold text-[#0b2239]">#{displayNumber(b)}</span><StatusBadge status={b.status} /></div>
                <div className="mt-1 text-sm">{displayName(b)}</div>
                <div className="text-sm text-muted-foreground">{formatWhen(b)}</div>
                <div className="mt-3 flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => onViewDetails(b._id)}>Visa</Button>
                  <Button variant="secondary" size="sm" className="flex-1" onClick={() => onSendConfirmation(b._id)} disabled={actingId === b._id}>Bekräftelse</Button>
                </div>
              </div>
            ))}
          </div>
<div className="hidden overflow-x-auto rounded-2xl border border-[#d9e6e5] sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[160px]">Bokningsnr</TableHead>
                  <TableHead>Namn</TableHead>
                  <TableHead>Datum</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="sticky right-0 bg-[#f0f7f7] text-right">Åtgärder</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {visible.map((b) => {
                  const id = b._id;
                  const disabled = actingId === id;

                  return (
                    <TableRow key={id}>
                      <TableCell className="font-medium">
                        #{displayNumber(b)}
                      </TableCell>
                      <TableCell>{displayName(b)}</TableCell>
                      <TableCell>{formatDateOnly(b.date)}</TableCell>
                      <TableCell>
                        <StatusBadge status={b.status} />
                      </TableCell>

                      <TableCell className="sticky right-0 bg-white text-right space-x-2 whitespace-nowrap">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onViewDetails(id)}
                          disabled={disabled}
                        >
                          <Eye className="mr-1.5 size-4" />
                          Visa
                        </Button>

                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onSendConfirmation(id)}
                          disabled={disabled}
                        >
                          {disabled ? (
                            <Loader2 className="mr-1.5 size-4 animate-spin" />
                          ) : (
                            <MailCheck className="mr-1.5 size-4" />
                          )}
                          Skicka bekräftelse
                        </Button>

                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={disabled}
                            >
                              <Trash2 className="mr-1.5 size-4" />
                              Radera
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Radera bokning?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                Detta går inte att ångra. Bokningen tas bort
                                permanent.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Avbryt</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => onDelete(id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Ja, radera
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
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
  );
}
