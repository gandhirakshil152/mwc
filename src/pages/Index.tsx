import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  TrendingUp, Shield, Users, Star, CheckCircle,
  AlertTriangle, ArrowRight, MessageCircle, Zap, Lock
} from "lucide-react";

interface Offer { id: string; title: string; description: string; features: string[]; is_featured: boolean; }
interface Terms { content: string; }

const Index = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [terms, setTerms] = useState<Terms | null>(null);

  useEffect(() => {
    supabase.from("offers").select("*").eq("is_active", true).order("created_at").then(({ data }) => {
      if (data) setOffers(data as Offer[]);
    });
    supabase.from("terms_conditions").select("content").eq("is_active", true).single().then(({ data }) => {
      if (data) setTerms(data);
    });
  }, []);

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">

      {/* ── Navbar ── */}
      <nav className="fixed top-0 w-full z-50 bg-navy/95 backdrop-blur-md border-b border-gold/20">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 gradient-gold rounded-xl flex items-center justify-center shadow-gold animate-pulse-gold">
              <TrendingUp className="w-5 h-5 text-navy" />
            </div>
            <div>
              <p className="text-gold font-serif font-bold text-sm leading-none">Modhvanik</p>
              <p className="text-primary-foreground/60 text-[10px] leading-none mt-0.5">Wealth Creation Group</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <>
                {isAdmin && (
                  <Button onClick={() => navigate("/admin")} size="sm"
                    className="gradient-gold text-navy font-semibold shadow-gold text-xs">
                    Admin Panel
                  </Button>
                )}
                <Button onClick={() => navigate("/dashboard")} size="sm" variant="outline"
                  className="border-gold/30 text-primary-foreground hover:bg-gold/10 text-xs">
                  Dashboard
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm" className="text-primary-foreground/70 hover:text-gold text-xs">Login</Button>
                </Link>
                <Link to="/register">
                  <Button size="sm" className="gradient-gold text-navy font-bold shadow-gold text-xs">
                    Join Free
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="gradient-hero min-h-screen flex items-center pt-16 relative overflow-hidden">
        {/* Background orbs */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-24 right-16 w-80 h-80 rounded-full bg-gold/10 blur-3xl animate-float" />
          <div className="absolute bottom-16 left-10 w-60 h-60 rounded-full bg-gold/8 blur-3xl animate-float" style={{ animationDelay: "1.5s" }} />
          <div className="absolute top-1/2 left-1/2 w-[600px] h-[600px] rounded-full border border-gold/5 -translate-x-1/2 -translate-y-1/2 animate-spin-slow" />
        </div>

        <div className="container relative z-10 py-24">
          <div className="max-w-3xl">
            {/* FREE Badge */}
            <div className="animate-fade-up inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 px-4 py-1.5 rounded-full text-xs font-semibold mb-6 tracking-wide">
              <Zap className="w-3.5 h-3.5" />
              100% FREE — No Hidden Charges
            </div>
            {/* SEBI Tag */}
            <div className="animate-fade-up d-100 inline-flex items-center gap-2 bg-amber-500/15 border border-amber-400/30 text-amber-300 px-4 py-1.5 rounded-full text-xs font-medium mb-8 ml-3 tracking-wide">
              <AlertTriangle className="w-3.5 h-3.5" />
              NOT SEBI Registered
            </div>

            <h1 className="animate-fade-up d-200 font-serif text-5xl md:text-7xl font-extrabold text-primary-foreground leading-[1.08] mb-6">
              Modhvanik<br />
              <span className="text-gold">Wealth Creation</span><br />
              Group
            </h1>

            <p className="animate-fade-up d-300 text-primary-foreground/65 text-lg mb-10 max-w-lg leading-relaxed">
              Join our exclusive community for daily market insights & trading tips.
              Register free, verify your identity, and get WhatsApp access after admin approval.
            </p>

            <div className="animate-fade-up d-400 flex flex-wrap gap-4 mb-14">
              <Link to="/register">
                <Button size="lg" className="gradient-gold text-navy font-bold shadow-gold hover:opacity-90 gap-2 px-8 h-12">
                  Register for Free <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <a href="#how">
                <Button size="lg" variant="outline" className="border-gold/30 text-primary-foreground hover:bg-gold/10 h-12 px-8">
                  How it Works
                </Button>
              </a>
            </div>

            {/* Stats row */}
            <div className="animate-fade-up d-500 flex flex-wrap items-center gap-8">
              {[["500+", "Members"], ["Daily", "Market Tips"], ["Free", "Forever"]].map(([v, l]) => (
                <div key={l}>
                  <p className="font-serif text-2xl font-bold text-gold">{v}</p>
                  <p className="text-primary-foreground/50 text-xs">{l}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Floating card */}
        <div className="hidden lg:flex absolute right-12 top-1/2 -translate-y-1/2 animate-slide-left d-600 animate-float">
          <div className="glass-card rounded-2xl p-6 w-64 shadow-navy">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 gradient-gold rounded-xl flex items-center justify-center shadow-gold">
                <MessageCircle className="w-5 h-5 text-navy" />
              </div>
              <div>
                <p className="text-primary-foreground font-semibold text-sm">WhatsApp Group</p>
                <p className="text-primary-foreground/50 text-xs">Exclusive Access</p>
              </div>
            </div>
            {["Register Free", "Submit KYC", "Admin Approves", "Get Link"].map((s, i) => (
              <div key={s} className="flex items-center gap-2.5 mb-2.5">
                <div className="w-5 h-5 rounded-full bg-gold/20 border border-gold/40 flex items-center justify-center shrink-0">
                  <span className="text-gold text-[9px] font-bold">{i + 1}</span>
                </div>
                <p className="text-primary-foreground/70 text-xs">{s}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SEBI Full Disclaimer ── */}
      <section className="bg-amber-50 border-y border-amber-200 py-5">
        <div className="container">
          <div className="flex gap-3 items-start">
            <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-amber-800 text-sm mb-1">Important Disclaimer</p>
              <p className="text-amber-700 text-xs leading-relaxed">
                {terms?.content || "Modhvanik Wealth Creation Group is NOT registered with SEBI. All information shared is for educational purposes only and does not constitute investment advice. Investing involves risk of loss. Please consult a registered financial advisor."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Why Join ── */}
      <section className="py-24 bg-background">
        <div className="container">
          <div className="text-center mb-16">
            <p className="text-gold text-xs font-semibold tracking-widest uppercase mb-3">Why Join Us</p>
            <h2 className="font-serif text-4xl font-bold text-foreground">Everything You Need, For Free</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: TrendingUp, title: "Daily Market Tips", desc: "Expert analysis and trading opportunities shared every day in our private WhatsApp group." },
              { icon: Shield,     title: "KYC Verified Members", desc: "All members are identity-verified, ensuring a safe and trusted community." },
              { icon: Lock,       title: "Admin Controlled Access", desc: "Admin reviews every application personally before granting group access." },
            ].map(({ icon: Icon, title, desc }, i) => (
              <div key={title}
                className="bg-card border border-border rounded-2xl p-7 hover-lift hover-gold-border shadow-card group">
                <div className="w-12 h-12 gradient-gold rounded-xl flex items-center justify-center mb-5 shadow-gold group-hover:scale-110 transition-transform">
                  <Icon className="w-6 h-6 text-navy" />
                </div>
                <h3 className="font-serif text-xl font-semibold text-foreground mb-2">{title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Offers / Group Benefits ── */}
      {offers.length > 0 && (
        <section className="py-24 gradient-hero relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 right-0 w-72 h-72 bg-gold/8 blur-3xl rounded-full" />
          </div>
          <div className="container relative z-10">
            <div className="text-center mb-16">
              <p className="text-gold text-xs font-semibold tracking-widest uppercase mb-3">Group Benefits</p>
              <h2 className="font-serif text-4xl font-bold text-primary-foreground">What You'll Get</h2>
              <div className="inline-flex items-center gap-2 mt-4 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-4 py-1.5 rounded-full text-sm font-semibold">
                <Zap className="w-3.5 h-3.5" /> Completely FREE — No Charges
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {offers.map(offer => (
                <div key={offer.id}
                  className={`relative rounded-2xl p-6 border hover-lift transition-all ${
                    offer.is_featured
                      ? "bg-gradient-to-br from-gold/25 to-gold/5 border-gold/50 shadow-gold"
                      : "glass-card"
                  }`}>
                  {offer.is_featured && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 gradient-gold text-navy text-xs font-bold px-4 py-1 rounded-full shadow-gold">
                      ★ FEATURED
                    </div>
                  )}
                  <h3 className="font-serif text-xl font-bold text-primary-foreground mb-2">{offer.title}</h3>
                  {offer.description && <p className="text-primary-foreground/55 text-xs mb-5">{offer.description}</p>}
                  <ul className="space-y-2.5 mb-6">
                    {offer.features?.map(f => (
                      <li key={f} className="flex items-start gap-2 text-primary-foreground/80 text-sm">
                        <CheckCircle className="w-4 h-4 text-gold shrink-0 mt-0.5" /> {f}
                      </li>
                    ))}
                  </ul>
                  <Link to="/register">
                    <Button className={`w-full font-semibold ${offer.is_featured ? "gradient-gold text-navy shadow-gold" : "border border-gold/40 text-gold hover:bg-gold/10 bg-transparent"}`}>
                      Join Free <ArrowRight className="w-4 h-4 ml-1.5" />
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── How it Works ── */}
      <section id="how" className="py-24 bg-background">
        <div className="container">
          <div className="text-center mb-16">
            <p className="text-gold text-xs font-semibold tracking-widest uppercase mb-3">Process</p>
            <h2 className="font-serif text-4xl font-bold text-foreground">How to Join</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
            {/* Connector line */}
            <div className="hidden md:block absolute top-7 left-[12.5%] right-[12.5%] h-0.5 bg-gradient-to-r from-transparent via-gold/30 to-transparent" />
            {[
              { step: "01", title: "Register Free", desc: "Fill your name, email & WhatsApp number. No fees." },
              { step: "02", title: "Upload KYC", desc: "Submit PAN card & Aadhaar for identity verification." },
              { step: "03", title: "Admin Review", desc: "Admin verifies your identity documents manually." },
              { step: "04", title: "Get Access", desc: "Receive exclusive WhatsApp group link upon approval." },
            ].map(({ step, title, desc }, i) => (
              <div key={step} className="text-center relative">
                <div className="w-14 h-14 gradient-gold rounded-full flex items-center justify-center mx-auto mb-4 shadow-gold animate-pulse-gold relative z-10">
                  <span className="font-serif font-bold text-navy text-sm">{step}</span>
                </div>
                <h3 className="font-semibold text-foreground mb-1.5">{title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── T&C ── */}
      <section className="py-16 bg-muted/50 border-t border-border">
        <div className="container max-w-3xl">
          <div className="text-center mb-8">
            <p className="text-gold text-xs font-semibold tracking-widest uppercase mb-2">Legal</p>
            <h2 className="font-serif text-3xl font-bold text-foreground">Terms & Conditions</h2>
          </div>
          <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
            <p className="text-muted-foreground text-sm leading-relaxed whitespace-pre-wrap">
              {terms?.content || "Loading terms..."}
            </p>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 gradient-card border-t border-gold/20">
        <div className="container text-center">
          <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-4 py-1.5 rounded-full text-sm font-semibold mb-6">
            <Zap className="w-3.5 h-3.5" /> Joining is 100% Free
          </div>
          <h2 className="font-serif text-4xl font-bold text-primary-foreground mb-4">Ready to Start?</h2>
          <p className="text-primary-foreground/60 mb-8 text-sm max-w-md mx-auto">
            Register free, complete KYC, and get exclusive WhatsApp group access after admin approval.
          </p>
          <Link to="/register">
            <Button size="lg" className="gradient-gold text-navy font-bold shadow-gold hover:opacity-90 gap-2 px-10 h-12">
              Register Now — It's Free <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-navy border-t border-gold/15 py-8">
        <div className="container text-center">
          <div className="flex items-center justify-center gap-2.5 mb-3">
            <div className="w-7 h-7 gradient-gold rounded-lg flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5 text-navy" />
            </div>
            <span className="text-gold font-serif font-bold">Modhvanik Wealth Creation Group</span>
          </div>
          <p className="text-primary-foreground/35 text-xs">
            ⚠️ NOT SEBI REGISTERED. Educational content only. Invest responsibly.
          </p>
          <p className="text-primary-foreground/25 text-xs mt-1.5">© 2024 Modhvanik Wealth Creation Group. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
