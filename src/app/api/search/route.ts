import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { programmeNameToSlug } from "@/lib/programme";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim();
    if (q.length < 2) return NextResponse.json({ results: [] });

    const like = { contains: q, mode: "insensitive" as const };

    // Subjects first — a query like "microbiology" or "BVSC-VMI-201" should
    // land on the subject page, ahead of materials/tests/experts.
    const [subjects, materials, papers, experts] = await Promise.all([
      prisma.subject.findMany({
        where: { OR: [{ name: like }, { code: like }] },
        take: 10,
        select: {
          id: true,
          name: true,
          code: true,
          programme: { select: { name: true } },
        },
      }),
      prisma.studyMaterial.findMany({
        where: { isPublic: true, title: like },
        take: 10,
        select: {
          id: true,
          title: true,
          type: true,
          subject: {
            select: {
              id: true,
              name: true,
              programme: { select: { name: true } },
            },
          },
        },
      }),
      prisma.mockTest.findMany({
        where: { kind: "PREVIOUS_YEAR", title: like },
        take: 10,
        select: { id: true, title: true },
      }),
      prisma.expert.findMany({
        where: { user: { name: like } },
        take: 10,
        select: {
          id: true,
          specialization: true,
          user: { select: { name: true } },
        },
      }),
    ]);

    const results = [
      ...subjects.map((s) => ({
        type: "subject",
        id: s.id,
        title: s.name,
        sub: s.code ? `${s.code} · ${s.programme.name}` : s.programme.name,
        // Canonical id URL — the subject route redirects slug/code forms too.
        url: `/syllabus/${programmeNameToSlug(s.programme.name)}/${s.id}`,
      })),
      ...materials.map((m) => ({
        type: "material",
        id: m.id,
        title: m.title,
        sub: m.subject?.name ?? "",
        // Previous Year Papers live inside their subject page;
        // /study-materials/[id] only serves Post rows, so linking a PYQ
        // there would 404.
        url:
          m.type === "PYQ" && m.subject
            ? `/syllabus/${programmeNameToSlug(m.subject.programme.name)}/${m.subject.id}`
            : `/study-materials/${m.id}`,
      })),
      ...papers.map((p) => ({
        type: "paper",
        id: p.id,
        title: p.title,
        sub: "",
        url: `/papers/${p.id}`,
      })),
      ...experts.map((e) => ({
        type: "expert",
        id: e.id,
        title: e.user?.name ?? "",
        sub: e.specialization ?? "",
        url: `/experts/${e.id}`,
      })),
    ];

    return NextResponse.json({ results });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
