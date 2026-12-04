import { Badge } from "@/components/ui/badge";
import { Sparkles } from "lucide-react";

interface PageHeaderProps {
  badge?: string;
  title: string;
  titleHighlight?: string;
  description: string;
  actions?: React.ReactNode;
  variant?: "primary" | "blue" | "emerald" | "purple" | "amber";
}

// Every hero stays deep-blue dominant so the white badge/h1/description keep
// their contrast; the variants differ only in direction and end tone, with the
// brand gold reserved for the "amber" flourish. The keys are the legacy names
// (blue/emerald/purple/amber) kept for the pages that already pass them — they
// no longer describe the colour, only which of the five tints a page gets.
const variants = {
  primary: "from-primary via-[#0284c7] to-[#0c4a6e]",
  blue: "from-[#0c4a6e] via-[#0369a1] to-[#0ea5e9]",
  emerald: "from-[#075985] via-[#0284c7] to-[#0c4a6e]",
  purple: "from-[#0e7490] via-[#0369a1] to-[#0c4a6e]",
  amber: "from-[#0c4a6e] via-[#0369a1] to-[#d4a843]",
};

export function DecorativePageHeader({ badge, title, titleHighlight, description, actions, variant = "primary" }: PageHeaderProps) {
  const gradient = variants[variant];
  return (
    <div className="relative overflow-hidden rounded-[1.75rem] border border-primary/10 shadow-xl">
      <div className={`absolute inset-0 bg-gradient-to-br ${gradient}`} />
      <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`, backgroundSize: "20px 20px" }} />
      <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
      <div className="absolute -bottom-16 -left-16 h-80 w-80 rounded-full bg-[#d4a843]/15 blur-3xl" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 h-px w-3/4 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      <div className="relative px-6 py-10 md:px-10 md:py-12 text-white">
        {badge && (
          <Badge className="rounded-full bg-white/15 backdrop-blur-md border-white/20 text-white gap-1.5 px-3 py-1">
            <Sparkles className="h-3.5 w-3.5 text-[#d4a843]" /> {badge}
          </Badge>
        )}
        <h1 className="mt-4 text-3xl md:text-4xl font-bold tracking-tight leading-tight">
          {title} {titleHighlight && <span className="bg-gradient-to-r from-white via-white to-[#d4a843] bg-clip-text text-transparent">{titleHighlight}</span>}
        </h1>
        <div className="mt-3 h-1 w-16 rounded-full bg-gradient-to-r from-white to-[#d4a843]" />
        <p className="mt-4 max-w-2xl text-white/80 leading-relaxed">{description}</p>
        {actions && <div className="mt-6 flex flex-wrap gap-3">{actions}</div>}
      </div>
    </div>
  );
}

export function DecorativeSectionHeader({ badge, title, highlight, description }: { badge?: string; title: string; highlight?: string; description?: string }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      {badge && <Badge variant="secondary" className="rounded-full bg-primary/10 text-primary border-primary/15 gap-1.5"><Sparkles className="h-3.5 w-3.5" />{badge}</Badge>}
      <h2 className="mt-4 text-3xl md:text-4xl font-bold tracking-tight">
        {title} {highlight && <span className="va-gradient-text">{highlight}</span>}
      </h2>
      <div className="va-divider-dots my-4 mx-auto max-w-[120px]"><span /></div>
      {description && <p className="text-muted-foreground">{description}</p>}
    </div>
  );
}
