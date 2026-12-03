import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Cpu,
  GraduationCap,
  Lock,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  UserCheck,
  Users,
} from "lucide-react";
import { HeroDashboardPreview } from "@/components/home/hero-dashboard-preview";
import { BackendHealthPanel } from "@/components/shared/backend-health-panel";
import { DemoLoginButton } from "@/components/shared/demo-login-button";
import { Card, CardContent } from "@/components/ui/card";

const NAV_LINKS = [
  { label: "Product", href: "#capabilities" },
  { label: "For Students", href: "#for-students" },
  { label: "For Colleges", href: "#for-colleges" },
  { label: "For Companies", href: "#for-companies" },
  { label: "How It Works", href: "#ecosystem" },
  { label: "About", href: "#trust" },
];

const ECOSYSTEM_PORTALS = [
  {
    id: "student" as const,
    anchor: "for-students",
    title: "For Students",
    ctaLabel: "Explore Student Portal",
    href: "/student",
    description:
      "Build your verified profile, close skill gaps, and prepare for placements.",
    icon: GraduationCap,
    surfaceClass:
      "border-blue-200/80 bg-gradient-to-br from-blue-50/80 via-white to-sky-50/40",
    iconWrapClass: "bg-blue-100 text-blue-700",
    linkClass: "text-blue-700 hover:text-blue-800",
  },
  {
    id: "college" as const,
    anchor: "for-colleges",
    title: "For Colleges",
    ctaLabel: "Explore College Portal",
    href: "/college",
    description:
      "Understand cohort readiness, analyze industry demand, and manage placements intelligently.",
    icon: Building2,
    surfaceClass:
      "border-violet-200/80 bg-gradient-to-br from-violet-50/80 via-white to-indigo-50/40",
    iconWrapClass: "bg-violet-100 text-violet-700",
    linkClass: "text-violet-700 hover:text-violet-800",
  },
  {
    id: "company" as const,
    anchor: "for-companies",
    title: "For Companies",
    ctaLabel: "Explore Company Portal",
    href: "/company",
    description:
      "Discover verified talent, manage recruitment, and connect with suitable candidates.",
    icon: Briefcase,
    surfaceClass:
      "border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/40",
    iconWrapClass: "bg-emerald-100 text-emerald-700",
    linkClass: "text-emerald-700 hover:text-emerald-800",
  },
];

const CAPABILITIES = [
  {
    title: "AI Skill Verification",
    description: "Validate skills with evidence-based analysis across code, projects, and proof.",
    icon: ShieldCheck,
    tint: "bg-emerald-50 text-emerald-600 border-emerald-200/70",
  },
  {
    title: "Personalized Learning Paths",
    description: "Get an adaptive roadmap tailored to target companies and real skill gaps.",
    icon: BookOpen,
    tint: "bg-blue-50 text-blue-600 border-blue-200/70",
  },
  {
    title: "Intelligent Company Matching",
    description: "Connect verified candidates with suitable roles using explainable match scores.",
    icon: Target,
    tint: "bg-sky-50 text-sky-600 border-sky-200/70",
  },
  {
    title: "Predictive Placement Analytics",
    description: "Forecast cohort placement outcomes and detect at-risk students early.",
    icon: BarChart3,
    tint: "bg-indigo-50 text-indigo-600 border-indigo-200/70",
  },
  {
    title: "Automated Assessment",
    description: "Evaluate aptitude, live coding, and structured interviews at institutional scale.",
    icon: ClipboardCheck,
    tint: "bg-amber-50 text-amber-600 border-amber-200/70",
  },
  {
    title: "Explainable Recruitment Intelligence",
    description: "Transparent AI insights with human-approved decisions and full audit trails.",
    icon: Cpu,
    tint: "bg-violet-50 text-violet-600 border-violet-200/70",
  },
];

const TRUST_PILLARS = [
  {
    label: "Evidence-backed student profiles",
    icon: Award,
  },
  {
    label: "Transparent eligibility decisions",
    icon: Scale,
  },
  {
    label: "Human-approved AI recommendations",
    icon: Users,
  },
  {
    label: "Secure institutional workflows",
    icon: Lock,
  },
  {
    label: "Explainable skill and company matching",
    icon: CheckCircle2,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-[100dvh] bg-[#F7F9FC] text-ink">
      {/* Sticky Frosted Enterprise Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="text-sm font-bold leading-tight tracking-tight text-ink">
              Agentic Placement
              <span className="block text-[11px] font-medium text-ink-secondary">
                Intelligence
              </span>
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-6 text-xs font-medium text-ink-secondary lg:flex">
            {NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="transition-colors hover:text-ink"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-ink shadow-sm transition-colors hover:bg-slate-50"
            >
              <UserCheck className="h-3.5 w-3.5 text-ink-secondary" />
              Sign In
            </Link>
            <Link
              href="/register"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-semibold text-white shadow-sm transition-all hover:bg-accent-hover active:scale-[0.98]"
            >
              Get Started
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Two-Column Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-white via-[#F8FAFF] to-[#F7F9FC]">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:py-14">
            {/* Left Column: Value Proposition & CTAs */}
            <div className="animate-fade-up space-y-5 lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/90 px-3.5 py-1 text-xs font-semibold text-blue-700 shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                <span>AI-Powered Placement Intelligence</span>
              </div>

              <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-[2.75rem]">
                Your Skills. Your Potential.{" "}
                <span className="text-accent">Your Future.</span>
              </h1>

              <p className="text-base font-semibold leading-snug text-ink/90">
                One intelligent platform connecting student talent, institutional intelligence, and
                industry opportunities.
              </p>

              <p className="text-sm leading-relaxed text-ink-secondary">
                Build verified skill profiles, discover career opportunities, analyze placement
                readiness, and transform campus recruitment with intelligent AI agents.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#ecosystem"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-accent-hover active:scale-[0.98]"
                >
                  <Compass className="h-4 w-4" />
                  Explore Platform
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-ink shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
                >
                  Get Started
                </Link>
              </div>

              {/* Three Concise Trust Indicators */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Verified Skills
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Bot className="h-4 w-4 text-violet-600" />
                  Intelligent Career Guidance
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-amber-500" />
                  Smarter Campus Placements
                </span>
              </div>
            </div>

            {/* Right Column: Floating Layered SaaS Product Preview */}
            <div className="animate-fade-up lg:col-span-7" style={{ animationDelay: "90ms" }}>
              <HeroDashboardPreview />
            </div>
          </div>
        </section>

        {/* Platform Ecosystem Section */}
        <section
          id="ecosystem"
          aria-label="Platform Ecosystem"
          className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
        >
          <div className="grid gap-5 md:grid-cols-3">
            {ECOSYSTEM_PORTALS.map((portal) => {
              const Icon = portal.icon;
              return (
                <Card
                  key={portal.id}
                  id={portal.anchor}
                  className={`group flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover ${portal.surfaceClass}`}
                >
                  <CardContent className="flex h-full flex-col justify-between gap-5 p-6">
                    <div className="flex items-start gap-4">
                      <span
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-sm ${portal.iconWrapClass}`}
                      >
                        <Icon className="h-6 w-6" />
                      </span>
                      <div className="space-y-1.5">
                        <h2 className="text-lg font-bold tracking-tight text-ink">
                          {portal.title}
                        </h2>
                        <p className="text-xs leading-relaxed text-ink-secondary">
                          {portal.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3.5">
                      <Link
                        href={portal.href}
                        className={`inline-flex items-center gap-1 text-xs font-semibold transition-colors ${portal.linkClass}`}
                      >
                        {portal.ctaLabel}
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                      <DemoLoginButton portalId={portal.id} />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Intelligence Highlights */}
        <section
          id="capabilities"
          aria-label="Core Intelligence Capabilities"
          className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
        >
          <div className="mb-6 flex items-center justify-center gap-4 text-center">
            <span className="hidden h-px flex-1 bg-slate-200 sm:block" />
            <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              Powerful Intelligence. <span className="text-accent">Real Impact.</span>
            </h2>
            <span className="hidden h-px flex-1 bg-slate-200 sm:block" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <Card
                  key={cap.title}
                  className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover"
                >
                  <CardContent className="flex h-full flex-col gap-3 p-4">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${cap.tint}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="space-y-1">
                      <h3 className="text-xs font-bold leading-snug text-ink">{cap.title}</h3>
                      <p className="text-[11px] leading-relaxed text-ink-secondary">
                        {cap.description}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Trust and Product Credibility */}
        <section
          id="trust"
          aria-label="Trust and Product Credibility"
          className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
        >
          <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-card">
            <div className="mb-4 flex items-center justify-center gap-4 text-center">
              <span className="hidden h-px flex-1 bg-slate-200 sm:block" />
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                Trusted by Leading Institutions &amp; Companies
              </p>
              <span className="hidden h-px flex-1 bg-slate-200 sm:block" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {TRUST_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-xs font-medium text-ink"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-accent">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="leading-snug">{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Live Platform Health & Environment Verification */}
        <section
          id="live-status"
          aria-label="Platform Status"
          className="mx-auto max-w-7xl px-4 pb-12 pt-2 sm:px-6 lg:px-8"
        >
          <BackendHealthPanel />
        </section>
      </main>
    </div>
  );
}
