"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import ThemeToggle from "@/components/theme-toggle";
import { isExpertRole } from "@/lib/roles";
import { DIPLOMA_TRACKS, DIPLOMA_UMBRELLA, getDiploma } from "@/lib/diplomas";
import {
  Menu,
  GraduationCap,
  BookOpen,
  FlaskConical,
  Stethoscope,
  FileCheck,
  Tractor,
  Pill,
  HeartPulse,
  Home,
  Users,
  LogOut,
  LayoutDashboard,
  Search,
  BookMarked,
  Microscope,
  Award,
  FileQuestion,
  Beaker,
  Newspaper,
  Phone,
  BookOpenCheck,
  FileText,
  Info,
  ChevronDown,
  Radio,
  Star,
  Play,
  IndianRupee,
  LifeBuoy,
  Sparkles,
  Crown,
  Gem,
  ArrowRight,
  Library,
  X,
} from "lucide-react";

const programmes = [
  { name: "B.V.Sc & A.H.", href: "/syllabus/bvsc", icon: GraduationCap },
  { name: "M.V.Sc", href: "/syllabus/mvsc", icon: FlaskConical },
  { name: "Ph.D", href: "/syllabus/phd", icon: Stethoscope },
];

// Diploma basket lives in src/lib/diplomas.ts — live tracks (AHDP, DVP)
// link straight to their syllabus; the rest go to the hub anchor.
const diplomaHrefFor = (slug: string) => {
  const t = getDiploma(slug);
  return t && t.status === "live" ? `/syllabus/${slug}` : `/diplomas#diploma-${slug}`;
};

// Practitioner ("Vet Corner") destinations — shown in place of Student Corner
// when the nav audience toggle is set to Vet. UI preference only.
const vetCornerLinks = [
  { href: "/vets", label: "Clinical Reference", desc: "Dose calculators, tools & guides", icon: HeartPulse },
  { href: "/drug-guide", label: "Drug & Dose Guide", desc: "Indications, doses & interactions", icon: Pill },
  { href: "/consultations", label: "Consultations", desc: "Book or manage expert sessions", icon: Stethoscope },
  { href: "/experts", label: "Expert Directory", desc: "Browse veterinary specialists", icon: Award },
  { href: "/community", label: "Peer Community", desc: "Ask questions & discuss cases", icon: Users },
  { href: "/diary", label: "Farm Diary", desc: "Herd, case & production records", icon: BookMarked },
];

const examCategories = [
  // Paravet state jobs — 10 states, one hub
  { name: "Paravet State Jobs (10 States)", href: "/examinations/paravet-jobs", icon: Tractor, desc: "LSA • VLDA • AVFO • Pharmacist • VFA — pick your state" },
  // PSC — अलग-अलग plate
  { name: "V.O. / V.S. (PSC)", href: "/examinations/psc#veterinary-officer", icon: Stethoscope, desc: "PSC — B.V.Sc • V.O. / V.S." },
  { name: "UP Pharmacist", href: "/examinations/up-pharmacist", icon: Pill, desc: "UP • DVP syllabus + UP GK • UPSSSC" },
  { name: "L.S.A. (PSC)", href: "/examinations/psc#livestock-assistant", icon: Tractor, desc: "Rajasthan LSA • AHDP core + Raj. GK • RSSB" },
  // ICAR Entrance — JRF / SRF अलग-अलग plate
  { name: "ICAR-JRF", href: "/examinations/icar-jrf", icon: BookMarked, desc: "ICAR Entrance — JRF" },
  { name: "ICAR-SRF", href: "/examinations/icar-srf", icon: FlaskConical, desc: "ICAR Entrance — SRF" },
  // NET — CSIR / UGC / ICAR अलग-अलग plate
  { name: "ICAR-NET", href: "/examinations/net-icar", icon: Award, desc: "NET — ICAR (ASRB)" },
  { name: "CSIR-NET", href: "/examinations/net-csir", icon: Microscope, desc: "NET — CSIR" },
  { name: "UGC-NET", href: "/examinations/net-ugc", icon: BookOpen, desc: "NET — UGC" },
  // ARS & Other — अलग plate
  { name: "ARS", href: "/examinations/ars", icon: Award, desc: "Research Scientist" },
  { name: "Other Exams", href: "/examinations/other", icon: FileQuestion, desc: "Various Exams" },
];

const prepCategories = [
  { name: "Veterinary Officer", href: "/prepare?tab=VO", icon: Stethoscope, desc: "VO/VS" },
  { name: "Livestock Assistant", href: "/prepare?tab=LSA", icon: BookOpen, desc: "LSA • 10 state posts • common core" },
  { name: "UP Pharmacist", href: "/prepare?tab=UP_PHARMACIST", icon: Pill, desc: "UP • DVP subjects • UPSSSC" },
  { name: "ARS / NET", href: "/prepare?tab=ARS", icon: Beaker, desc: "ARS & NET" },
  { name: "ICAR Entrance", href: "/prepare?tab=ICAR_ENTRANCE", icon: BookMarked, desc: "JRF / SRF" },
  { name: "ICAR-NET", href: "/prepare?tab=NET", icon: Microscope, desc: "ICAR-NET" },
];

function MobileNavSection({
  title,
  icon: Icon,
  open,
  onToggle,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-accent"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="h-4 w-4" />
          </span>
          {title}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="ml-4 mt-1 space-y-1 border-l-2 border-primary/15 pl-3">
          {children}
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  function toggleSection(name: string) {
    setExpanded((e) => ({ ...e, [name]: !e[name] }));
  }
  const [search, setSearch] = useState("");
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});
  // Fallback to PNG if the WebP logo ever fails to load (stale cache/CDN).
  const [logoSrc, setLogoSrc] = useState("/logo-vetacademia.webp");
  const router = useRouter();
  const pathname = usePathname();

  function setMenu(name: string, open: boolean) {
    if (open) {
      // When opening one menu, close all others first
      setOpenMenus({ [name]: true });
    } else {
      setOpenMenus((m) => ({ ...m, [name]: false }));
    }
  }

  function closeAllMenus() {
    setOpenMenus({});
  }

  // Close all dropdowns on route change
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- menus are cleared in response to navigation
    closeAllMenus();
  }, [pathname]);

  // Auto-hiding header: while the user drags the page down, the navbar
  // releases from the top and scrolls away with the page; scrolling back up
  // (or returning to the very top) brings it back. It never hides while a
  // dropdown or the mobile sheet is open, so menus can't vanish mid-use.
  const [headerHidden, setHeaderHidden] = useState(false);
  const lastScrollY = useRef(0);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        const last = lastScrollY.current;
        lastScrollY.current = y;
        if (y <= 8 || y < last) {
          // Scrolling up or back at the page top → show the navbar.
          setHeaderHidden(false);
          return;
        }
        if (y - last < 2) return; // ignore scroll jitter (trackpad wobble)
        if (isOpen || Object.values(openMenus).some(Boolean)) return;
        // Release only after the gold strip has scrolled off, so the
        // header doesn't flicker in the first few pixels of a drag.
        if (y > 120) setHeaderHidden(true);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [isOpen, openMenus]);
  const { data: session, status } = useSession();

  const isAuthed = status === "authenticated" && !!session?.user;
  const role = session?.user?.role;
  const isAdmin = role === "ADMIN";
  const isStudent = role === "STUDENT";
  const isAnimalOwner = role === "ANIMAL_OWNER";
  const isExpert = isExpertRole(role);

  // Finding 14: "My Profile" must land on the signed-in expert's OWN profile.
  // Experts may have no row yet (self-registration) — then the apply/editor path.
  const [ownExpertId, setOwnExpertId] = useState<string | null>(null);
  useEffect(() => {
    if (!isExpert) return;
    let alive = true;
    fetch("/api/experts/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive) setOwnExpertId(d?.expert?.id ?? null);
      })
      .catch(() => {
        /* keep null → apply fallback */
      });
    return () => {
      alive = false;
    };
  }, [isExpert]);

  // UI-only audience mode: "student" (default) or "vet" (practitioner).
  // It reorders the corner menu in the nav and is remembered per browser —
  // it never changes the signed-in account role or permissions.
  const [navMode, setNavMode] = useState<"student" | "vet">("student");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("va-nav-mode");
      if (saved === "student" || saved === "vet")
        // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after hydration to avoid a server/client mismatch
        setNavMode(saved);
    } catch {
      /* storage blocked - keep default */
    }
  }, []);
  function changeNavMode(mode: "student" | "vet") {
    setNavMode(mode);
    closeAllMenus();
    try {
      window.localStorage.setItem("va-nav-mode", mode);
    } catch {
      /* storage blocked - session-only preference */
    }
  }

  const roleLinks = isAdmin
    ? []
    : isStudent
    ? [
        // Unique destinations only — study tools (Mock Tests, Flashcards,
        // Demo) already live in the Examination dropdown above.
        { href: "/syllabus", label: "My Syllabus" },
        { href: "/prepare", label: "My Prep" },
      ]
    : isAnimalOwner
    ? [
        { href: "/farmers", label: "Animal Owner Corner" },
        { href: "/farmers/project-report", label: "Project Report" },
        { href: "/farmers#expert-advisory", label: "Advisory" },
        { href: "/experts", label: "Book Consultation" },
        { href: "/community", label: "Community" },
      ]
    : isExpert
    ? [
        {
          href: ownExpertId ? `/experts/${ownExpertId}` : "/experts/apply",
          label: "My Profile",
        },
        { href: "/consultations", label: "My Consultations" },
        { href: "/community", label: "Community" },
      ]
    : [];
  const initials =
    (session?.user?.name || session?.user?.email || "U")
      .split(" ")
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = search.trim();
    if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  // Admin screens run in their own shell (finding 15): the public header
  // would only crowd the tables and overlap the sidebar controls.
  if (pathname.startsWith("/admin")) return null;

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-transform duration-300 ease-in-out motion-reduce:transition-none ${
        headerHidden ? "-translate-y-full" : "translate-y-0"
      }`}
      // Keyboard users reveal the navbar by tabbing into it even while it's
      // scrolled out of view.
      onFocus={() => setHeaderHidden(false)}
    >
      {/* Ornamental top gradient */}
      <div className="h-[3px] w-full bg-gradient-to-r from-primary via-[#d4a843] to-primary va-gradient-animate" />
      <div className="border-b border-white/10 bg-[#0c4a6e] shadow-[0_4px_30px_rgba(2,132,199,0.07)]">
        <div className="absolute inset-0 va-pattern-dots pointer-events-none" />
        <div className="container relative mx-auto flex h-16 items-center justify-end gap-2 px-3 sm:px-4">
          {/* ICAR-style letterhead — white logo block, full-bleed left with a
              diagonal right edge. It spans BOTH header rows (the
              Admission/search line and the menu bar) at xl, like ICAR's
              letterhead, and stays white in BOTH themes so the dark crest
              always keeps its contrast. */}
          <div className="va-letterhead absolute top-0 bottom-0 xl:bottom-[-54px] left-0 flex max-w-[64%] xl:w-[42%] xl:max-w-none items-center gap-3 bg-white pl-3 pr-12 sm:pl-4">
          <Link href="/" className="relative flex items-center group shrink-0">
            <div className="absolute -inset-1 rounded-xl bg-gradient-to-br from-primary/5 to-blue-500/5 blur-lg opacity-0 group-hover:opacity-100 transition-opacity" />
            <Image
              src={logoSrc}
              alt="VetAcademia - Veterinary Education Platform"
              className="relative h-12 sm:h-14 xl:h-[76px] 2xl:h-[86px] w-auto object-contain object-left"
              width={160}
              height={56}
              priority
              onError={() => {
                if (logoSrc !== "/logo-vetacademia.png") setLogoSrc("/logo-vetacademia.png");
              }}
            />
          </Link>
            {/* Organisation identity — stacked name + tagline. Visible on
                mobile too (ICAR keeps the name on the letterhead row); the
                truncating lines keep it from crowding the menu trigger. */}
            <div className="min-w-0 border-l border-primary/10 pl-2 sm:pl-3">
              <p className="truncate text-[18px] font-extrabold leading-tight tracking-tight text-[#0c4a6e] xl:text-[26px] 2xl:text-[30px]">
                VetAcademia
              </p>
              <p className="truncate text-[12px] leading-tight text-muted-foreground dark:text-[#64748b] xl:text-[14px] 2xl:text-[15px]">
                Veterinary Education &amp; Exam Preparation
              </p>
            </div>
          </div>

          {/* Right cluster: Admission + account + theme + menu trigger.
              It sits on the navy band in both themes, so ghost controls
              carry explicit white text. */}
          <div className="relative flex shrink-0 items-center gap-1.5">
            <Link href="/admission" className="hidden sm:inline-flex">
              <Button>Admission</Button>
            </Link>

        {/* Auth Buttons / User Menu */}
        <div className="hidden lg:flex items-center gap-1.5 shrink-0">
          {isAuthed ? (
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-white hover:bg-white/10 outline-none">
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="text-xs">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="max-w-[120px] truncate">
                  {session.user?.name || session.user?.email}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={() => router.push(isAdmin ? "/admin" : "/dashboard")}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  {isAdmin ? "Admin Panel" : "Dashboard"}
                </DropdownMenuItem>
                {roleLinks.map((rl) => (
                  <DropdownMenuItem
                    key={rl.href}
                    onClick={() => router.push(rl.href)}
                    className="cursor-pointer"
                  >
                    {rl.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => signOut()}
                  className="flex items-center gap-2 text-red-600 focus:text-red-600 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" className="px-2 text-sm text-white hover:bg-white/10 hover:text-white">Sign in</Button>
              </Link>
              <Link href="/signup">
                <Button>Sign up</Button>
              </Link>
            </>
          )}
        </div>

        {/* Light/Dark switch — sticky header, so the control is reachable on
            every route (it used to live only on /syllabus/[programme]). */}
        <ThemeToggle tone="navy" />

        {/* Mobile Menu - Enhanced for Mobile */}
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger
            className="xl:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-[#0284c7] text-white shadow-md hover:shadow-lg active:scale-95 transition-all"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </SheetTrigger>
          <SheetContent side="right" className="w-[88vw] max-w-[360px] p-0 overflow-y-auto bg-gradient-to-b from-white via-white to-muted/10 dark:from-white/5 dark:via-white/5 [&>button:first-of-type]:hidden">
            <div className="flex flex-col min-h-full">
              {/* Sticky Header */}
              <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-xl dark:bg-white/5 border-b border-primary/5">
                <div className="h-[3px] w-full bg-gradient-to-r from-primary via-[#d4a843] to-primary" />
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="absolute -inset-1.5 rounded-xl bg-gradient-to-br from-primary/20 to-blue-500/10 blur-md" />
                      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-md ring-1 ring-primary/10">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/favicon-192x192.png" alt="VetAcademia" className="h-7 w-7 object-contain" loading="lazy" />
                      </div>
                    </div>
                    <div>
                      <p className="font-bold text-[15px] leading-tight flex items-center gap-1.5">VetAcademia <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /></p>
                      <p className="text-xs text-muted-foreground">Veterinary Education Hub</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <ThemeToggle tone="surface" />
                    <button onClick={() => setIsOpen(false)} aria-label="Close menu" className="flex h-11 w-11 items-center justify-center rounded-full bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors">
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Sticky Search — offset matches the sticky header height above
                  (3px gradient + 72px header row) so the two never overlap. */}
              <div className="sticky top-[75px] z-10 bg-white/95 backdrop-blur-xl dark:bg-white/5 p-3 border-b border-primary/5">
                <form onSubmit={handleSearch} className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search subjects..."
                    aria-label="Search subjects"
                    className="w-full pl-10 pr-4 h-11 rounded-xl border border-primary/10 bg-gradient-to-r from-muted/30 to-white dark:to-white/5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/20 shadow-sm"
                  />
                </form>
              </div>

              {/* Audience toggle (mobile) - UI preference only */}
              <div role="group" aria-label="Navigation mode" className="px-3 pt-3">
                <div className="flex items-center rounded-full border border-primary/15 bg-muted/60 p-0.5">
                  <button
                    type="button"
                    onClick={() => changeNavMode("student")}
                    aria-pressed={navMode === "student"}
                    className={`flex-1 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                      navMode === "student"
                        ? "bg-white text-primary shadow-sm ring-1 ring-primary/20"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => changeNavMode("vet")}
                    aria-pressed={navMode === "vet"}
                    className={`flex-1 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                      navMode === "vet"
                        ? "bg-white text-[#8a6d1b] shadow-sm ring-1 ring-[#d4a843]/50"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Vet
                  </button>
                </div>
                <p className="mt-1.5 px-1 text-[11px] text-muted-foreground">
                  {navMode === "vet"
                    ? "Practitioner links shown below."
                    : "Student links shown below."}
                </p>
              </div>

              <div className="space-y-1.5">
                <Link
                  href="/"
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-accent"
                  onClick={() => setIsOpen(false)}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Home className="h-4 w-4" />
                  </span>
                  Home
                </Link>
                <Link
                  href="/farmers"
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-accent"
                  onClick={() => setIsOpen(false)}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Tractor className="h-4 w-4" />
                  </span>
                  Animal Owner Corner
                </Link>
                {/* In vet mode the Vet Corner section below already opens with
                    the same /vets destination — avoid the duplicate row. */}
                {navMode !== "vet" && (
                  <Link
                    href="/vets"
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-accent"
                    onClick={() => setIsOpen(false)}
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <HeartPulse className="h-4 w-4" />
                    </span>
                    Vets
                  </Link>
                )}

                {navMode === "student" && (
                <MobileNavSection
                  title="Student Corner"
                  icon={GraduationCap}
                  open={!!expanded.programmes}
                  onToggle={() => toggleSection("programmes")}
                >
                  <Link
                    href={DIPLOMA_UMBRELLA.href}
                    className="flex items-center gap-2.5 rounded-lg bg-primary/[0.06] border border-primary/10 px-3 py-2 text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-white"
                    onClick={() => setIsOpen(false)}
                  >
                    <BookOpen className="h-4 w-4" />
                    {DIPLOMA_UMBRELLA.title}
                  </Link>
                    <p className="px-3 pt-2 text-[10px] font-bold tracking-[0.14em] uppercase text-muted-foreground/70">
                    Diploma tracks (state-wise)
                  </p>
                  {DIPLOMA_TRACKS.map((d) => (
                    <Link
                      key={d.slug}
                      href={diplomaHrefFor(d.slug)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      onClick={() => setIsOpen(false)}
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-[10px] font-extrabold text-primary">
                        {d.stateCode}
                      </span>
                      <span className="flex-1">
                        {d.short} • {d.state}
                        <span className="block text-[11px] text-muted-foreground truncate">{d.jobShort} • {d.fullName}</span>
                      </span>
                      {d.status === "live" ? (
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      ) : (
                        <span className="rounded-full bg-amber-100 px-1.5 py-px text-[9px] font-bold text-amber-700">soon</span>
                      )}
                    </Link>
                  ))}
                  <p className="px-3 pt-2 text-[10px] font-bold tracking-[0.14em] uppercase text-muted-foreground/70">
                    Degrees
                  </p>
                  {programmes.map((p) => (
                    <Link
                      key={p.name}
                      href={p.href}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      onClick={() => setIsOpen(false)}
                    >
                      <p.icon className="h-4 w-4 text-primary" />
                      {p.name}
                    </Link>
                  ))}
                  <Link
                    href="/syllabus"
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    onClick={() => setIsOpen(false)}
                  >
                    <BookOpenCheck className="h-4 w-4 text-primary" />
                    View All Syllabus
                  </Link>
                </MobileNavSection>
                )}

                {navMode === "vet" && (
                <div className="space-y-1">
                  <p className="px-3 pt-1 text-[10px] font-bold tracking-[0.14em] uppercase text-muted-foreground/70">
                    Vet Corner
                  </p>
                  {vetCornerLinks.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-accent"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <l.icon className="h-4 w-4" />
                      </span>
                      <span className="flex-1 min-w-0">
                        {l.label}
                        <span className="block text-[11px] font-normal text-muted-foreground truncate">
                          {l.desc}
                        </span>
                      </span>
                    </Link>
                  ))}
                  <p className="px-3 pt-1 text-[11px] text-muted-foreground">
                    Navigation mode only — your account role is unchanged.
                  </p>
                </div>
                )}

                <MobileNavSection
                  title="Examination"
                  icon={FileCheck}
                  open={!!expanded.exams}
                  onToggle={() => toggleSection("exams")}
                >
                  <Link
                    href="/examinations"
                    className="flex items-center gap-2.5 rounded-lg bg-primary/[0.06] border border-primary/10 px-3 py-2 text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-white"
                    onClick={() => setIsOpen(false)}
                  >
                    <FileCheck className="h-4 w-4" />
                    All Examinations
                  </Link>
                  <p className="px-3 pt-2 text-[10px] font-bold tracking-[0.14em] uppercase text-muted-foreground/70">
                    1 · Know the Exam — syllabus &amp; eligibility
                  </p>
                  {examCategories.map((c) => (
                    <Link
                      key={c.name}
                      href={c.href}
                      className="flex items-start gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-accent"
                      onClick={() => setIsOpen(false)}
                    >
                      <c.icon className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <span>
                        <span className="block">{c.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {c.desc}
                        </span>
                      </span>
                    </Link>
                  ))}
                  <p className="px-3 pt-2 text-[10px] font-bold tracking-[0.14em] uppercase text-muted-foreground/70">
                    2 · Prepare — track-wise practice
                  </p>
                  {prepCategories.map((c) => (
                    <Link
                      key={c.name}
                      href={c.href}
                      className="flex items-start gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-accent"
                      onClick={() => setIsOpen(false)}
                    >
                      <c.icon className="h-4 w-4 text-[#0c4a6e] dark:text-[#7dd3fc] mt-0.5 shrink-0" />
                      <span>
                        <span className="block">{c.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {c.desc}
                        </span>
                      </span>
                    </Link>
                  ))}
                  <p className="px-3 pt-2 text-[10px] font-bold tracking-[0.14em] uppercase text-muted-foreground/70">
                    Study Tools
                  </p>
                  {[
                    { href: "/mock-tests", label: "Mock Tests", icon: FileText },
                    { href: "/flashcards", label: "Flashcards", icon: BookMarked },
                    { href: "/papers", label: "Previous Year Papers", icon: FileCheck },
                    { href: "/study-materials", label: "Study Materials", icon: BookOpenCheck },
                    { href: "/live-classes", label: "Live Classes", icon: Radio },
                    { href: "/demo", label: "Free Demo", icon: Play },
                  ].map((t) => (
                    <Link key={t.href} href={t.href} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" onClick={() => setIsOpen(false)}>
                      <t.icon className="h-4 w-4 text-primary" /> {t.label}
                    </Link>
                  ))}
                </MobileNavSection>

                <MobileNavSection
                  title="Resources"
                  icon={Users}
                  open={!!expanded.resources}
                  onToggle={() => toggleSection("resources")}
                >
                  <Link href="/experts" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" onClick={() => setIsOpen(false)}>
                    <Users className="h-4 w-4 text-primary" /> Experts
                  </Link>
                  <Link href="/farmers/project-report" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" onClick={() => setIsOpen(false)}>
                    <FileText className="h-4 w-4 text-primary" /> Project Report
                  </Link>
                  <Link href="/community" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" onClick={() => setIsOpen(false)}>
                    <Users className="h-4 w-4 text-primary" /> Community
                  </Link>
                  <Link href="/catalog" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" onClick={() => setIsOpen(false)}>
                    <Library className="h-4 w-4 text-primary" /> The Catalog
                  </Link>
                  <Link href="/blog" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" onClick={() => setIsOpen(false)}>
                    <Newspaper className="h-4 w-4 text-primary" /> Blog
                  </Link>
                  <Link href="/books" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" onClick={() => setIsOpen(false)}>
                    <BookOpen className="h-4 w-4 text-primary" /> Books
                  </Link>
                  <Link href="/testimonials" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" onClick={() => setIsOpen(false)}>
                    <Star className="h-4 w-4 text-primary" /> Success Stories
                  </Link>
                </MobileNavSection>

                <MobileNavSection
                  title="About"
                  icon={Info}
                  open={!!expanded.about}
                  onToggle={() => toggleSection("about")}
                >
                  <Link href="/about" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" onClick={() => setIsOpen(false)}>
                    <Info className="h-4 w-4 text-primary" /> About Us
                  </Link>
                  <Link href="/pricing" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" onClick={() => setIsOpen(false)}>
                    <IndianRupee className="h-4 w-4 text-primary" /> Pricing
                  </Link>
                  <Link href="/contact" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" onClick={() => setIsOpen(false)}>
                    <Phone className="h-4 w-4 text-primary" /> Contact Us
                  </Link>
                  <Link href="/faqs" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" onClick={() => setIsOpen(false)}>
                    <FileQuestion className="h-4 w-4 text-primary" /> FAQs
                  </Link>
                  <Link href="/help" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" onClick={() => setIsOpen(false)}>
                    <LifeBuoy className="h-4 w-4 text-primary" /> Help Center
                  </Link>
                </MobileNavSection>

                <Link
                  href="/admission"
                  className="flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                  onClick={() => setIsOpen(false)}
                >
                  <FileText className="h-4 w-4" />
                  Admission
                </Link>

                <div className="rounded-xl border border-primary/10 bg-muted/30 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground text-center">
                    Connect with us
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <a
                      href="https://www.facebook.com/profile.php?id=61593778203571"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center rounded-lg bg-[#1877F2] px-2 py-2 text-xs font-semibold text-white"
                    >
                      Facebook
                    </a>
                    <a
                      href="https://www.instagram.com/vetacademia.india/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center rounded-lg bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] px-2 py-2 text-xs font-semibold text-white"
                    >
                      Instagram
                    </a>
                    <a
                      href="https://wa.me/918949929291?text=Hi%20VetAcademia%2C%20I%20need%20help%20with%20my%20preparation"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center rounded-lg bg-[#25D366] px-2 py-2 text-xs font-semibold text-white"
                    >
                      WhatsApp
                    </a>
                    <Link
                      href="/community"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center justify-center rounded-lg bg-[#229ED9] px-2 py-2 text-xs font-semibold text-white"
                    >
                      Telegram Groups
                    </Link>
                  </div>
                </div>
              </div>

              <div className="sticky bottom-0 mt-auto border-t bg-white/98 dark:bg-white/5 backdrop-blur-xl p-4 space-y-3 shadow-[0_-8px_30px_rgba(0,0,0,0.08)]">
                {isAuthed ? (
                  <>
                    <Link
                      href={isAdmin ? "/admin" : "/dashboard"}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-primary to-[#0284c7] text-white px-4 py-3 text-sm font-bold shadow-md hover:shadow-lg transition-all"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 backdrop-blur text-white">
                        <LayoutDashboard className="h-4 w-4" />
                      </span>
                      {isAdmin ? "Admin Panel" : "Dashboard"}
                      <ArrowRight className="h-4 w-4 ml-auto" />
                    </Link>
                    {roleLinks.length > 0 && (
                      <div className="grid grid-cols-2 gap-2">
                        {roleLinks.map((rl) => (
                          <Link
                            key={rl.href}
                            href={rl.href}
                            onClick={() => setIsOpen(false)}
                            className="block px-3 py-2.5 rounded-xl text-xs font-medium text-center bg-muted/50 border border-primary/5 hover:bg-primary hover:text-white hover:border-primary transition-colors"
                          >
                            {rl.label}
                          </Link>
                        ))}
                      </div>
                    )}
                    <Button
                      variant="outline"
                      className="w-full rounded-xl border-primary/10 hover:bg-red-50 hover:text-red-600 hover:border-red-200 h-11"
                      onClick={() => {
                        setIsOpen(false);
                        signOut();
                      }}
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign Out
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="rounded-xl bg-gradient-to-br from-primary/[0.06] to-blue-50/30 border border-primary/10 p-3">
                      <p className="text-xs font-bold text-primary text-center">Join 10,000+ Students</p>
                      <p className="text-[11px] text-muted-foreground text-center mt-1">Start your veterinary journey today</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Link href="/login" onClick={() => setIsOpen(false)}>
                        <Button variant="outline" className="w-full rounded-xl h-11 border-primary/15">
                          Sign in
                        </Button>
                      </Link>
                      <Link href="/signup" onClick={() => setIsOpen(false)}>
                        <Button className="w-full rounded-xl h-11 bg-gradient-to-r from-primary to-[#0284c7] shadow-md">Sign up</Button>
                      </Link>
                    </div>
                  </>
                )}
                <p className="text-center text-[11px] text-muted-foreground flex items-center justify-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-emerald-500 animate-pulse" /> Secure • Trusted by 10K+
                </p>
              </div>
            </div>
          </SheetContent>
          </Sheet>

          {/* Global Search — on the Admission/sign-in line (ICAR keeps the
              search control on the utility line, not in the menu row). */}
          <form
            onSubmit={handleSearch}
            className="hidden shrink-0 items-center relative xl:flex"
          >
            <Search className="absolute left-3 z-10 h-4 w-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              aria-label="Search subjects"
              className="h-9 w-40 rounded-l-md rounded-r-none border border-input border-r-0 bg-white dark:bg-white/5 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#d4a843] 2xl:w-56"
            />
            <button
              type="submit"
              className="h-9 shrink-0 rounded-r-md bg-[#d4a843] px-4 text-sm font-bold text-[#0c4a6e] transition-colors hover:bg-[#e0b95a]"
            >
              Search
            </button>
          </form>
          </div>
        </div>
      </div>
      {/* Menu bar — ICAR-style deep-blue strip, menus right-aligned (the
          search control lives on the line above) */}
      <div className="hidden border-t border-white/10 bg-[#0c4a6e] xl:block">
        <div className="container relative mx-auto flex h-[52px] items-center justify-end gap-4 px-3 sm:px-4">
          {/* Desktop Navigation */}
          {/* Compact bar from xl: only the core menus + "More". The full set
              (Animal Owner, Vets, Resources, About) returns at 2xl, where the
              bar has room for it. Home lives on the logo. */}
          <nav className="va-menubar hidden xl:flex items-center gap-1 min-w-0">
            <div className="hidden 2xl:flex items-center gap-1">
              <Link href="/farmers">
                <Button variant="ghost" className="gap-1.5 px-2.5 text-[13px] xl:text-sm"><Tractor className="h-4 w-4" />Animal Owner</Button>
              </Link>
              {/* Hidden in vet mode — the Vet Corner dropdown already opens with
                  the same /vets destination. */}
              {navMode !== "vet" && (
                <Link href="/vets">
                  <Button variant="ghost" className="gap-1.5 px-2.5 text-[13px] xl:text-sm"><HeartPulse className="h-4 w-4" />Vets</Button>
                </Link>
              )}
            </div>

            {/* Audience toggle: Student <-> Vet (practitioner). UI preference only. */}
            <div
              role="group"
              aria-label="Navigation mode"
              className="hidden xl:flex items-center rounded-full border border-primary/15 bg-muted/60 p-0.5 ml-1 shrink-0"
            >
              <button
                type="button"
                onClick={() => changeNavMode("student")}
                aria-pressed={navMode === "student"}
                title="Student navigation"
                className={`rounded-full px-2.5 py-1 text-[12px] font-bold transition-colors ${
                  navMode === "student"
                    ? "bg-white text-primary shadow-sm ring-1 ring-primary/20"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => changeNavMode("vet")}
                aria-pressed={navMode === "vet"}
                title="Practitioner (vet) navigation"
                className={`rounded-full px-2.5 py-1 text-[12px] font-bold transition-colors ${
                  navMode === "vet"
                    ? "bg-white text-red-600 shadow-sm ring-1 ring-red-200"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Vet
              </button>
            </div>

            {/* Programmes - Student Corner, hidden while the toggle is on Vet */}
            {navMode === "student" && (
            <div
              className="group relative"
              onMouseEnter={() => setMenu("programmes", true)}
              onMouseLeave={() => setMenu("programmes", false)}
              onFocus={() => setMenu("programmes", true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setMenu("programmes", false);
              }}
            >
              <Button variant="ghost" className="gap-1.5 px-2.5 text-[13px] xl:text-sm" aria-haspopup="true" aria-expanded={!!openMenus["programmes"]}>
                <GraduationCap className="h-4 w-4" />
                Student Corner
              </Button>
              <div onClick={closeAllMenus} className={`absolute right-0 top-full z-50 pt-3 w-[560px] max-w-[calc(100vw-2rem)] transition-all duration-300 ease-out ${openMenus["programmes"] ? "opacity-100 visible translate-y-0" : "opacity-0 invisible translate-y-2"}`}>
                <div className="rounded-[1.25rem] border border-primary/10 bg-white/95 backdrop-blur-xl shadow-[0_20px_60px_-15px_rgba(2,132,199,0.3)] overflow-hidden dark:text-[#101921]">
                <div className="absolute top-3 left-0 right-0 h-[3px] bg-gradient-to-r from-primary via-[#d4a843] to-primary" />
                <div className="absolute inset-0 top-3 opacity-[0.02]" style={{ backgroundImage: `radial-gradient(circle at 1px 1px, #0284c7 1px, transparent 0)`, backgroundSize: "16px 16px" }} />
                <div className="relative bg-gradient-to-br from-primary/[0.07] via-white to-blue-50/30 p-4 border-b border-primary/5 mt-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-[#0284c7] text-white shadow-md">
                        <Crown className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] uppercase text-primary">Academic Programmes <Sparkles className="h-3 w-3 text-[#d4a843]" /></p>
                        <p className="text-xs text-muted-foreground">Diploma basket (10 states) + 3 Degrees</p>
                      </div>
                    </div>
                    {/* Diploma hub pill removed — the umbrella card directly below
                        already links to the same /diplomas destination. */}
                  </div>
                </div>
                <div className="relative grid sm:grid-cols-[1.2fr_1fr] gap-0 max-h-[420px] overflow-y-auto">
                  {/* Diploma group */}
                  <div className="p-2.5 sm:border-r border-primary/5">
                    <Link href={DIPLOMA_UMBRELLA.href} onClick={closeAllMenus} className="group/umb flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-primary/[0.08] to-blue-50/40 border border-primary/10 px-3 py-2.5 hover:border-primary/25 transition-all">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-[#0284c7] text-white shadow-md">
                        <BookOpen className="h-4 w-4" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-bold group-hover/umb:text-primary">{DIPLOMA_UMBRELLA.title}</span>
                        <span className="block text-[11px] text-muted-foreground">10 states • AHDP live • common core + state GK</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-primary" />
                    </Link>
                    <div className="mt-2 grid grid-cols-1 gap-1">
                      {DIPLOMA_TRACKS.map((d) => (
                        <Link
                          key={d.slug}
                          href={diplomaHrefFor(d.slug)}
                          onClick={closeAllMenus}
                          title={d.fullName}
                          className="group/item flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 border border-transparent hover:border-primary/10 hover:bg-gradient-to-r hover:from-primary/[0.06] hover:to-blue-50/40 transition-all"
                        >
                          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold border ${d.status === "live" ? "bg-emerald-600 text-white border-emerald-600" : "bg-primary/10 text-primary border-primary/10 group-hover/item:bg-primary group-hover/item:text-white"}`}>
                            {d.short.slice(0, 2)}
                          </span>
                          <span className="flex-1 min-w-0">
                            <span className="block truncate text-[13px] font-semibold group-hover/item:text-primary">
                              {d.short} <span className="font-normal text-muted-foreground">• {d.state}</span>
                            </span>
                            <span className="block truncate text-[11px] text-muted-foreground">{d.jobShort} • {d.fullName.length > 30 ? d.fullName.slice(0, 30) + "…" : d.fullName}</span>
                          </span>
                          {d.status === "live" ? (
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                          ) : (
                            <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-px text-[9px] font-bold text-amber-700">soon</span>
                          )}
                        </Link>
                      ))}
                    </div>
                  </div>
                  {/* Degree group */}
                  <div className="p-2.5 space-y-1">
                    <p className="px-1 pb-1 text-[10px] font-bold tracking-[0.14em] uppercase text-muted-foreground/70">Degrees</p>
                    {programmes.map((p) => (
                      <Link
                        key={p.name}
                        href={p.href}
                        onClick={closeAllMenus}
                        className="group/item flex items-center gap-3 rounded-xl px-3 py-2.5 border border-transparent hover:border-primary/10 hover:bg-gradient-to-r hover:from-primary/[0.06] hover:to-blue-50/40 hover:shadow-sm transition-all"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-blue-500/10 border border-primary/10 text-primary group-hover/item:bg-gradient-to-br group-hover/item:from-primary group-hover/item:to-[#0284c7] group-hover/item:text-white group-hover/item:border-transparent group-hover/item:shadow-md transition-all">
                          <p.icon className="h-4 w-4" />
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 text-sm font-semibold group-hover/item:text-primary transition-colors">
                            {p.name}
                            <ArrowRight className="h-3 w-3 opacity-0 -translate-x-1 group-hover/item:opacity-100 group-hover/item:translate-x-0 transition-all text-primary" />
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {p.name === "B.V.Sc & A.H." ? "Undergraduate Degree" : p.name === "M.V.Sc" ? "Postgraduate Specialization" : "Doctoral Research"}
                          </div>
                        </div>
                        <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] opacity-60 group-hover/item:opacity-100 transition-opacity" />
                      </Link>
                    ))}
                    <Link href="/examinations/paravet-jobs" onClick={closeAllMenus} className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 transition-colors">
                      <Tractor className="h-3.5 w-3.5" /> Diploma → 10 state posts (LSA • VLDA • AVFO…)
                    </Link>
                  </div>
                </div>
                <div className="relative p-2.5 pt-0">
                  <div className="h-px bg-gradient-to-r from-transparent via-primary/10 to-transparent my-2" />
                  <Link
                    href="/syllabus"
                    onClick={closeAllMenus}
                    className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary via-[#0284c7] to-[#0c4a6e] text-white px-4 py-2.5 text-sm font-bold shadow-lg hover:shadow-xl hover:from-primary/90 transition-all group/btn"
                  >
                    <BookOpenCheck className="h-4 w-4" />
                    View All Syllabus
                    <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-1" />
                  </Link>
                  <p className="text-center text-[11px] text-muted-foreground mt-2 flex items-center justify-center gap-1.5">
                    <span className="h-1 w-1 rounded-full bg-emerald-500 animate-pulse" /> 100+ Subjects • Live Access
                  </p>
                </div>
              </div>
            </div>
            </div>
            )}

            {/* Vet Corner - practitioner menu shown while the toggle is on Vet */}
            {navMode === "vet" && (
            <div
              className="group relative"
              onMouseEnter={() => setMenu("vetcorner", true)}
              onMouseLeave={() => setMenu("vetcorner", false)}
              onFocus={() => setMenu("vetcorner", true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setMenu("vetcorner", false);
              }}
            >
              <Button variant="ghost" className="gap-1.5 px-2.5 text-[13px] xl:text-sm" aria-haspopup="true" aria-expanded={!!openMenus["vetcorner"]}>
                <HeartPulse className="h-4 w-4" />
                Vet Corner
              </Button>
              <div onClick={closeAllMenus} className={`absolute right-0 top-full z-50 pt-3 w-[400px] max-w-[calc(100vw-2rem)] rounded-[1.25rem] border border-primary/10 bg-white/95 backdrop-blur-xl shadow-[0_20px_60px_-15px_rgba(2,132,199,0.3)] overflow-hidden dark:text-[#101921] transition-all duration-300 ease-out ${openMenus["vetcorner"] ? "opacity-100 visible translate-y-0" : "opacity-0 invisible translate-y-2"}`}>
                <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#0c4a6e] via-[#d4a843] to-[#0284c7]" />
                <div className="relative bg-gradient-to-br from-primary/[0.06] via-white to-primary/[0.02] p-4 border-b border-primary/5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#0c4a6e] to-[#0284c7] text-white shadow-md">
                      <Stethoscope className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] uppercase text-[#0c4a6e]">Practitioner Corner <Sparkles className="h-3 w-3 text-[#d4a843]" /></p>
                      <p className="text-xs text-muted-foreground">Clinical tools, drugs, experts &amp; cases</p>
                    </div>
                  </div>
                </div>
                <div className="relative p-2.5 space-y-1">
                  {vetCornerLinks.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={closeAllMenus}
                      className="group/item flex items-center gap-3 rounded-xl px-3 py-2.5 border border-transparent hover:border-primary/10 hover:bg-gradient-to-r hover:from-primary/[0.06] hover:to-primary/[0.02] hover:shadow-sm transition-all"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-primary/10 shadow-sm text-primary group-hover/item:bg-gradient-to-br group-hover/item:from-[#0c4a6e] group-hover/item:to-[#0284c7] group-hover/item:text-white group-hover/item:border-transparent transition-all">
                        <l.icon className="h-4 w-4" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-semibold group-hover/item:text-[#0c4a6e] transition-colors">
                          {l.label}
                          <ArrowRight className="h-3 w-3 opacity-0 -translate-x-1 group-hover/item:opacity-100 group-hover/item:translate-x-0 transition-all text-primary" />
                        </div>
                        <div className="text-xs text-muted-foreground">{l.desc}</div>
                      </div>
                    </Link>
                  ))}
                </div>
                <div className="relative p-2.5 bg-gradient-to-r from-primary/[0.05] to-transparent border-t border-primary/5">
                  <p className="text-[11px] text-muted-foreground">
                    Navigation mode only — it does not change your account role or permissions.
                  </p>
                </div>
              </div>
            </div>
            )}

            {/* Examination — the single, dedicated exam menu. Merges the old
                "Prepare" and "Exams" options so a user traces one exam in one
                place: step 1 finds the exam (syllabus & eligibility), step 2
                picks the matching preparation track, then the study tools. */}
            <div
              className="group relative"
              onMouseEnter={() => setMenu("examination", true)}
              onMouseLeave={() => setMenu("examination", false)}
              onFocus={() => setMenu("examination", true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setMenu("examination", false);
              }}
            >
              <Button variant="ghost" className="gap-1.5 px-2.5 text-[13px] xl:text-sm" aria-haspopup="true" aria-expanded={!!openMenus["examination"]} title="Examination — exam info, syllabus & preparation">
                <FileCheck className="h-4 w-4" />
                Examination
              </Button>
              <div onClick={closeAllMenus} className={`absolute right-0 top-full z-50 pt-3 w-[660px] max-w-[calc(100vw-2rem)] rounded-[1.25rem] border border-primary/10 bg-white/95 backdrop-blur-xl shadow-[0_20px_60px_-15px_rgba(2,132,199,0.3)] overflow-hidden dark:text-[#101921] transition-all duration-300 ease-out ${openMenus["examination"] ? "opacity-100 visible translate-y-0" : "opacity-0 invisible translate-y-2"}`}>
                <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#0c4a6e] via-[#d4a843] to-[#0284c7]" />
                {/* Header */}
                <div className="relative bg-gradient-to-br from-primary/[0.06] via-white to-primary/[0.02] p-4 border-b border-primary/5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#0c4a6e] to-[#0284c7] text-white shadow-md">
                        <FileCheck className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] uppercase text-[#0c4a6e]">Examination <Sparkles className="h-3 w-3 text-[#d4a843]" /></p>
                        <p className="text-xs text-muted-foreground">Exam info, syllabus &amp; preparation — every track in one place</p>
                      </div>
                    </div>
                    <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#d4a843] text-[#0c4a6e] px-2.5 py-1 text-[10px] font-bold shadow-sm">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#0c4a6e] animate-pulse" /> 410+ PYQs
                    </span>
                  </div>
                </div>
                {/* Body — step 1 (find the exam) | step 2 (prepare) + tools */}
                <div className="relative grid grid-cols-[1.15fr_1fr] max-h-[460px] overflow-y-auto">
                  <div className="p-2.5 border-r border-primary/5 min-w-0">
                    <p className="px-1 pb-1.5 text-[10px] font-bold tracking-[0.08em] uppercase text-[#0c4a6e] flex items-center gap-1.5">
                      <span className="h-1 w-4 shrink-0 rounded-full bg-[#d4a843]" />
                      1 · Know the Exam — syllabus &amp; eligibility
                    </p>
                    {examCategories.map((c) => (
                      <Link
                        key={c.name}
                        href={c.href}
                        onClick={closeAllMenus}
                        className="group/item flex items-center gap-2.5 rounded-lg px-2 py-1.5 border border-transparent hover:border-primary/10 hover:bg-gradient-to-r hover:from-primary/[0.06] hover:to-primary/[0.02] transition-all"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white border border-primary/10 shadow-sm text-primary group-hover/item:bg-gradient-to-br group-hover/item:from-primary group-hover/item:to-[#0284c7] group-hover/item:text-white group-hover/item:border-transparent transition-all">
                          <c.icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-[13px] font-semibold leading-tight group-hover/item:text-primary transition-colors">{c.name}</span>
                          <span className="block truncate text-[11px] text-muted-foreground">{c.desc}</span>
                        </span>
                        <ArrowRight className="h-3 w-3 shrink-0 text-primary opacity-0 -translate-x-1 group-hover/item:opacity-100 group-hover/item:translate-x-0 transition-all" />
                      </Link>
                    ))}
                  </div>
                  <div className="p-2.5 space-y-1 min-w-0">
                    <p className="px-1 pb-1.5 text-[10px] font-bold tracking-[0.08em] uppercase text-[#0c4a6e] flex items-center gap-1.5">
                      <span className="h-1 w-4 shrink-0 rounded-full bg-[#d4a843]" />
                      2 · Prepare — track-wise practice
                    </p>
                    {prepCategories.map((c) => (
                      <Link
                        key={c.name}
                        href={c.href}
                        onClick={closeAllMenus}
                        className="group/item flex items-center gap-2.5 rounded-lg px-2 py-1.5 border border-transparent hover:border-primary/10 hover:bg-gradient-to-r hover:from-primary/[0.06] hover:to-primary/[0.02] transition-all"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white border border-primary/10 shadow-sm text-[#0c4a6e] group-hover/item:bg-gradient-to-br group-hover/item:from-[#0c4a6e] group-hover/item:to-[#0284c7] group-hover/item:text-white group-hover/item:border-transparent transition-all">
                          <c.icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-[13px] font-semibold leading-tight group-hover/item:text-[#0c4a6e] transition-colors">{c.name}</span>
                          <span className="block truncate text-[11px] text-muted-foreground">{c.desc}</span>
                        </span>
                        <ArrowRight className="h-3 w-3 shrink-0 text-[#d4a843] opacity-0 -translate-x-1 group-hover/item:opacity-100 group-hover/item:translate-x-0 transition-all" />
                      </Link>
                    ))}
                    <div className="flex items-center gap-2 pt-1.5 pb-0.5">
                      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary/10 to-transparent" />
                      <span className="text-[10px] font-bold tracking-[0.16em] uppercase text-muted-foreground/60">Study Tools</span>
                      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary/10 to-transparent" />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { href: "/mock-tests", label: "Mock Tests", icon: FileText, color: "from-[#0c4a6e] to-[#0284c7]" },
                        { href: "/flashcards", label: "Flashcards", icon: BookMarked, color: "from-[#0284c7] to-[#0ea5e9]" },
                        { href: "/papers", label: "PYQ Papers", icon: FileCheck, color: "from-[#d4a843] to-[#b8862b]" },
                        { href: "/study-materials", label: "Materials", icon: BookOpenCheck, color: "from-[#0369a1] to-[#0c4a6e]" },
                        { href: "/live-classes", label: "Live Classes", icon: Radio, color: "from-[#0e7490] to-[#0284c7]" },
                        { href: "/demo", label: "Free Demo", icon: Play, color: "from-primary to-[#0284c7]" },
                      ].map((t) => (
                        <Link key={t.href} href={t.href} onClick={closeAllMenus} className="group/tool flex flex-col items-center gap-1.5 rounded-xl border border-primary/5 bg-white p-2.5 hover:border-primary/15 hover:shadow-sm hover:bg-gradient-to-br hover:from-primary/[0.04] hover:to-transparent transition-all text-center">
                          <span className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${t.color} text-white shadow-sm group-hover/tool:scale-105 transition-transform`}>
                            <t.icon className="h-4 w-4" />
                          </span>
                          <span className="text-[11px] font-bold leading-tight">{t.label}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
                {/* Footer — both hubs side by side + the diploma→state-posts bridge */}
                <div className="relative p-2.5 bg-gradient-to-r from-primary/[0.04] via-blue-50/20 to-transparent border-t border-primary/5 space-y-2">
                  <p className="rounded-xl bg-[#f4f9fd] border border-[#cfe3f2] px-3 py-2 text-[11px] font-medium text-[#0c4a6e]">
                    Diploma? <Link href="/diplomas" onClick={closeAllMenus} className="font-bold underline">10 state diplomas</Link> → <Link href="/examinations/paravet-jobs" onClick={closeAllMenus} className="font-bold underline">10 state posts</Link> (LSA • VLDA • AVFO • Pharmacist • VFA) — one common core.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Link href="/examinations" onClick={closeAllMenus} className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0c4a6e] to-[#0369a1] text-white px-3 py-2.5 text-xs font-bold shadow-md hover:shadow-lg transition-all">
                      <FileCheck className="h-3.5 w-3.5" /> All Examinations
                    </Link>
                    <Link href="/prepare" onClick={closeAllMenus} className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0ea5e9] text-white px-3 py-2.5 text-xs font-bold shadow-md hover:shadow-lg transition-all">
                      <Beaker className="h-3.5 w-3.5" /> Preparation Hub
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Resources — 2xl only; the compact "More" menu covers it below */}
            <div
              className="hidden 2xl:block group relative"
              onMouseEnter={() => setMenu("resources", true)}
              onMouseLeave={() => setMenu("resources", false)}
              onFocus={() => setMenu("resources", true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setMenu("resources", false);
              }}
            >
              <Button variant="ghost" className="gap-1.5 px-2.5 text-[13px] xl:text-sm" aria-haspopup="true" aria-expanded={!!openMenus["resources"]}>
                <Users className="h-4 w-4" />
                Resources
              </Button>
              <div onClick={closeAllMenus} className={`absolute right-0 top-full z-50 pt-3 w-[420px] max-w-[calc(100vw-2rem)] rounded-[1.25rem] border border-primary/10 bg-white/95 backdrop-blur-xl shadow-[0_20px_60px_-15px_rgba(2,132,199,0.3)] overflow-hidden dark:text-[#101921] transition-all duration-300 ease-out ${openMenus["resources"] ? "opacity-100 visible translate-y-0" : "opacity-0 invisible translate-y-2"}`}>
                <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#0c4a6e] via-[#d4a843] to-[#0284c7]" />
                <div className="relative bg-gradient-to-br from-primary/[0.06] via-white to-primary/[0.02] p-4 border-b border-primary/5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#0c4a6e] to-[#0284c7] text-white shadow-md">
                      <Gem className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] uppercase text-[#0c4a6e]">Resources • Community & Content <Sparkles className="h-3 w-3 text-[#d4a843]" /></p>
                      <p className="text-xs text-muted-foreground">Experts • Community • Blog • Books</p>
                    </div>
                  </div>
                </div>
                <div className="relative p-3 grid grid-cols-2 gap-3">
                  <div>
                    <p className="px-1 pb-2 text-[10px] font-bold tracking-[0.14em] uppercase text-muted-foreground/70 flex items-center gap-1.5"><span className="h-1 w-4 rounded-full bg-[#d4a843]" /> Community</p>
                    <div className="space-y-1">
                      {[
                        { href: "/experts", label: "Experts", icon: Users, desc: "1:1 Consult" },
                        { href: "/community", label: "Community", icon: Users, desc: "Join Now" },
                      ].map((l) => (
                        <Link key={l.href} href={l.href} className="group/item flex items-center gap-2.5 rounded-xl px-2.5 py-2 border border-transparent hover:border-primary/10 hover:bg-gradient-to-r hover:from-primary/[0.06] hover:to-primary/[0.02] hover:shadow-sm transition-all">
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 border border-primary/10 text-[#0c4a6e] group-hover/item:bg-gradient-to-br group-hover/item:from-[#0c4a6e] group-hover/item:to-[#0284c7] group-hover/item:text-white transition-all">
                            <l.icon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-xs font-bold group-hover/item:text-[#0c4a6e] transition-colors">{l.label}</div>
                            <div className="text-[11px] text-muted-foreground">{l.desc}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="px-1 pb-2 text-[10px] font-bold tracking-[0.14em] uppercase text-muted-foreground/70 flex items-center gap-1.5"><span className="h-1 w-4 rounded-full bg-[#d4a843]" /> Content</p>
                    <div className="space-y-1">
                      {[
                        { href: "/catalog", label: "The Catalog", icon: Library, desc: "All subjects · drawer by drawer" },
                        { href: "/blog", label: "Blog", icon: Newspaper, desc: "Tips & Guides" },
                        { href: "/books", label: "Books", icon: BookOpen, desc: "Recommended" },
                        { href: "/testimonials", label: "Success Stories", icon: Star, desc: "4.8★ Reviews" },
                      ].map((l) => (
                        <Link key={l.href} href={l.href} className="group/item flex items-center gap-2.5 rounded-xl px-2.5 py-2 border border-transparent hover:border-primary/10 hover:bg-gradient-to-r hover:from-primary/[0.06] hover:to-primary/[0.02] hover:shadow-sm transition-all">
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 border border-primary/10 text-[#0c4a6e] group-hover/item:bg-gradient-to-br group-hover/item:from-[#0c4a6e] group-hover/item:to-[#0284c7] group-hover/item:text-white transition-all">
                            <l.icon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-xs font-bold group-hover/item:text-[#0c4a6e] transition-colors">{l.label}</div>
                            <div className="text-[11px] text-muted-foreground">{l.desc}</div>
                          </div>
                        </Link>
                      ))}
                      <Link href="/demo" className="mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-[#0284c7] text-white py-2 text-xs font-bold shadow-md hover:shadow-lg transition-all">
                        <Play className="h-3.5 w-3.5" /> Free Demo
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* About — 2xl only; the compact "More" menu covers it below */}
            <div
              className="hidden 2xl:block group relative"
              onMouseEnter={() => setMenu("about", true)}
              onMouseLeave={() => setMenu("about", false)}
              onFocus={() => setMenu("about", true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setMenu("about", false);
              }}
            >
              <Button variant="ghost" className="gap-1.5 px-2.5 text-[13px] xl:text-sm" aria-haspopup="true" aria-expanded={!!openMenus["about"]}>
                <Info className="h-4 w-4" />
                About
              </Button>
              <div onClick={closeAllMenus} className={`absolute right-0 top-full z-50 pt-3 w-[340px] max-w-[calc(100vw-2rem)] rounded-[1.25rem] border border-primary/10 bg-white/95 backdrop-blur-xl shadow-[0_20px_60px_-15px_rgba(2,132,199,0.3)] overflow-hidden dark:text-[#101921] transition-all duration-300 ease-out ${openMenus["about"] ? "opacity-100 visible translate-y-0" : "opacity-0 invisible translate-y-2"}`}>
                <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-primary via-[#d4a843] to-blue-600" />
                <div className="relative bg-gradient-to-br from-primary/[0.06] via-white to-[#d4a843]/10 p-4 border-b border-primary/5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-[#0284c7] text-white shadow-md">
                      <Info className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] uppercase text-primary">About VetAcademia <Crown className="h-3 w-3 text-[#d4a843]" /></p>
                      <p className="text-xs text-muted-foreground">Learn • Pricing • Support</p>
                    </div>
                  </div>
                </div>
                <div className="relative p-2.5 space-y-1">
                  <Link href="/about" className="group/item flex items-center gap-3 rounded-xl px-3 py-2.5 border border-transparent hover:border-primary/10 hover:bg-gradient-to-r hover:from-primary/[0.06] hover:to-[#d4a843]/10 hover:shadow-sm transition-all">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 border border-blue-500/15 text-blue-600 group-hover/item:bg-blue-600 group-hover/item:text-white transition-all"><Info className="h-4 w-4" /></span>
                    <div className="flex-1"><div className="text-sm font-semibold group-hover/item:text-primary transition-colors">About Us</div><div className="text-xs text-muted-foreground">Our story & mission</div></div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover/item:opacity-100 transition-opacity" />
                  </Link>
                  <Link href="/pricing" className="group/item flex items-center gap-3 rounded-xl px-3 py-2.5 border border-transparent hover:border-primary/10 hover:bg-gradient-to-r hover:from-primary/[0.06] hover:to-primary/[0.02] hover:shadow-sm transition-all">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#d4a843]/15 border border-[#d4a843]/25 text-[#8a6d1b] group-hover/item:bg-gradient-to-br group-hover/item:from-[#d4a843] group-hover/item:to-[#b8862b] group-hover/item:text-white transition-all"><IndianRupee className="h-4 w-4" /></span>
                    <div className="flex-1"><div className="text-sm font-semibold group-hover/item:text-[#0c4a6e] transition-colors">Pricing</div><div className="text-xs text-muted-foreground">Affordable plans</div></div>
                    <span className="rounded-full bg-[#d4a843] text-[#0c4a6e] text-[10px] font-bold px-2 py-0.5">Save 20%</span>
                  </Link>
                  <Link href="/contact" className="group/item flex items-center gap-3 rounded-xl px-3 py-2.5 border border-transparent hover:border-primary/10 hover:bg-gradient-to-r hover:from-primary/[0.06] hover:to-primary/[0.02] hover:shadow-sm transition-all">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 border border-primary/15 text-[#0c4a6e] group-hover/item:bg-[#0c4a6e] group-hover/item:text-white transition-all"><Phone className="h-4 w-4" /></span>
                    <div className="flex-1"><div className="text-sm font-semibold group-hover/item:text-[#0c4a6e] transition-colors">Contact Us</div><div className="text-xs text-muted-foreground">We reply in 2h</div></div>
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  </Link>
                  <Link href="/faqs" className="group/item flex items-center gap-3 rounded-xl px-3 py-2.5 border border-transparent hover:border-primary/10 hover:bg-gradient-to-r hover:from-primary/[0.06] hover:to-primary/[0.02] hover:shadow-sm transition-all">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 border border-primary/15 text-[#0284c7] group-hover/item:bg-[#0284c7] group-hover/item:text-white transition-all"><FileQuestion className="h-4 w-4" /></span>
                    <div className="flex-1"><div className="text-sm font-semibold group-hover/item:text-[#0c4a6e] transition-colors">FAQs</div><div className="text-xs text-muted-foreground">Quick answers</div></div>
                  </Link>
                  <Link href="/help" className="group/item flex items-center gap-3 rounded-xl px-3 py-2.5 border border-transparent hover:border-primary/10 hover:bg-gradient-to-r hover:from-primary/[0.06] hover:to-primary/[0.02] hover:shadow-sm transition-all">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 border border-primary/15 text-[#0e7490] group-hover/item:bg-[#0e7490] group-hover/item:text-white transition-all"><LifeBuoy className="h-4 w-4" /></span>
                    <div className="flex-1"><div className="text-sm font-semibold group-hover/item:text-[#0c4a6e] transition-colors">Help Center</div><div className="text-xs text-muted-foreground">Guides & support</div></div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover/item:opacity-100 transition-opacity" />
                  </Link>
                </div>
                <div className="p-2.5 bg-gradient-to-r from-primary/[0.03] to-[#d4a843]/10 border-t border-primary/5">
                  <Link href="/contact" className="flex items-center justify-center gap-2 rounded-xl bg-white border border-primary/10 px-3 py-2 text-xs font-bold hover:border-primary/20 hover:shadow-sm transition-all">
                    <Phone className="h-3.5 w-3.5 text-primary" /> Need help? Contact us
                  </Link>
                </div>
              </div>
            </div>

            {/* Compact "More" menu — below 2xl this holds everything that the
                full bar (Animal Owner, Vets, Resources, About) shows, so the
                header never runs into search / Admission / sign-in. */}
            <div
              className="2xl:hidden group relative"
              onMouseEnter={() => setMenu("more", true)}
              onMouseLeave={() => setMenu("more", false)}
              onFocus={() => setMenu("more", true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setMenu("more", false);
              }}
            >
              <Button variant="ghost" className="gap-1.5 px-2.5 text-[13px] xl:text-sm" aria-haspopup="true" aria-expanded={!!openMenus["more"]}>
                More
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${openMenus["more"] ? "rotate-180" : ""}`} />
              </Button>
              <div
                onClick={closeAllMenus}
                className={`absolute right-0 top-full z-50 pt-3 w-[340px] max-w-[calc(100vw-2rem)] rounded-[1.25rem] border border-primary/10 bg-white/95 backdrop-blur-xl shadow-[0_20px_60px_-15px_rgba(2,132,199,0.3)] overflow-hidden dark:text-[#101921] transition-all duration-300 ease-out ${openMenus["more"] ? "opacity-100 visible translate-y-0" : "opacity-0 invisible translate-y-2"}`}
              >
                <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-primary via-[#d4a843] to-blue-600" />
                <div className="relative bg-gradient-to-br from-primary/[0.06] via-white to-blue-50/30 p-4 border-b border-primary/5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-[#0284c7] text-white shadow-md">
                      <Library className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold tracking-[0.14em] uppercase text-primary">More</p>
                      <p className="text-xs text-muted-foreground">Audiences, resources & about</p>
                    </div>
                  </div>
                </div>
                <div className="relative p-2.5 space-y-1 max-h-[420px] overflow-y-auto">
                  {[
                    { href: "/farmers", label: "Animal Owner Corner", desc: "Schemes, diary & advisory", icon: Tractor },
                    { href: "/vets", label: "Vets", desc: "Clinical tools & references", icon: HeartPulse },
                    { href: "/experts", label: "Experts", desc: "1:1 Consultations", icon: Users },
                    { href: "/community", label: "Community", desc: "Ask & discuss cases", icon: Users },
                    { href: "/blog", label: "Blog", desc: "Tips & guides", icon: Newspaper },
                    { href: "/catalog", label: "The Catalog", desc: "All subjects, drawer by drawer", icon: BookOpen },
                    { href: "/about", label: "About Us", desc: "Our story & mission", icon: Info },
                    { href: "/pricing", label: "Pricing", desc: "Affordable one-time plans", icon: IndianRupee },
                    { href: "/contact", label: "Contact Us", desc: "We reply in 2h", icon: Phone },
                  ].map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      className="group/item flex items-center gap-3 rounded-xl px-3 py-2 border border-transparent hover:border-primary/10 hover:bg-gradient-to-r hover:from-primary/[0.06] hover:to-blue-50/40 hover:shadow-sm transition-all"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover/item:bg-primary group-hover/item:text-white transition-all">
                        <l.icon className="h-4 w-4" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-semibold group-hover/item:text-primary transition-colors">{l.label}</span>
                        <span className="block truncate text-[11px] text-muted-foreground">{l.desc}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover/item:opacity-100 transition-opacity" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>

          </nav>
        </div>
      </div>
      <div className="h-px w-full bg-gradient-to-r from-transparent via-primary/15 to-transparent" />
    </header>
  );
}
