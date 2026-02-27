import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, Eye, EyeOff, Loader2, AlertTriangle, CheckCircle, Zap } from "lucide-react";

const Register = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) { toast({ title: "Please agree to the disclaimer", variant: "destructive" }); return; }
    setLoading(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: { emailRedirectTo: window.location.origin },
      });
      if (authError) throw authError;
      if (!authData.user) throw new Error("Registration failed");

      const { data: profileData, error: profileError } = await supabase.from("profiles").insert({
        auth_id: authData.user.id,
        email: form.email,
        name: form.name,
        phone: form.phone,
        kyc_status: "pending",
      }).select().single();
      if (profileError) throw profileError;

      await supabase.from("user_applications").insert({
        profile_id: profileData.id,
        application_status: "pending",
      });

      toast({ title: "Registered Successfully!", description: "Now upload your KYC documents." });
      navigate("/kyc");
    } catch (err: unknown) {
      toast({ title: "Registration Failed", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left panel */}
      <div className="hidden lg:flex w-2/5 gradient-hero flex-col justify-between p-10 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 right-0 w-64 h-64 bg-gold/10 blur-3xl rounded-full" />
          <div className="absolute bottom-20 left-0 w-48 h-48 bg-gold/8 blur-3xl rounded-full" />
        </div>
        <Link to="/" className="flex items-center gap-2.5 relative z-10">
          <div className="w-9 h-9 gradient-gold rounded-xl flex items-center justify-center shadow-gold">
            <TrendingUp className="w-5 h-5 text-navy" />
          </div>
          <div>
            <p className="text-gold font-serif font-bold text-sm">Modhvanik</p>
            <p className="text-primary-foreground/50 text-xs">Wealth Creation Group</p>
          </div>
        </Link>
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-3 py-1 rounded-full text-xs font-semibold mb-5">
            <Zap className="w-3 h-3" /> 100% FREE Membership
          </div>
          <h2 className="font-serif text-3xl font-bold text-primary-foreground mb-4">Join Our Exclusive Wealth Creation Community</h2>
          <p className="text-primary-foreground/60 text-sm mb-8 leading-relaxed">
            Register free, complete KYC, and get WhatsApp group access after admin approval.
          </p>
          <div className="space-y-3">
            {["Register in minutes", "Upload PAN & Aadhaar for verification", "Admin reviews & approves your KYC", "Get exclusive WhatsApp group link"].map((s, i) => (
              <div key={s} className="flex items-center gap-3">
                <CheckCircle className="w-4 h-4 text-gold shrink-0" />
                <p className="text-primary-foreground/75 text-sm">{s}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="text-primary-foreground/30 text-xs relative z-10">⚠️ NOT SEBI Registered — Educational purpose only</p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6 py-12">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-8 lg:hidden text-center">
            <Link to="/" className="inline-flex items-center gap-2 mb-4">
              <div className="w-8 h-8 gradient-gold rounded-xl flex items-center justify-center shadow-gold">
                <TrendingUp className="w-4 h-4 text-navy" />
              </div>
              <span className="font-serif font-bold text-foreground">Modhvanik WCG</span>
            </Link>
          </div>

          <h1 className="font-serif text-3xl font-bold text-foreground mb-1">Create Account</h1>
          <p className="text-muted-foreground text-sm mb-6">Free registration — no charges ever</p>

          {/* SEBI notice */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 mb-6 flex gap-3">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-amber-700 text-xs leading-relaxed">
              <strong>Notice:</strong> Modhvanik Wealth Creation Group is <strong>NOT SEBI registered</strong>. Content is for educational purposes only. Invest at your own risk.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name" className="text-sm font-medium">Full Name *</Label>
              <Input id="name" name="name" value={form.name} onChange={handleChange}
                placeholder="As on Aadhaar card" required className="mt-1.5 h-10" />
            </div>
            <div>
              <Label htmlFor="email" className="text-sm font-medium">Email Address *</Label>
              <Input id="email" name="email" type="email" value={form.email} onChange={handleChange}
                placeholder="your@email.com" required className="mt-1.5 h-10" />
            </div>
            <div>
              <Label htmlFor="phone" className="text-sm font-medium">WhatsApp Number *</Label>
              <Input id="phone" name="phone" value={form.phone} onChange={handleChange}
                placeholder="+91 XXXXX XXXXX" required className="mt-1.5 h-10" />
            </div>
            <div>
              <Label htmlFor="password" className="text-sm font-medium">Password *</Label>
              <div className="relative mt-1.5">
                <Input id="password" name="password" type={showPass ? "text" : "password"}
                  value={form.password} onChange={handleChange}
                  placeholder="Min 6 characters" required minLength={6} className="pr-10 h-10" />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-start gap-3 pt-1">
              <Checkbox id="agree" checked={agreed} onCheckedChange={v => setAgreed(!!v)} className="mt-0.5" />
              <Label htmlFor="agree" className="text-xs text-muted-foreground leading-relaxed cursor-pointer">
                I understand that Modhvanik Wealth Creation Group is <strong className="text-foreground">NOT SEBI registered</strong>.
                All content is for educational purposes only. I agree to the Terms & Conditions and will not hold the group liable for any losses.
              </Label>
            </div>

            <Button type="submit" disabled={loading} className="w-full gradient-gold text-navy font-bold shadow-gold h-11 text-sm">
              {loading
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Creating account...</>
                : <>Register Free & Proceed to KYC </>}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-5">
            Already have an account?{" "}
            <Link to="/login" className="text-gold hover:underline font-medium">Sign in</Link>
          </p>
          <Link to="/" className="block text-center text-xs text-muted-foreground/50 hover:text-muted-foreground mt-3">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
