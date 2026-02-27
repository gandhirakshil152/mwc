import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  TrendingUp, CheckCircle, Clock, XCircle, Upload,
  LogOut, MessageCircle, FileCheck, User, Phone, Mail
} from "lucide-react";

interface Application {
  id: string;
  application_status: string;
  admin_comments: string;
  plan_selected: string;
  whatsapp_link: string;
  pan_card_path: string;
  aadhaar_card_path: string;
  created_at: string;
}

const statusConfig = {
  approved: { icon: CheckCircle, label: "Approved",      cls: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  pending:  { icon: Clock,        label: "Pending Review",cls: "bg-amber-100 text-amber-700 border-amber-200" },
  rejected: { icon: XCircle,      label: "Rejected",     cls: "bg-red-100 text-red-700 border-red-200" },
};

const Dashboard = () => {
  const { user, profile, signOut, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [application, setApplication] = useState<Application | null>(null);
  const [appLoading, setAppLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [user, loading, navigate]);

  useEffect(() => {
    if (profile) {
      supabase.from("user_applications").select("*").eq("profile_id", profile.id).maybeSingle()
        .then(({ data }) => { setApplication(data as Application | null); setAppLoading(false); });
    }
  }, [profile]);

  const kycComplete = application?.pan_card_path && application?.aadhaar_card_path;
  const status = (application?.application_status as keyof typeof statusConfig) || "pending";
  const StatusIcon = statusConfig[status]?.icon ?? Clock;

  if (loading || appLoading) {
    return (
      <div className="min-h-screen gradient-hero flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="bg-navy border-b border-gold/20 px-4 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-7 h-7 gradient-gold rounded-lg flex items-center justify-center shadow-gold">
            <TrendingUp className="w-3.5 h-3.5 text-navy" />
          </div>
          <span className="text-gold font-serif font-bold text-sm">Modhvanik WCG</span>
        </Link>
        <Button variant="ghost" size="sm" onClick={async () => { await signOut(); navigate("/"); }}
          className="text-primary-foreground/60 hover:text-primary-foreground text-xs gap-1.5">
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </Button>
      </nav>

      <div className="container max-w-2xl py-10 px-4">
        {/* Welcome */}
        <div className="animate-fade-up mb-8">
          <h1 className="font-serif text-3xl font-bold text-foreground">
            Hello, <span className="text-gold">{profile?.name}</span> 👋
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Welcome to Modhvanik Wealth Creation Group</p>
        </div>

        {/* Profile Card */}
        <div className="animate-fade-up d-100 bg-card border border-border rounded-2xl p-5 shadow-card mb-5">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Your Profile</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { icon: User,  label: "Name",    value: profile?.name },
              { icon: Mail,  label: "Email",   value: profile?.email },
              { icon: Phone, label: "WhatsApp",value: profile?.phone },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-2.5 bg-muted/60 rounded-xl px-3 py-2.5">
                <Icon className="w-4 h-4 text-gold shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-muted-foreground">{label}</p>
                  <p className="text-sm font-medium text-foreground truncate">{value || "—"}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Application Status */}
        {application ? (
          <div className="animate-fade-up d-200 bg-card border border-border rounded-2xl p-6 shadow-card mb-5">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-serif text-xl font-bold text-foreground">Application Status</h2>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border ${statusConfig[status]?.cls}`}>
                <StatusIcon className="w-4 h-4" /> {statusConfig[status]?.label}
              </span>
            </div>

            {/* Timeline */}
            <div className="space-y-0 mb-5">
              {[
                { label: "Account Created",   done: true },
                { label: "KYC Submitted",     done: !!kycComplete },
                { label: "Admin Verification",done: status === "approved" },
                { label: "WhatsApp Access",   done: status === "approved" && !!application.whatsapp_link },
              ].map(({ label, done }, i, arr) => (
                <div key={label} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${done ? "gradient-gold shadow-gold" : "bg-muted border border-border"}`}>
                      {done ? <CheckCircle className="w-3.5 h-3.5 text-navy" /> : <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />}
                    </div>
                    {i < arr.length - 1 && <div className={`w-0.5 h-6 mt-0.5 ${done ? "bg-gold/40" : "bg-border"}`} />}
                  </div>
                  <p className={`text-sm pt-1 ${done ? "text-foreground font-medium" : "text-muted-foreground"}`}>{label}</p>
                </div>
              ))}
            </div>

            {application.admin_comments && (
              <div className="bg-muted rounded-xl p-3.5 mb-4">
                <p className="text-xs text-muted-foreground font-semibold mb-1">Note from Admin:</p>
                <p className="text-sm text-foreground">{application.admin_comments}</p>
              </div>
            )}

            {/* WhatsApp button */}
            {status === "approved" && application.whatsapp_link ? (
              <a href={application.whatsapp_link} target="_blank" rel="noopener noreferrer">
                <Button className="w-full gradient-gold text-navy font-bold shadow-gold gap-2 h-11 animate-pulse-gold">
                  <MessageCircle className="w-5 h-5" /> Join WhatsApp Group
                </Button>
              </a>
            ) : status === "pending" ? (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-700">
                🕐 Your application is under review. Admin will approve once KYC is verified.
              </div>
            ) : status === "rejected" ? (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
                ❌ Your application was rejected. Check the admin note above for details.
              </div>
            ) : null}
          </div>
        ) : (
          <div className="animate-fade-up d-200 bg-card border border-border rounded-2xl p-8 text-center shadow-card mb-5">
            <p className="text-muted-foreground text-sm mb-4">No application found.</p>
            <Link to="/register"><Button className="gradient-gold text-navy font-bold shadow-gold">Register Now</Button></Link>
          </div>
        )}

        {/* KYC Card */}
        {application && (
          <div className="animate-fade-up d-300 bg-card border border-border rounded-2xl p-5 shadow-card">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-foreground mb-1">KYC Documents</h3>
                <div className="flex items-center gap-4 text-sm">
                  <span className={`flex items-center gap-1 ${application.pan_card_path ? "text-emerald-600" : "text-muted-foreground"}`}>
                    <FileCheck className="w-3.5 h-3.5" /> PAN Card {application.pan_card_path ? "✓" : "Pending"}
                  </span>
                  <span className={`flex items-center gap-1 ${application.aadhaar_card_path ? "text-emerald-600" : "text-muted-foreground"}`}>
                    <FileCheck className="w-3.5 h-3.5" /> Aadhaar {application.aadhaar_card_path ? "✓" : "Pending"}
                  </span>
                </div>
              </div>
              {!kycComplete && (
                <Link to="/kyc">
                  <Button size="sm" className="gradient-gold text-navy font-semibold shadow-gold gap-1.5 text-xs">
                    <Upload className="w-3.5 h-3.5" /> Upload KYC
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
