export const metadata = {
  title: "VetAcademia | For Veterinarians",
  description: "Resources, consultation tools, and community for practicing veterinarians.",
};

import { getPublishedPosts } from "@/lib/posts";
import VetsPageNav from "@/components/vets-page-nav";
import { DecorativePageHeader } from "@/components/decorative/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Stethoscope, Sparkles, BookOpen, ShieldCheck, Clock, Video, FileText, Pill, ArrowRight, Calculator, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import VetQuickTools from "@/components/vet-quick-tools";
import VetContraDrugs from "@/components/vet-contra-drugs";
import VetCaseSubmit from "@/components/vet-case-submit";
import VetInteractionChecker from "@/components/vet-interaction-checker";
import VetVaccinationScheduler from "@/components/vet-vaccination-scheduler";
import VetArticleFilters from "@/components/vet-article-filters";
import VetReferenceCollapsible from "@/components/vet-reference-collapsible";
import VetTestimonials from "@/components/vet-testimonials";
import VetStickyCta from "@/components/vet-sticky-cta";
import VetProformas from "@/components/vet-proformas";
import VetFluidCalculator from "@/components/vet-fluid-calculator";
import VetGestationCalculator from "@/components/vet-gestation-calculator";
import { getPublishedExpertCount, expertCountLabel } from "@/lib/expert-stats";
import { EXPERT_CONSULTATION_FEE_LABEL } from "@/lib/expert-proforma";

// Resource hub with no per-user data (tools are client components): ISR.
export const revalidate = 900;

export default async function VetsPage() {
  const [vetPosts, expertCount] = await Promise.all([
    getPublishedPosts("VETS").catch(() => []),
    getPublishedExpertCount(),
  ]);
  return (
    <div className="pb-16 md:pb-0">
      <div className="container mx-auto px-4 pt-8 md:pt-12">
        <DecorativePageHeader
          badge="For Practitioners • Clinical • Community"
          title="For"
          titleHighlight="Veterinarians"
          description="Resources, consultation tools, community and curated articles for practicing veterinarians — clinical references, case studies and expert insights in one structured hub."
          variant="emerald"
          actions={
            <>
              <Badge className="rounded-full bg-white/15 backdrop-blur border-white/20 text-white gap-1.5 px-3 py-1.5">
                <BookOpen className="h-3.5 w-3.5" /> {vetPosts.length} articles
              </Badge>
              <Badge className="rounded-full bg-[#0c4a6e]/40 border-white/25 text-white gap-1.5 px-3 py-1.5" title="Published, admin-verified consultant profiles on /experts">
                <ShieldCheck className="h-3.5 w-3.5" /> {expertCountLabel(expertCount)} Verified Experts
              </Badge>
              <Link href="/experts">
                <Button variant="secondary" size="sm" className="rounded-full bg-white text-[#0c4a6e] hover:bg-white/90 gap-1.5">
                  <Video className="h-3.5 w-3.5" /> Book Consultation
                  <span className="hidden sm:inline">— {EXPERT_CONSULTATION_FEE_LABEL}</span>
                </Button>
              </Link>
            </>
          }
        />
        {/* Credibility strip */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="outline" className="rounded-full bg-white gap-1.5 dark:text-[#101921]">
            <ShieldCheck className="h-3 w-3 text-primary" /> Evidence-based
          </Badge>
          <Badge variant="outline" className="rounded-full bg-white gap-1.5 dark:text-[#101921]">
            <Clock className="h-3 w-3 text-blue-600" /> Updated weekly
          </Badge>
          <span className="text-muted-foreground">• Trusted by 2,000+ field vets</span>
        </div>
      </div>

      {/* Decorative stats strip */}
      <div className="container mx-auto px-4 mt-6">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <Card className="va-card-hover rounded-[1.25rem] border-primary/5 bg-white/70 dark:bg-white/5 backdrop-blur shadow-sm text-center">
            <CardContent className="p-3 sm:p-4">
              <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-[#0c4a6e]/10 text-[#0c4a6e] dark:text-[#7dd3fc]"><Stethoscope className="h-5 w-5" /></div>
              <div className="mt-2 text-base sm:text-lg font-extrabold">Clinical</div>
              <div className="text-xs text-muted-foreground">References</div>
            </CardContent>
          </Card>
          <Card className="va-card-hover rounded-[1.25rem] border-primary/5 bg-white/70 dark:bg-white/5 backdrop-blur shadow-sm text-center">
            <CardContent className="p-3 sm:p-4">
              <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-[#0284c7]/10 text-[#0284c7] dark:text-[#38bdf8]"><BookOpen className="h-5 w-5" /></div>
              <div className="mt-2 text-base sm:text-lg font-extrabold">Evidence</div>
              <div className="text-xs text-muted-foreground">Based Care</div>
            </CardContent>
          </Card>
          <Card className="va-card-hover rounded-[1.25rem] border-primary/5 bg-white/70 dark:bg-white/5 backdrop-blur shadow-sm text-center">
            <CardContent className="p-3 sm:p-4">
              <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-[#d4a843]/20 text-[#8a6d1b] dark:text-[#e6c76a]"><Sparkles className="h-5 w-5" /></div>
              <div className="mt-2 text-base sm:text-lg font-extrabold">24/7</div>
              <div className="text-xs text-muted-foreground">Access</div>
            </CardContent>
          </Card>
        </div>
        <div className="va-divider-dots my-6"><span /></div>
      </div>

      <VetsPageNav />

      {/* Clinical-tools safety notice — values are aids, not prescriptions.
          The audit flagged these tools for specialist review; make that status
          explicit to every visitor until the review signs off. */}
      <div className="container mx-auto px-4 mt-4">
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="text-amber-900 leading-relaxed">
            <span className="font-semibold">Clinical tools — specialist review in progress.</span>{" "}
            Doses, protocols and calculators below are teaching/reference aids compiled from
            standard formularies. They are <span className="font-semibold">not a prescription</span>:
            always confirm against the current package insert, your state formulary and a
            senior veterinarian before treating an animal.
          </p>
        </div>
      </div>

      {/* Quick Access Tools */}
      <div className="container mx-auto px-4 mt-6 scroll-mt-32" id="quick-tools">
        <div className="flex items-center gap-2 mb-3">
          <Badge className="rounded-full bg-[#0c4a6e] dark:text-white gap-1.5">
            <Sparkles className="h-3 w-3" /> Quick Tools
          </Badge>
          <span className="text-xs text-muted-foreground">For on-field use — calculator, protocols, vitals</span>
        </div>
        <VetQuickTools />
        <div className="mt-4">
          <VetContraDrugs />
        </div>
        {/* Drug Guide plate */}
        <Link href="/drug-guide" className="group mt-4 flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-[1.25rem] border border-[#0c4a6e]/20 dark:border-white/10 bg-gradient-to-r from-[#0c4a6e]/[0.07] via-white dark:via-white/5 to-[#d4a843]/10 p-5 shadow-sm transition hover:shadow-md">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0c4a6e] to-[#0284c7] text-white shadow"><Pill className="h-6 w-6" /></span>
          <span className="flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <Badge className="rounded-full bg-[#0c4a6e] dark:text-white border-0 px-2.5 py-0.5 text-[11px] font-bold uppercase">Vet Drug Guide</Badge>
              <Badge className="rounded-full bg-[#d4a843]/20 text-[#8a6d1b] dark:text-[#e6c76a] border-[#d4a843]/40 px-2.5 py-0.5 text-[11px]">New</Badge>
            </span>
            <span className="mt-1 block font-bold text-[16px]">170+ drugs — dose calculator, withdrawal, interactions <ArrowRight className="inline h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
            <span className="block text-xs text-muted-foreground">Dose rate, route, milk/meat withdrawal, contraindications, drugs-of-choice & banned list</span>
          </span>
        </Link>
      </div>

      {/* Sticky CTA - Desktop */}
      <div className="container mx-auto px-4 mt-6 hidden md:block">
        <VetStickyCta />
      </div>

      {/* Clinical Tools Grid: Case Submit + Interaction + Vaccination */}
      <div className="container mx-auto px-4 mt-6 grid lg:grid-cols-3 gap-4">
        <VetCaseSubmit />
        <VetInteractionChecker />
        <VetVaccinationScheduler />
      </div>

      {/* Clinical Calculators: Fluid therapy + Gestation due date */}
      <div className="container mx-auto px-4 mt-6 scroll-mt-32" id="calculators">
        <div className="flex items-center gap-2 mb-3">
          <Badge className="rounded-full bg-[#0c4a6e] dark:text-white gap-1.5">
            <Calculator className="h-3 w-3" /> Calculators
          </Badge>
          <span className="text-xs text-muted-foreground">Fluid plan • Gestation due date — on-field, offline-friendly</span>
        </div>
        <div className="grid lg:grid-cols-2 gap-4">
          <VetFluidCalculator />
          <VetGestationCalculator />
        </div>
      </div>

      {/* Clinical Reference - collapsible, repositioned above articles */}
      <div className="container mx-auto px-4 mt-6">
        <VetReferenceCollapsible />
      </div>

      {/* Proformas — Post Mortem, Health Certificates, Valuation, Insurance (Word + PDF) */}
      <div className="container mx-auto px-4 mt-6 scroll-mt-32" id="proformas">
        <div className="flex items-center gap-2 mb-3">
          <Badge className="rounded-full bg-[#0c4a6e] dark:text-white gap-1.5"><FileText className="h-3 w-3" /> Proformas</Badge>
          <span className="text-xs text-muted-foreground">Post Mortem • Health Certificates • Valuation • Insurance — Word & PDF</span>
        </div>
        <h2 className="text-2xl font-bold tracking-tight">Proformas for <span className="va-gradient-text">Veterinarians</span></h2>
        <div className="mt-2 h-1 w-16 rounded-full bg-gradient-to-r from-[#0c4a6e] to-[#d4a843]" />
        <p className="mt-2 text-sm text-muted-foreground">Download official field proformas — editable Word and print-ready PDF. Managed by admin.</p>
        <div className="mt-4">
          <VetProformas />
        </div>
      </div>

      {/* Testimonials - credibility */}
      <div className="container mx-auto px-4 mt-6">
        <div className="flex items-center gap-2 mb-3">
          <h3 className="font-bold text-sm">Trusted by field vets</h3>
          <Badge variant="outline" className="rounded-full text-xs">4.8/5</Badge>
        </div>
        <VetTestimonials />
      </div>

      {/* Articles with Filters + Search */}
      <div id="articles" className="container mx-auto px-4 py-8 md:py-12 scroll-mt-32">
        <div className="flex items-center gap-3 mb-2">
          <Badge variant="secondary" className="rounded-full bg-[#d4a843]/15 text-[#8a6d1b] dark:text-[#e6c76a] border-[#d4a843]/40 gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Curated
          </Badge>
          <span className="text-xs text-muted-foreground">{vetPosts.length} resources</span>
        </div>
        <h2 className="text-2xl font-bold tracking-tight">Articles & <span className="va-gradient-text">Resources</span></h2>
        <div className="mt-3 h-1 w-16 rounded-full bg-gradient-to-r from-[#0c4a6e] to-[#d4a843]" />
        <p className="mt-2 text-sm text-muted-foreground">Handpicked for field veterinarians — filter by species & type.</p>
        <div className="va-divider-dots my-6"><span /></div>
        {vetPosts.length === 0 ? (
          <Card className="va-card-hover rounded-[1.5rem] border-primary/5 bg-muted/30">
            <CardContent className="p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <BookOpen className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-medium">No articles published yet</p>
              <p className="text-sm text-muted-foreground">Check back soon for new resources.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="relative overflow-clip">
            <div className="absolute -top-4 -right-4 h-24 w-24 rounded-full bg-primary/10 blur-3xl opacity-60 pointer-events-none" />
            <VetArticleFilters posts={vetPosts} />
          </div>
        )}
      </div>

      {/* Mobile sticky CTA */}
      <div className="md:hidden">
        <VetStickyCta />
      </div>
    </div>
  );
}
