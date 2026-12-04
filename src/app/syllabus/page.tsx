export const metadata = {
  title: "VetAcademia | Syllabus: BVSc, MVSc, PhD, AHDP",
  alternates: { canonical: "https://www.vetacademia.in/syllabus" },
  description:
    "Browse B.V.Sc & A.H. (VCI MSVE-2016 pattern), M.V.Sc, Ph.D and AHDP diploma curricula — subjects, courses and course content mapped unit-wise on VetAcademia.",
};

import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { unstable_cache } from "next/cache";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, GraduationCap, FlaskConical, Stethoscope, ArrowRight, Sparkles } from "lucide-react";
import { DecorativePageHeader } from "@/components/decorative/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";

// Public programme index. Data is unstable_cache'd; the render itself was
// being rebuilt on every visit. Cache it too.
export const revalidate = 900;
import { getProgrammeImage } from "@/lib/subject-images";
import { programmeNameToSlug } from "@/lib/programme";



const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  BookOpen,
  GraduationCap,
  FlaskConical,
  Stethoscope,
};

// Per-programme image scrim — every tone is a deep blue so the white
// programme name and subtitle keep their contrast; they differ only in hue
// depth, not in colour family.
const colorMap: Record<string, string> = {
  ahdp: "from-[#0c4a6e]/95 via-[#0c4a6e]/40 to-transparent",
  bvsc: "from-[#075985]/95 via-[#075985]/40 to-transparent",
  mvsc: "from-[#0369a1]/95 via-[#0369a1]/40 to-transparent",
  phd: "from-[#0e7490]/95 via-[#0e7490]/40 to-transparent",
};

const descriptionMap: Record<string, string> = {
  ahdp: "Comprehensive diploma in animal husbandry practices covering all essential aspects of livestock management.",
  dvp: "DUVASU Mathura Diploma in Veterinary Pharmacy (Uttar Pradesh) — 24 courses across 4 semesters with theory + practical topics.",
  bvsc:
    "Professional undergraduate degree (5½ years including internship) in veterinary science and animal husbandry as per VCI MSVE-2016 regulations.",
  mvsc:
    "Postgraduate specialisation, usually completed in two years on a semester pattern, with departmental structure.",
  phd:
    "Doctoral research programme completed as per university regulations across 18 departments.",
};

export default async function SyllabusPage() {
  const programmes = await unstable_cache(
    () =>
      prisma.programme.findMany({
        select: {
          id: true,
          name: true,
          fullName: true,
          yearType: true,
          icon: true,
          _count: {
            select: {
              subjects: true,
              departments: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
    ["syllabus-programmes"],
    { revalidate: 120 }
  )();

  return (
    <div className="container mx-auto px-4 py-8 md:py-12">
      <Breadcrumb />
      <DecorativePageHeader
        badge="Based on VCI MSVE-2016 • ICAR Course Structure"
        title="Syllabus"
        titleHighlight="Explorer"
        description="Explore the complete curriculum for all veterinary programmes — Diploma basket (AHDP + 9 tracks), B.V.Sc & A.H., M.V.Sc, Ph.D in one place."
        variant="primary"
      />
      <div className="va-divider-dots my-8 max-w-[200px] mx-auto"><span /></div>

      {programmes.length === 0 && <p>No programmes yet</p>}
      {/* Diploma basket hub — AHDP live, 9 tracks share the core */}
      <Link href="/diplomas" className="group mb-6 block">
        <Card className="overflow-hidden rounded-[1.75rem] border border-primary/20 bg-gradient-to-r from-primary/[0.07] via-white to-[#d4a843]/10 p-0 shadow-sm hover:shadow-xl hover:border-primary/40 transition-all">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-5 md:p-6">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0c4a6e] to-[#0284c7] text-white shadow-md">
              <BookOpen className="h-6 w-6" />
            </span>
            <span className="flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-base font-extrabold group-hover:text-[#0c4a6e]">Diploma in Veterinary & Animal Husbandry</span>
                <Badge className="rounded-full bg-[#0c4a6e] text-white border-0 text-[10px]">10 tracks</Badge>
                <Badge variant="secondary" className="rounded-full text-[10px]">AHDP + DVP (UP) live</Badge>
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">
                AHDP (RJ) • VLDD (HR) • DAH (MP) • DAH (GJ) • DVP (UP) • DVSAHT (PB) • DVPLE (UK) • VFA (BR) + more — one common core, 10 state posts. Open the hub for authority, post & track details.
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0c4a6e] to-[#0284c7] px-4 py-2.5 text-sm font-bold text-white shadow-md group-hover:from-[#082f49] group-hover:to-[#0c4a6e] transition-all">
              Open hub <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Card>
      </Link>
      <div className="grid md:grid-cols-2 gap-6">
        {programmes.map((programme) => {
          const slug = programmeNameToSlug(programme.name);
          const Icon = iconMap[programme.icon || "BookOpen"] || BookOpen;
          const gradientColor = colorMap[slug] || "from-primary to-primary/80";
          const description = descriptionMap[slug] || "";
          const imageUrl = getProgrammeImage(slug);

          return (
            <Link key={programme.id} href={`/syllabus/${slug}`}>
              <Card className="va-card-hover h-full overflow-hidden rounded-[1.75rem] border border-primary/5 bg-white p-0 shadow-sm hover:shadow-xl group cursor-pointer">
                <div className="relative h-52 overflow-hidden">
                  <Image
                    src={imageUrl}
                    alt={programme.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover group-hover:scale-[1.06] transition-transform duration-700"
                  />
                  <div className={`absolute inset-0 bg-gradient-to-t ${gradientColor}`} />
                  <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-[#d4a843] to-primary opacity-80" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 shadow-lg group-hover:bg-white group-hover:text-primary transition-all">
                      <Icon className="h-10 w-10 text-white group-hover:text-primary transition-colors" />
                    </div>
                  </div>
                  <div className="absolute top-4 left-4">
                    <Badge className="rounded-full bg-white/90 backdrop-blur-md text-primary border-0 shadow-md gap-1">
                      <Sparkles className="h-3 w-3" />
                      {programme.yearType === "semester" ? "Semester System" : programme.yearType === "year" ? "Year System" : "Department Based"}
                    </Badge>
                  </div>
                  <div className="absolute bottom-4 left-4 right-4">
                    <h2 className="text-2xl font-bold text-white mb-1 group-hover:translate-x-1 transition-transform drop-shadow-lg">
                      {programme.name}
                    </h2>
                    <p className="text-white/90 text-sm font-medium">{programme.fullName}</p>
                  </div>
                </div>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground mb-3">{description}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {programme._count.subjects > 0 && (
                        <Badge variant="secondary">{programme._count.subjects} Subjects</Badge>
                      )}
                      {programme._count.departments > 0 && (
                        <Badge variant="secondary">{programme._count.departments} Departments</Badge>
                      )}
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors group-hover:translate-x-1" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
