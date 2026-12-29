// Swediana admin shell – staging2 redesign (2026-12-29)
// Dark navy sidebar (264px) + light teal-tinted content, matching swediana.se.
// Desktop: fixed sidebar with grouped nav. Mobile: topbar + 5-item bottom nav,
// full menu in a sheet with accordion groups. Routes/API unchanged from staging1.
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { authStorage } from "@/app/lib/auth";
import { Toaster } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import {
  LayoutDashboard,
  Sparkles,
  Truck,
  HardHat,
  Mail,
  Building2,
  Phone,
  CalendarDays,
  Tags,
  UserCog,
  Menu,
  LogOut,
  MoreHorizontal,
  ExternalLink,
  type LucideIcon,
} from "lucide-react";

type NavLink = { href: string; label: string; icon: LucideIcon };
type NavGroup = { title: string; links: NavLink[] };

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Översikt",
    links: [{ href: "/dashboard", label: "Översikt", icon: LayoutDashboard }],
  },
  {
    title: "Bokningar",
    links: [
      { href: "/service/flyttstad", label: "Flyttstäd", icon: Sparkles },
      { href: "/service/flytthjalp", label: "Flytt", icon: Truck },
      { href: "/service/byggstad", label: "Byggstäd", icon: HardHat },
    ],
  },
  {
    title: "Förfrågningar",
    links: [
      { href: "/service/contact", label: "Kontaktformulär", icon: Mail },
      { href: "/service/foretagstad", label: "Företagsstäd", icon: Building2 },
      { href: "/service/phone", label: "Telefonnummer", icon: Phone },
    ],
  },
  {
    title: "Kalender",
    links: [
      { href: "/calendar/flyttstad", label: "Kalender • Städ", icon: CalendarDays },
      { href: "/calendar/flytthjalp", label: "Kalender • Flytt", icon: CalendarDays },
    ],
  },
  {
    title: "Priser",
    links: [
      { href: "/prices/stad", label: "Priser • Städ", icon: Tags },
      { href: "/prices/flytt", label: "Priser • Flytt", icon: Tags },
    ],
  },
  {
    title: "Admin",
    links: [
      { href: "/discount", label: "Rabatter", icon: Tags },
      { href: "/register", label: "Admin-konton", icon: UserCog },
    ],
  },
];

// Mobile bottom nav: the 4 daily destinations + "Mer" (opens the full menu).
const BOTTOM_NAV: NavLink[] = [
  { href: "/dashboard", label: "Översikt", icon: LayoutDashboard },
  { href: "/service/flyttstad", label: "Flyttstäd", icon: Sparkles },
  { href: "/service/flytthjalp", label: "Flytt", icon: Truck },
  { href: "/calendar/flyttstad", label: "Kalender", icon: CalendarDays },
];

// Topbar page context (longest prefix wins, so detail pages keep their section).
const PAGE_CONTEXT: { prefix: string; title: string; hint: string }[] = [
  { prefix: "/dashboard", title: "Översikt", hint: "Dagens och kommande jobb" },
  { prefix: "/service/flyttstad", title: "Flyttstäd", hint: "Bokningar för flyttstädning" },
  { prefix: "/service/flytthjalp", title: "Flytt", hint: "Bokningar för flytthjälp" },
  { prefix: "/service/byggstad", title: "Byggstäd", hint: "Bokningar för byggstädning" },
  { prefix: "/service/contact", title: "Kontaktformulär", hint: "Inkomna förfrågningar" },
  { prefix: "/service/foretagstad", title: "Företagsstäd", hint: "Förfrågningar från företag" },
  { prefix: "/service/phone", title: "Telefonnummer", hint: "Uppringningsförfrågningar" },
  { prefix: "/calendar/flyttstad", title: "Kalender • Städ", hint: "Låsta datum för städning" },
  { prefix: "/calendar/flytthjalp", title: "Kalender • Flytt", hint: "Låsta datum för flytt" },
  { prefix: "/prices/stad", title: "Priser • Städ", hint: "Prislista för städtjänster" },
  { prefix: "/prices/flytt", title: "Priser • Flytt", hint: "Prislista för flytt" },
  { prefix: "/discount", title: "Rabatter", hint: "Rabattkoder" },
  { prefix: "/register", title: "Admin-konton", hint: "Användare med adminåtkomst" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!authStorage.isAuthenticated()) {
      router.push("/login");
    }
  }, [router]);

  function handleLogout() {
    authStorage.removeToken();
    router.push("/login");
  }

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const context =
    [...PAGE_CONTEXT]
      .sort((a, b) => b.prefix.length - a.prefix.length)
      .find((p) => pathname === p.prefix || pathname.startsWith(p.prefix + "/")) ??
    { title: "Swediana admin", hint: "Bokningar och förfrågningar" };

  const todayLabel = new Intl.DateTimeFormat("sv-SE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Stockholm",
  }).format(new Date());

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ---------- Desktop sidebar ---------- */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col bg-[#0b2239] text-white lg:flex">
        <Brand />
        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Huvudmeny">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-teal-200/60">
                {group.title}
              </p>
              <ul className="space-y-1">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <SidebarLink link={link} active={isActive(link.href)} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="space-y-1 border-t border-white/10 p-3">
          <a
            href="https://swediana.se"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-blue-100/80 transition hover:bg-white/10 hover:text-white"
          >
            <ExternalLink className="size-4" /> swediana.se
          </a>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-blue-100/80 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut className="size-4" /> Logga ut
          </button>
        </div>
      </aside>

      {/* ---------- Content column ---------- */}
      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 border-b border-[#d9e6e5] bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#0b2239] lg:hidden">
                <Image src="/logo.svg" width={22} height={22} alt="Swediana" className="rounded" priority />
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-base font-semibold leading-tight text-[#0b2239]">
                  {context.title}
                </h1>
                <p className="truncate text-xs text-muted-foreground">
                  {context.hint} · <span className="capitalize">{todayLabel}</span>
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="status-pill status-pill--confirmed hidden sm:inline-flex">
                Alla dagar öppet
              </span>
              <Button
                variant="outline"
                size="sm"
                className="hidden rounded-xl lg:inline-flex"
                onClick={handleLogout}
              >
                <LogOut className="mr-2 size-4" /> Logga ut
              </Button>

              <div className="lg:hidden">
                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="icon" className="rounded-xl" aria-label="Öppna meny">
                      <Menu className="size-5" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-80 border-none bg-[#0b2239] text-white">
                    <SheetHeader>
                      <SheetTitle className="flex items-center gap-2 text-white">
                        <span className="grid size-9 place-items-center rounded-xl bg-white">
                          <Image src="/logo.svg" width={22} height={22} alt="Swediana" className="rounded" />
                        </span>
                        Swediana admin
                      </SheetTitle>
                    </SheetHeader>

                    <div className="mt-2 overflow-y-auto px-3">
                      <Accordion type="multiple" defaultValue={NAV_GROUPS.map((g) => g.title)}>
                        {NAV_GROUPS.map((group) => (
                          <AccordionItem key={group.title} value={group.title} className="border-white/10">
                            <AccordionTrigger className="px-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-teal-200/70 hover:no-underline">
                              {group.title}
                            </AccordionTrigger>
                            <AccordionContent>
                              <ul className="space-y-1 pb-2">
                                {group.links.map((link) => (
                                  <li key={link.href}>
                                    <SidebarLink
                                      link={link}
                                      active={isActive(link.href)}
                                      onNavigate={() => setMobileOpen(false)}
                                    />
                                  </li>
                                ))}
                              </ul>
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    </div>

                    <SheetFooter className="mt-auto border-t border-white/10">
                      <Button
                        className="w-full rounded-xl bg-teal-600 text-white hover:bg-teal-500"
                        onClick={handleLogout}
                      >
                        <LogOut className="mr-2 size-4" /> Logga ut
                      </Button>
                    </SheetFooter>
                  </SheetContent>
                </Sheet>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 pb-28 sm:px-6 lg:py-8 lg:pb-10">
          {children}
        </main>
      </div>

      {/* ---------- Mobile bottom nav (5 items) ---------- */}
      <nav
        aria-label="Mobilmeny"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#d9e6e5] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {BOTTOM_NAV.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                    active ? "text-teal-700" : "text-slate-500"
                  }`}
                >
                  <span className={`grid size-8 place-items-center rounded-full ${active ? "bg-teal-100" : ""}`}>
                    <Icon className="size-5" />
                  </span>
                  {link.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex w-full flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-slate-500"
            >
              <span className="grid size-8 place-items-center rounded-full">
                <MoreHorizontal className="size-5" />
              </span>
              Mer
            </button>
          </li>
        </ul>
      </nav>

      <Toaster position="top-right" richColors />
    </div>
  );
}

/* ---------- small helpers ---------- */

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white">
        <Image src="/logo.svg" width={26} height={26} alt="Swediana" className="rounded" priority />
      </span>
      <span className="leading-tight">
        <span className="block text-base font-semibold tracking-tight">Swediana</span>
        <span className="block text-xs text-teal-200/80">Admin · Uppsala</span>
      </span>
    </Link>
  );
}

function SidebarLink({
  link,
  active,
  onNavigate,
}: {
  link: NavLink;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = link.icon;
  return (
    <Link
      href={link.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${
        active
          ? "bg-teal-600 font-semibold text-white shadow-sm"
          : "text-blue-100/85 hover:bg-white/10 hover:text-white"
      }`}
    >
      <Icon className="size-4 shrink-0" />
      {link.label}
    </Link>
  );
}
