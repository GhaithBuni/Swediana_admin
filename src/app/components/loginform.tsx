"use client";

// Swediana admin login – staging2 brand (navy/teal, matching swediana.se).
// Auth logic/API unchanged from staging1; only presentation + Swedish copy.
import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Loader2, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { authStorage } from "@/app/lib/auth";
import { api } from "@/app/lib/api"; // api.login(username, password) -> fetch Response

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function LoginForm() {
  const router = useRouter();

  const [username, setAnvändarnamn] = useState("");
  const [password, setLösenord] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await api.login(username, password);
      const data = await res.json();

      if (res.ok) {
        authStorage.setToken(data.token);
        router.push("/dashboard");
      } else {
        setError(
          (typeof data?.message === "string" && data.message) ||
            "Fel användarnamn eller lösenord. Försök igen."
        );
      }
    } catch {
      setError("Kunde inte ansluta till servern. Försök igen om en stund.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="admin-card w-full max-w-sm overflow-hidden rounded-3xl p-0 shadow-lg shadow-teal-900/10">
      <CardHeader className="space-y-3 bg-[#0b2239] px-6 py-7 text-white">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white">
            <Image src="/logo.svg" width={28} height={28} alt="Swediana" className="rounded" priority />
          </span>
          <span className="leading-tight">
            <span className="block text-lg font-semibold tracking-tight">Swediana</span>
            <span className="block text-xs text-teal-200/90">Admin · Uppsala</span>
          </span>
        </div>
        <div>
          <CardTitle className="text-xl text-white">Logga in</CardTitle>
          <CardDescription className="text-blue-100/80">
            Logga in för att se bokningar och förfrågningar.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="px-6 pt-6">
        {error && (
          <Alert variant="destructive" className="mb-4 rounded-xl">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">Användarnamn</Label>
            <Input
              id="username"
              placeholder="admin"
              autoComplete="username"
              value={username}
              onChange={(e) => setAnvändarnamn(e.target.value)}
              disabled={loading}
              required
              className="h-11 rounded-xl"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Lösenord</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPwd ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setLösenord(e.target.value)}
                disabled={loading}
                required
                className="h-11 rounded-xl pr-10"
              />
              <button
                type="button"
                aria-label={showPwd ? "Dölj lösenord" : "Visa lösenord"}
                onClick={() => setShowPwd((s) => !s)}
                className="absolute inset-y-0 right-2 inline-flex items-center text-muted-foreground hover:text-foreground"
                disabled={loading}
              >
                {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            className="h-11 w-full rounded-xl bg-teal-700 text-white hover:bg-teal-600"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" /> Loggar in…
              </>
            ) : (
              "Logga in"
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="px-6 pb-6">
        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-teal-700" />
          Endast för Swedianas personal. Problem med inloggningen? Kontrollera
          användarnamn och lösenord, eller försök igen senare.
        </p>
      </CardFooter>
    </Card>
  );
}
