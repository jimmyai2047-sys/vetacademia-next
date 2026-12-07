export const metadata = {
  title: "VetAcademia | Contact Us — Support & Office",
  description:
    "Reach the VetAcademia team by email, phone or WhatsApp. Office address, working hours (Mon–Sat, 10 AM–6 PM IST) and help-centre links for students across India.",
};

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Mail, Phone, MapPin, MessageCircle, Sparkles, Clock, ShieldCheck } from "lucide-react";
import { DecorativePageHeader } from "@/components/decorative/page-header";
import { SOCIAL_LINKS } from "@/lib/social";
import { FacebookIcon, InstagramIcon, WhatsAppIcon, TelegramIcon } from "@/components/social-icons";

export default function ContactPage() {
  return (
    <div className="flex flex-col">
      <div className="container mx-auto px-4 pt-8 md:pt-12 max-w-7xl">
        <DecorativePageHeader
          badge="Contact • Support • 24/7 Help"
          title="Contact"
          titleHighlight="Us"
          description="We're here to help. Reach out to the VetAcademia team through any of the channels below — fast, friendly, student-first support."
          variant="primary"
          actions={
            <>
              <Badge className="rounded-full bg-white/15 backdrop-blur border-white/20 text-white gap-1.5 px-3 py-1.5">
                <Clock className="h-3.5 w-3.5" /> Avg reply 2h
              </Badge>
              <Badge className="rounded-full bg-white text-primary border-0 px-3 py-1.5 gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified support
              </Badge>
            </>
          }
        />
      </div>

      <div className="container mx-auto px-4 max-w-7xl">
        <div className="va-divider-dots my-6"><span /></div>
      </div>

      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-white dark:from-white/5 via-primary/[0.015] to-white dark:to-white/5 pointer-events-none" />
        <div className="absolute inset-0 va-pattern-grid opacity-[0.02] pointer-events-none" />
        <div className="container relative mx-auto px-4 max-w-7xl pb-8">

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card className="va-card-hover group relative overflow-hidden rounded-[1.5rem] border border-primary/5 bg-white shadow-sm hover:shadow-xl dark:text-[#101921]">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#0c4a6e] via-[#0369a1] to-[#0c4a6e] opacity-60 group-hover:opacity-100 transition-opacity" />
              <CardContent className="p-6 flex items-start gap-4 relative">
                <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-[#0c4a6e]/10 blur-2xl opacity-60 pointer-events-none" />
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0c4a6e] to-[#0369a1] text-white shadow-md group-hover:scale-105 transition-transform">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold">Email</p>
                  <a
                    href="mailto:contact@vetacademia.in"
                    className="text-sm text-muted-foreground hover:text-primary transition-colors break-all"
                  >
                    contact@vetacademia.in
                  </a>
                  <div className="mt-2 h-0.5 w-8 rounded-full bg-primary/10 group-hover:w-12 group-hover:bg-primary transition-all" />
                </div>
              </CardContent>
            </Card>
            <Card className="va-card-hover group relative overflow-hidden rounded-[1.5rem] border border-primary/5 bg-white shadow-sm hover:shadow-xl dark:text-[#101921]">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#0284c7] opacity-60 group-hover:opacity-100 transition-opacity" />
              <CardContent className="p-6 flex items-start gap-4 relative">
                <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-[#0284c7]/10 blur-2xl opacity-60 pointer-events-none" />
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0284c7] to-[#0ea5e9] text-white shadow-md group-hover:scale-105 transition-transform">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold">Phone / WhatsApp</p>
                  <a
                    href="tel:+918949929291"
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    +91-89499 29291
                  </a>
                  <div className="mt-2 h-0.5 w-8 rounded-full bg-[#0284c7]/20 group-hover:w-12 group-hover:bg-[#0284c7] transition-all" />
                </div>
              </CardContent>
            </Card>
            <Card className="va-card-hover group relative overflow-hidden rounded-[1.5rem] border border-primary/5 bg-white shadow-sm hover:shadow-xl dark:text-[#101921]">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#d4a843] via-[#b8862b] to-[#d4a843] opacity-60 group-hover:opacity-100 transition-opacity" />
              <CardContent className="p-6 flex items-start gap-4 relative">
                <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-[#d4a843]/15 blur-2xl opacity-60 pointer-events-none" />
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#d4a843] to-[#b8862b] text-white shadow-md group-hover:scale-105 transition-transform">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold">Office Address</p>
                  <p className="text-sm text-muted-foreground">
                    VetAcademia Academic Office
                    <br />
                    India
                    <br />
                    <span className="text-xs italic">
                      Building, locality, city and PIN are being finalised and will be published here shortly.
                    </span>
                  </p>
                  <div className="mt-2 h-0.5 w-8 rounded-full bg-[#d4a843]/30 group-hover:w-12 group-hover:bg-[#b8862b] transition-all" />
                </div>
              </CardContent>
            </Card>
            <Card className="va-card-hover group relative overflow-hidden rounded-[1.5rem] border border-primary/5 bg-white shadow-sm hover:shadow-xl dark:text-[#101921]">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#0e7490] via-[#0369a1] to-[#0e7490] opacity-60 group-hover:opacity-100 transition-opacity" />
              <CardContent className="p-6 flex items-start gap-4 relative">
                <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-[#0e7490]/10 blur-2xl opacity-60 pointer-events-none" />
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0e7490] to-[#0369a1] text-white shadow-md group-hover:scale-105 transition-transform">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold">Working Hours</p>
                  <p className="text-sm text-muted-foreground">
                    Monday – Saturday
                    <br />
                    10:00 AM – 6:00 PM IST
                    <br />
                    <span className="text-xs">Sunday: closed (WhatsApp messages queued)</span>
                  </p>
                  <div className="mt-2 h-0.5 w-8 rounded-full bg-[#0e7490]/20 group-hover:w-12 group-hover:bg-[#0e7490] transition-all" />
                </div>
              </CardContent>
            </Card>
            <Card className="va-card-hover group relative overflow-hidden rounded-[1.5rem] border border-primary/5 bg-white shadow-sm hover:shadow-xl dark:text-[#101921]">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-[#d4a843] to-primary opacity-60 group-hover:opacity-100 transition-opacity" />
              <CardContent className="p-6 flex items-start gap-4 relative">
                <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-primary/5 blur-2xl pointer-events-none" />
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-[#0284c7] text-white shadow-md group-hover:scale-105 transition-transform">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold">Expert Consultation</p>
                  <Link
                    href="/experts"
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    Book a session with our experts
                  </Link>
                  <div className="mt-2 h-0.5 w-8 rounded-full bg-primary/10 group-hover:w-12 group-hover:bg-primary transition-all" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="va-divider-dots my-8"><span /></div>

          {/* Social connect */}
          <div className="relative overflow-hidden rounded-[1.75rem] border border-primary/10 bg-white p-[1px] shadow-xl">
            <div className="rounded-[1.7rem] bg-gradient-to-br from-primary/[0.06] via-white to-blue-50/30 p-6 text-center relative overflow-hidden dark:text-[#101921]">
              <div className="absolute inset-0 va-pattern-grid opacity-[0.03] pointer-events-none" />
              <div className="relative">
                <Badge className="rounded-full bg-primary/10 text-primary border-primary/15 gap-1.5"><Sparkles className="h-3.5 w-3.5" /> Connect with us</Badge>
                <p className="font-semibold mt-3 text-lg">Follow VetAcademia</p>
                <div className="mx-auto mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-primary to-[#d4a843]" />
                <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">Updates, results, live class alerts — Follow us on Facebook and Instagram, or chat with us directly on WhatsApp.</p>
                <div className="mt-6 flex flex-col sm:flex-row flex-wrap gap-3 justify-center">
                  <a
                    href={SOCIAL_LINKS.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-xl bg-[#1877F2] px-5 py-2.5 text-sm font-medium text-white hover:shadow-lg transition-all shadow-md gap-2"
                  >
                    <FacebookIcon className="h-4 w-4" /> Facebook Page
                  </a>
                  <a
                    href={SOCIAL_LINKS.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-xl bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] px-5 py-2.5 text-sm font-medium text-white hover:shadow-lg transition-all shadow-md gap-2"
                  >
                    <InstagramIcon className="h-4 w-4" /> Instagram
                  </a>
                  <a
                    href={SOCIAL_LINKS.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-xl bg-[#25D366] px-5 py-2.5 text-sm font-medium text-white hover:shadow-lg transition-all shadow-md gap-2"
                  >
                    <WhatsAppIcon className="h-4 w-4" /> WhatsApp Chat
                  </a>
                  <Link
                    href="/community"
                    className="inline-flex items-center justify-center rounded-xl bg-[#229ED9] px-5 py-2.5 text-sm font-medium text-white hover:shadow-lg transition-all shadow-md gap-2"
                  >
                    <TelegramIcon className="h-4 w-4" /> Telegram Groups
                  </Link>
                </div>
                <div className="mt-4">
                  <Link href="/community" className="text-sm text-primary hover:underline">
                    Join WhatsApp / Telegram study groups →
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="va-divider-dots my-8"><span /></div>

          <div className="relative overflow-hidden rounded-[1.75rem] border border-primary/10 bg-white p-[1px] shadow-xl">
            <div className="rounded-[1.7rem] bg-gradient-to-br from-primary/[0.06] via-white to-blue-50/30 p-6 text-center relative overflow-hidden dark:text-[#101921]">
              <div className="absolute inset-0 va-pattern-grid opacity-[0.03] pointer-events-none" />
              <div className="relative">
                <Badge className="rounded-full bg-primary/10 text-primary border-primary/15 gap-1.5"><Sparkles className="h-3.5 w-3.5" /> Need quick help?</Badge>
                <p className="font-semibold mt-3 text-lg">Looking for quick answers?</p>
                <div className="mx-auto mt-2 h-0.5 w-10 rounded-full bg-gradient-to-r from-primary to-[#d4a843]" />
                <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">Check our FAQs or visit the Help Center — searchable, step-by-step answers.</p>
                <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
                  <Link
                    href="/faqs"
                    className="inline-flex items-center justify-center rounded-xl border border-primary/15 bg-white px-5 py-2.5 text-sm font-medium hover:bg-primary hover:text-white hover:border-primary transition-colors gap-1.5"
                  >
                    <MessageCircle className="h-4 w-4" /> Read FAQs
                  </Link>
                  <Link
                    href="/help"
                    className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-primary to-[#0284c7] px-5 py-2.5 text-sm font-medium text-white hover:shadow-lg transition-all shadow-md"
                  >
                    Visit Help Center
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
