export const metadata = {
  title: "AICE JRF/SRF (PhD) Syllabus — Veterinary & Animal Science | VetAcademia",
  description:
    "Official AICE JRF/SRF (PhD) entrance syllabus — Veterinary & Animal Science subjects (codes 17–33 and 67), unit-wise across 18 subjects. Read online or download the 51-page PDF.",
  alternates: {
    canonical: "https://www.vetacademia.in/examinations/icar-srf/syllabus",
  },
  openGraph: {
    title: "AICE JRF/SRF (PhD) Syllabus — Veterinary & Animal Science | VetAcademia",
    description:
      "18 subjects, 186 units — the official AICE JRF/SRF (PhD) syllabus for Veterinary & Animal Science, with a PDF download.",
    type: "website",
    images: [
      {
        url: "https://www.vetacademia.in/images/hero-vet-v2.webp",
        width: 1200,
        height: 800,
        alt: "Veterinarian caring for cattle — VetAcademia",
      },
    ],
  },
};

import Link from "next/link";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  BookOpen,
  Download,
  FileText,
  ListChecks,
} from "lucide-react";
import {
  ICAR_SRF_SYLLABUS,
  ICAR_SRF_SYLLABUS_PDF_URL,
} from "@/lib/icar-srf-syllabus";

// Static syllabus page — data lives in src/lib/icar-srf-syllabus.ts (same
// transcription as the PDF twin), so this prerenders with no DB round-trip.

const SUBJECT_COUNT = ICAR_SRF_SYLLABUS.length;
const UNIT_COUNT = ICAR_SRF_SYLLABUS.reduce(
  (n, s) => n + s.units.length,
  0
);

export default function IcarSrfSyllabusPage() {
  return (
    <div className="min-h-screen bg-background">
      <Breadcrumb />

      <div className="container mx-auto px-4 py-8 md:py-12">
        {/* Back Button */}
        <Link
          href="/examinations/icar-srf"
          className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-primary hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to ICAR-SRF
        </Link>

        {/* Header */}
        <div className="relative overflow-hidden rounded-[1.75rem] border border-primary/10 shadow-xl mb-8">
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-[#0284c7] to-[#0c4a6e]" />
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
              backgroundSize: "20px 20px",
            }}
          />
          <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-16 -left-16 h-80 w-80 rounded-full bg-[#d4a843]/15 blur-3xl" />
          <div className="relative px-6 py-8 md:px-8 text-white flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 shadow-lg flex items-center justify-center shrink-0">
              <BookOpen className="h-8 w-8 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-3 mb-1 flex-wrap">
                <h1 className="text-3xl font-bold tracking-tight">
                  AICE JRF/SRF (PhD) Syllabus
                </h1>
                <Badge className="rounded-full bg-white/15 backdrop-blur-md border-white/20 text-white">
                  {SUBJECT_COUNT} Subjects
                </Badge>
              </div>
              <div className="h-1 w-16 rounded-full bg-gradient-to-r from-white to-[#d4a843]" />
              <p className="text-white/80 mt-2">
                Veterinary & Animal Science — the official unit-wise syllabus
                for ICAR All India Competitive Examination for JRF/SRF (Ph.D.
                admission), codes 17–33 and 67.
              </p>
            </div>
          </div>
        </div>

        {/* Download PDF */}
        <Card className="mb-8 rounded-[1.5rem] border-primary/15 overflow-hidden relative">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-[#d4a843] to-primary opacity-70" />
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <FileText className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <h2 className="font-semibold">Official PDF (51 pages)</h2>
                <p className="text-sm text-muted-foreground">
                  The same syllabus as printed in ICAR’s
                  “Syllabus AICE JRF_SRF (PhD) — Veterinary and Animal
                  Science” document, ready to print.
                </p>
              </div>
            </div>
            <a
              href={ICAR_SRF_SYLLABUS_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0"
            >
              <Button className="rounded-xl shadow-md">
                <Download className="h-4 w-4 mr-2" />
                Download PDF
              </Button>
            </a>
          </CardContent>
        </Card>

        {/* Jump links */}
        <div className="flex flex-wrap gap-2 mb-8">
          {ICAR_SRF_SYLLABUS.map((s) => (
            <a
              key={s.code}
              href={`#code-${s.code}`}
              className="inline-flex items-center gap-2 rounded-full bg-muted px-4 py-2 text-sm font-medium hover:bg-primary hover:text-white transition-colors"
            >
              <ListChecks className="h-4 w-4" />
              {s.code} — {s.title}
            </a>
          ))}
          <span className="inline-flex items-center text-xs text-muted-foreground px-2 py-2">
            {UNIT_COUNT} units across {SUBJECT_COUNT} subjects
          </span>
        </div>

        {/* Subjects */}
        <div className="space-y-10">
          {ICAR_SRF_SYLLABUS.map((subject) => (
            <section
              key={subject.code}
              id={`code-${subject.code}`}
              className="scroll-mt-24"
            >
              <div className="flex flex-wrap items-center gap-3 mb-1">
                <h2 className="text-2xl font-bold tracking-tight">
                  {subject.title}
                </h2>
                <Badge className="rounded-full bg-primary/10 text-primary border-0">
                  Code {subject.code}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                {subject.units.length} units — AICE JRF/SRF (PhD) subject code{" "}
                {subject.code}.
              </p>

              {/* Units */}
              <div className="grid gap-4">
                {subject.units.map((unit) => (
                  <Card key={unit.num} className="rounded-xl">
                    <CardHeader className="pb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
                          <BookOpen className="h-4 w-4 text-amber-600" />
                        </div>
                        <CardTitle className="text-base">
                          Unit {unit.num}
                          {unit.title ? `: ${unit.title}` : ""}
                        </CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {unit.paragraphs.map((p, i) => (
                        <p
                          key={i}
                          className="text-sm leading-relaxed text-muted-foreground"
                        >
                          {p}
                        </p>
                      ))}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Bottom CTA */}
        <Card className="relative overflow-hidden rounded-[1.75rem] border-0 shadow-xl mt-10">
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-[#0284c7] to-[#0c4a6e]" />
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
              backgroundSize: "20px 20px",
            }}
          />
          <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 h-60 w-60 rounded-full bg-[#d4a843]/15 blur-3xl" />
          <CardContent className="relative p-8 text-center text-white">
            <h3 className="text-2xl font-bold mb-2 tracking-tight">
              Syllabus done — start practicing?
            </h3>
            <div className="mx-auto h-1 w-12 rounded-full bg-gradient-to-r from-white to-[#d4a843] mb-3" />
            <p className="opacity-90 mb-4">
              Attempt AICE JRF/SRF (PhD) previous-year papers as timed mocks and
              track your rank.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/examinations/icar-srf">
                <Button variant="secondary" size="lg" className="rounded-xl shadow-md">
                  ICAR-SRF Hub
                </Button>
              </Link>
              <Link href="/mock-tests">
                <Button
                  variant="outline"
                  size="lg"
                  className="rounded-xl border-white/40 bg-white/10 text-white hover:bg-white hover:text-primary"
                >
                  Mock Tests
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
