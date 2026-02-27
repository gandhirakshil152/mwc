import { useEffect, useState, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  TrendingUp, Users, DollarSign, CheckCircle, XCircle, Clock,
  Eye, LogOut, Plus, Trash2, Edit2, Save, X, FileText,
  BarChart2, Shield, Phone, Mail, Calendar, CreditCard, Fingerprint,
  Search, RefreshCw, Crown, ShieldOff, MessageCircle
} from "lucide-react";

interface UserApplication {
  id: string;
  profile_id: string;
  application_status: string;
  pan_number: string;
  aadhaar_number: string;
  pan_card_path: string;
  aadhaar_card_path: string;
  payment_screenshot_path: string;
  amount_paid: number;
  plan_selected: string;
  admin_comments: string;
  whatsapp_link: string;
  created_at: string;
  profiles: { name: string; email: string; phone: string; created_at: string };
}

interface Offer {
  id: string; title: string; description: string;
  price: number; duration: string; features: string[];
  is_active: boolean; is_featured: boolean;
}

interface Terms { id: string; content: string; version: string; }

type Tab = "pending" | "approved" | "all" | "offers" | "terms" | "revenue" | "admins";

interface AdminUser {
  id: string;
  user_id: string;
  role: string;
  profiles: { name: string; email: string; phone: string; created_at: string };
}

const StatusBadge = ({ status }: { status: string }) => {
  const cfg = {
    approved: "bg-emerald-100 text-emerald-700 border-emerald-200",
    pending: "bg-amber-100 text-amber-700 border-amber-200",
    rejected: "bg-red-100 text-red-700 border-red-200",
  }[status] ?? "bg-muted text-muted-foreground border-border";
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${cfg}`}>
      {status === "approved" && <CheckCircle className="w-3 h-3" />}
      {status === "pending"  && <Clock className="w-3 h-3" />}
      {status === "rejected" && <XCircle className="w-3 h-3" />}
      {status}
    </span>
  );
};

const AdminDashboard = () => {
  const { user, isAdmin, signOut, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("pending");
  const [applications, setApplications] = useState<UserApplication[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [terms, setTerms] = useState<Terms | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Review modal
  const [selectedApp, setSelectedApp] = useState<UserApplication | null>(null);
  const [adminComment, setAdminComment] = useState("");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Offer editing
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null);
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [newOffer, setNewOffer] = useState({ title: "", description: "", price: "", duration: "", features: "" });

  // Terms
  const [editingTerms, setEditingTerms] = useState(false);
  const [termsContent, setTermsContent] = useState("");

  // Admins
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);

  // Default WhatsApp group link (saved in localStorage for quick access)
  const [defaultWaLink, setDefaultWaLink] = useState(() => localStorage.getItem("default_wa_link") || "");

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) navigate("/login");
  }, [user, isAdmin, loading, navigate]);

  const fetchData = useCallback(async () => {
    setDataLoading(true);
    const [appsRes, offersRes, termsRes, adminsRes] = await Promise.all([
      supabase.from("user_applications").select("*, profiles(name, email, phone, created_at)").order("created_at", { ascending: false }),
      supabase.from("offers").select("*").order("price"),
      supabase.from("terms_conditions").select("*").eq("is_active", true).maybeSingle(),
      supabase.from("user_roles").select("*, profiles(name, email, phone, created_at)").eq("role", "admin"),
    ]);
    if (appsRes.data)   setApplications(appsRes.data as unknown as UserApplication[]);
    if (offersRes.data) setOffers(offersRes.data as Offer[]);
    if (termsRes.data)  { setTerms(termsRes.data as Terms); setTermsContent(termsRes.data.content); }
    if (adminsRes.data) setAdminUsers(adminsRes.data as unknown as AdminUser[]);
    setDataLoading(false);
  }, []);

  useEffect(() => { if (isAdmin) fetchData(); }, [isAdmin, fetchData]);

  const handleApprove = async () => {
    if (!selectedApp) return;
    if (!whatsappLink.trim()) { toast({ title: "Enter WhatsApp group link", variant: "destructive" }); return; }
    setActionLoading(true);
    await Promise.all([
      supabase.from("user_applications").update({ application_status: "approved", admin_comments: adminComment, whatsapp_link: whatsappLink }).eq("id", selectedApp.id),
      supabase.from("profiles").update({ kyc_status: "approved" }).eq("id", selectedApp.profile_id),
    ]);
    toast({ title: "✅ Approved!", description: `${selectedApp.profiles?.name} can now join the group.` });
    setSelectedApp(null); setAdminComment(""); setWhatsappLink("");
    await fetchData(); setActionLoading(false);
  };

  const handleReject = async () => {
    if (!selectedApp) return;
    setActionLoading(true);
    await Promise.all([
      supabase.from("user_applications").update({ application_status: "rejected", admin_comments: adminComment }).eq("id", selectedApp.id),
      supabase.from("profiles").update({ kyc_status: "rejected" }).eq("id", selectedApp.profile_id),
    ]);
    toast({ title: "Rejected", variant: "destructive" });
    setSelectedApp(null); setAdminComment("");
    await fetchData(); setActionLoading(false);
  };

  const viewDoc = async (bucket: string, path: string) => {
    const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 60);
    if (data) window.open(data.signedUrl, "_blank");
    else toast({ title: "Could not open document", variant: "destructive" });
  };

  const handleSaveOffer = async () => {
    if (editingOffer) {
      await supabase.from("offers").update({ ...editingOffer }).eq("id", editingOffer.id);
      setEditingOffer(null);
    } else {
      await supabase.from("offers").insert({
        title: newOffer.title, description: newOffer.description,
        price: Number(newOffer.price), duration: newOffer.duration,
        features: newOffer.features.split(",").map(f => f.trim()).filter(Boolean),
        is_active: true, is_featured: false,
      });
      setNewOffer({ title: "", description: "", price: "", duration: "", features: "" });
      setShowOfferForm(false);
    }
    toast({ title: "Offer saved!" });
    await fetchData();
  };

  const handleSaveTerms = async () => {
    if (terms) await supabase.from("terms_conditions").update({ content: termsContent }).eq("id", terms.id);
    else await supabase.from("terms_conditions").insert({ content: termsContent, version: "1.0", is_active: true });
    toast({ title: "Terms & Conditions updated!" });
    setEditingTerms(false);
    await fetchData();
  };

  const filteredApps = applications.filter(a => {
    const matchesTab = tab === "all" ? true : tab === "approved" ? a.application_status === "approved" : tab === "pending" ? a.application_status === "pending" : true;
    const matchesSearch = !search || a.profiles?.name?.toLowerCase().includes(search.toLowerCase()) || a.profiles?.email?.toLowerCase().includes(search.toLowerCase()) || a.profiles?.phone?.includes(search);
    return matchesTab && matchesSearch;
  });

  const stats = {
    total: applications.length,
    pending: applications.filter(a => a.application_status === "pending").length,
    approved: applications.filter(a => a.application_status === "approved").length,
    rejected: applications.filter(a => a.application_status === "rejected").length,
  };

  const tabs: { id: Tab; label: string; icon: React.ElementType; count?: number }[] = [
    { id: "pending",  label: "Pending",  icon: Clock,      count: stats.pending  },
    { id: "approved", label: "Approved", icon: CheckCircle,count: stats.approved },
    { id: "all",      label: "All Users",icon: Users,      count: stats.total   },
    { id: "admins",   label: "Admins",   icon: Crown,      count: adminUsers.length },
    { id: "offers",   label: "Offers",   icon: BarChart2              },
    { id: "terms",    label: "T & C",    icon: FileText               },
    { id: "revenue",  label: "Revenue",  icon: DollarSign             },
  ];

  if (loading || dataLoading) return (
    <div className="min-h-screen gradient-hero flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-gold border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="bg-navy border-b border-gold/20 px-4 h-14 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 gradient-gold rounded-lg flex items-center justify-center shadow-gold">
            <TrendingUp className="w-3.5 h-3.5 text-navy" />
          </div>
          <div>
            <p className="text-gold font-serif font-bold text-sm leading-none">Admin Panel</p>
            <p className="text-primary-foreground/40 text-[10px]">Modhvanik WCG</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button size="sm" variant="ghost" onClick={fetchData} className="text-primary-foreground/60 hover:text-gold h-8 w-8 p-0">
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={async () => { await signOut(); navigate("/"); }}
            className="text-primary-foreground/60 hover:text-primary-foreground text-xs gap-1.5">
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </Button>
        </div>
      </nav>

      <div className="container py-7 px-4">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 animate-fade-up">
          {[
            { icon: Users,    label: "Total Users", value: stats.total,   color: "text-foreground" },
            { icon: Clock,    label: "Pending KYC", value: stats.pending,  color: "text-amber-600"  },
            { icon: CheckCircle, label: "Approved",    value: stats.approved, color: "text-emerald-600"},
            { icon: XCircle,  label: "Rejected",    value: stats.rejected, color: "text-red-500"    },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="bg-card border border-border rounded-2xl p-5 shadow-card hover-lift">
              <div className="flex items-center gap-2 mb-2">
                <Icon className={`w-4 h-4 ${color}`} />
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
              <p className={`font-serif text-3xl font-bold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 mb-6 overflow-x-auto pb-1 animate-fade-up d-100">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                tab === t.id
                  ? "gradient-gold text-navy shadow-gold"
                  : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80"
              }`}>
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
              {t.count !== undefined && (
                <span className={`text-xs rounded-full px-1.5 py-0.5 font-bold ${tab === t.id ? "bg-navy/20 text-navy" : "bg-background text-foreground"}`}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ─── Users Tabs ─── */}
        {(tab === "pending" || tab === "approved" || tab === "all") && (
          <div className="animate-fade-up d-200">
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by name, email or phone..."
                className="pl-9 h-10"
              />
            </div>

            <div className="space-y-3">
              {filteredApps.map(app => (
                <div key={app.id} className="bg-card border border-border rounded-2xl p-5 shadow-card hover-gold-border hover-lift transition-all">
                  <div className="flex flex-wrap items-start gap-4 justify-between">
                    {/* Left: user info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 gradient-gold rounded-full flex items-center justify-center shadow-gold shrink-0">
                          <span className="text-navy font-bold text-sm">{app.profiles?.name?.[0]?.toUpperCase()}</span>
                        </div>
                        <div>
                          <p className="font-semibold text-foreground text-sm">{app.profiles?.name}</p>
                          <StatusBadge status={app.application_status} />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 mt-2 text-xs">
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Mail className="w-3 h-3 shrink-0" /> {app.profiles?.email}
                        </div>
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Phone className="w-3 h-3 shrink-0" /> {app.profiles?.phone || "—"}
                        </div>
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Calendar className="w-3 h-3 shrink-0" /> Joined: {new Date(app.profiles?.created_at || app.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                        </div>
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Calendar className="w-3 h-3 shrink-0" /> Applied: {new Date(app.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                        </div>
                        {app.pan_number && (
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <CreditCard className="w-3 h-3 shrink-0" /> PAN: <span className="font-mono font-medium text-foreground">{app.pan_number}</span>
                          </div>
                        )}
                        {app.aadhaar_number && (
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Fingerprint className="w-3 h-3 shrink-0" /> Aadhaar: <span className="font-mono font-medium text-foreground">{"•".repeat(8)}{app.aadhaar_number.slice(-4)}</span>
                          </div>
                        )}
                        {app.plan_selected && (
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Shield className="w-3 h-3 shrink-0" /> Plan: {app.plan_selected}
                          </div>
                        )}
                      </div>

                      {/* KYC Status chips */}
                      <div className="flex gap-2 mt-3 flex-wrap">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${app.pan_card_path ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-muted text-muted-foreground border-border"}`}>
                          PAN {app.pan_card_path ? "✓ Uploaded" : "✗ Missing"}
                        </span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${app.aadhaar_card_path ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-muted text-muted-foreground border-border"}`}>
                          Aadhaar {app.aadhaar_card_path ? "✓ Uploaded" : "✗ Missing"}
                        </span>
                      </div>

                      {app.admin_comments && (
                        <p className="text-xs text-muted-foreground mt-2 italic">💬 "{app.admin_comments}"</p>
                      )}
                    </div>

                    {/* Right: action buttons */}
                    <div className="flex flex-col gap-2 shrink-0">
                      {app.pan_card_path && (
                        <Button size="sm" variant="outline" className="text-xs h-7 px-3 gap-1 hover:border-gold/40"
                          onClick={() => viewDoc("kyc-documents", app.pan_card_path)}>
                          <Eye className="w-3 h-3" /> PAN
                        </Button>
                      )}
                      {app.aadhaar_card_path && (
                        <Button size="sm" variant="outline" className="text-xs h-7 px-3 gap-1 hover:border-gold/40"
                          onClick={() => viewDoc("kyc-documents", app.aadhaar_card_path)}>
                          <Eye className="w-3 h-3" /> Aadhaar
                        </Button>
                      )}
                      {app.application_status === "pending" && (
                        <Button size="sm" className="gradient-gold text-navy text-xs h-8 px-3 font-bold shadow-gold"
                          onClick={() => { setSelectedApp(app); setAdminComment(app.admin_comments || ""); setWhatsappLink(app.whatsapp_link || defaultWaLink); }}>
                          Review
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {filteredApps.length === 0 && (
                <div className="text-center py-16 text-muted-foreground">
                  <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p className="text-sm">No users found</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── Review Modal ─── */}
        {selectedApp && (
          <div className="fixed inset-0 bg-foreground/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-navy animate-scale-in">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-serif text-xl font-bold text-foreground">Review Application</h3>
                <button onClick={() => setSelectedApp(null)} className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center hover:bg-muted/80">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* User detail snapshot */}
              <div className="bg-muted/60 rounded-xl p-4 mb-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Name</span>
                  <span className="font-semibold text-foreground">{selectedApp.profiles?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">WhatsApp</span>
                  <span className="font-medium text-foreground">{selectedApp.profiles?.phone}</span>
                </div>
                {selectedApp.pan_number && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">PAN</span>
                    <span className="font-mono font-medium text-foreground">{selectedApp.pan_number}</span>
                  </div>
                )}
                {selectedApp.aadhaar_number && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Aadhaar</span>
                    <span className="font-mono font-medium text-foreground">{"•".repeat(8)}{selectedApp.aadhaar_number.slice(-4)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Applied</span>
                  <span className="text-foreground">{new Date(selectedApp.created_at).toLocaleDateString("en-IN")}</span>
                </div>
              </div>

              {/* View docs */}
              <div className="flex gap-2 mb-4">
                {selectedApp.pan_card_path && (
                  <Button size="sm" variant="outline" className="flex-1 gap-1 text-xs" onClick={() => viewDoc("kyc-documents", selectedApp.pan_card_path)}>
                    <Eye className="w-3 h-3" /> View PAN
                  </Button>
                )}
                {selectedApp.aadhaar_card_path && (
                  <Button size="sm" variant="outline" className="flex-1 gap-1 text-xs" onClick={() => viewDoc("kyc-documents", selectedApp.aadhaar_card_path)}>
                    <Eye className="w-3 h-3" /> View Aadhaar
                  </Button>
                )}
              </div>

              <div className="space-y-3 mb-4">
                <div>
                  <Label className="text-sm font-medium">WhatsApp Group Link *</Label>
                  <Input value={whatsappLink} onChange={e => setWhatsappLink(e.target.value)}
                    placeholder="https://chat.whatsapp.com/..." className="mt-1.5 text-sm h-10" />
                </div>
                <div>
                  <Label className="text-sm font-medium">Note for User <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <Textarea value={adminComment} onChange={e => setAdminComment(e.target.value)}
                    placeholder="Any message for the user..." className="mt-1.5 text-sm resize-none" rows={2} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button onClick={handleApprove} disabled={actionLoading} className="gradient-gold text-navy font-bold shadow-gold gap-1.5">
                  <CheckCircle className="w-4 h-4" /> Approve
                </Button>
                <Button onClick={handleReject} disabled={actionLoading} variant="destructive" className="gap-1.5">
                  <XCircle className="w-4 h-4" /> Reject
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ─── Offers Tab ─── */}
        {tab === "offers" && (
          <div className="animate-fade-up d-200">
            <div className="flex justify-between items-center mb-5">
              <h2 className="font-serif text-xl font-bold text-foreground">Manage Group Benefits / Offers</h2>
              <Button size="sm" onClick={() => setShowOfferForm(true)} className="gradient-gold text-navy font-bold shadow-gold gap-1.5 text-xs">
                <Plus className="w-3.5 h-3.5" /> Add New
              </Button>
            </div>

            {showOfferForm && (
              <div className="bg-card border border-gold/20 rounded-2xl p-5 mb-5 shadow-card animate-scale-in">
                <h3 className="font-semibold text-foreground mb-4">New Offer / Benefit</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <Label className="text-xs">Title *</Label>
                    <Input value={newOffer.title} onChange={e => setNewOffer(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Basic Access" className="mt-1 text-sm h-9" />
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">Description</Label>
                    <Input value={newOffer.description} onChange={e => setNewOffer(p => ({ ...p, description: e.target.value }))} placeholder="Short description" className="mt-1 text-sm h-9" />
                  </div>
                  <div>
                    <Label className="text-xs">Price (₹) — 0 for Free</Label>
                    <Input type="number" value={newOffer.price} onChange={e => setNewOffer(p => ({ ...p, price: e.target.value }))} placeholder="0" className="mt-1 text-sm h-9" />
                  </div>
                  <div>
                    <Label className="text-xs">Duration</Label>
                    <Input value={newOffer.duration} onChange={e => setNewOffer(p => ({ ...p, duration: e.target.value }))} placeholder="Lifetime / 3 Months" className="mt-1 text-sm h-9" />
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">Features (comma-separated)</Label>
                    <Input value={newOffer.features} onChange={e => setNewOffer(p => ({ ...p, features: e.target.value }))} placeholder="Daily Tips, Live Sessions, ..." className="mt-1 text-sm h-9" />
                  </div>
                </div>
                <div className="flex gap-2 mt-4">
                  <Button size="sm" onClick={handleSaveOffer} className="gradient-gold text-navy font-bold gap-1"><Save className="w-3.5 h-3.5" /> Save</Button>
                  <Button size="sm" variant="ghost" onClick={() => setShowOfferForm(false)} className="gap-1"><X className="w-3.5 h-3.5" /> Cancel</Button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {offers.map(offer => (
                <div key={offer.id} className="bg-card border border-border rounded-2xl p-5 shadow-card hover-gold-border">
                  {editingOffer?.id === offer.id ? (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2">
                        <Label className="text-xs">Title</Label>
                        <Input value={editingOffer.title} onChange={e => setEditingOffer(p => p && { ...p, title: e.target.value })} className="mt-1 text-sm h-9" />
                      </div>
                      <div>
                        <Label className="text-xs">Price (₹)</Label>
                        <Input type="number" value={editingOffer.price} onChange={e => setEditingOffer(p => p && { ...p, price: Number(e.target.value) })} className="mt-1 text-sm h-9" />
                      </div>
                      <div>
                        <Label className="text-xs">Duration</Label>
                        <Input value={editingOffer.duration} onChange={e => setEditingOffer(p => p && { ...p, duration: e.target.value })} className="mt-1 text-sm h-9" />
                      </div>
                      <div className="col-span-2">
                        <Label className="text-xs">Description</Label>
                        <Input value={editingOffer.description} onChange={e => setEditingOffer(p => p && { ...p, description: e.target.value })} className="mt-1 text-sm h-9" />
                      </div>
                      <div className="col-span-2">
                        <Label className="text-xs">Features (comma-separated)</Label>
                        <Input value={editingOffer.features?.join(", ")} onChange={e => setEditingOffer(p => p && { ...p, features: e.target.value.split(",").map(f => f.trim()) })} className="mt-1 text-sm h-9" />
                      </div>
                      <div className="flex items-center gap-3 col-span-2">
                        <label className="flex items-center gap-2 text-xs cursor-pointer">
                          <input type="checkbox" checked={editingOffer.is_featured} onChange={e => setEditingOffer(p => p && { ...p, is_featured: e.target.checked })} />
                          Featured
                        </label>
                        <label className="flex items-center gap-2 text-xs cursor-pointer">
                          <input type="checkbox" checked={editingOffer.is_active} onChange={e => setEditingOffer(p => p && { ...p, is_active: e.target.checked })} />
                          Active
                        </label>
                      </div>
                      <div className="flex gap-2 col-span-2">
                        <Button size="sm" onClick={handleSaveOffer} className="gradient-gold text-navy font-bold gap-1"><Save className="w-3.5 h-3.5" /> Save</Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingOffer(null)} className="gap-1"><X className="w-3.5 h-3.5" /> Cancel</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-semibold text-foreground">{offer.title}</p>
                          {offer.is_featured && <span className="gradient-gold text-navy text-[10px] px-2 py-0.5 rounded-full font-bold">FEATURED</span>}
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${offer.is_active ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"}`}>
                            {offer.is_active ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <p className="text-gold font-bold text-sm">{Number(offer.price) === 0 ? "FREE" : `₹${offer.price.toLocaleString()}`} {offer.duration && `/ ${offer.duration}`}</p>
                        {offer.description && <p className="text-xs text-muted-foreground mt-0.5">{offer.description}</p>}
                        {offer.features?.length > 0 && (
                          <p className="text-xs text-muted-foreground mt-1">✦ {offer.features.join("  ✦  ")}</p>
                        )}
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button onClick={() => setEditingOffer(offer)} className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors">
                          <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                        <button onClick={async () => { await supabase.from("offers").delete().eq("id", offer.id); toast({ title: "Deleted" }); fetchData(); }}
                          className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center hover:bg-destructive/20 hover:text-destructive transition-colors">
                          <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── Terms Tab ─── */}
        {tab === "terms" && (
          <div className="animate-fade-up d-200">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-serif text-xl font-bold text-foreground">Terms & Conditions</h2>
              {!editingTerms ? (
                <Button size="sm" onClick={() => setEditingTerms(true)} className="gradient-gold text-navy font-bold gap-1.5 text-xs">
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleSaveTerms} className="gradient-gold text-navy font-bold gap-1.5 text-xs">
                    <Save className="w-3.5 h-3.5" /> Save
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { setEditingTerms(false); setTermsContent(terms?.content || ""); }} className="gap-1 text-xs">
                    <X className="w-3.5 h-3.5" /> Cancel
                  </Button>
                </div>
              )}
            </div>
            <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
              <div className="text-xs text-muted-foreground mb-3 flex items-center gap-2">
                <FileText className="w-3.5 h-3.5" />
                This disclaimer is displayed on the homepage and registration page.
              </div>
              {editingTerms ? (
                <Textarea value={termsContent} onChange={e => setTermsContent(e.target.value)}
                  rows={14} className="text-sm resize-none font-sans" placeholder="Enter terms and conditions..." />
              ) : (
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {terms?.content || "No terms set yet. Click Edit to add."}
                </p>
              )}
            </div>
          </div>
        )}

        {/* ─── Revenue Tab ─── */}
        {tab === "revenue" && (
          <div className="animate-fade-up d-200">
            <h2 className="font-serif text-xl font-bold text-foreground mb-5">Revenue Overview</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              {[
                { label: "Total Members",   value: stats.total,    sub: "registered" },
                { label: "Active Members",  value: stats.approved, sub: "approved & in group" },
                { label: "Pending Review",  value: stats.pending,  sub: "awaiting approval" },
              ].map(({ label, value, sub }) => (
                <div key={label} className="bg-card border border-border rounded-2xl p-5 shadow-card">
                  <p className="text-xs text-muted-foreground mb-1">{label}</p>
                  <p className="font-serif text-3xl font-bold text-foreground">{value}</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">{sub}</p>
                </div>
              ))}
            </div>

            {/* Approved members list */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-card">
              <div className="p-4 border-b border-border flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-accent" />
                <h3 className="font-semibold text-foreground text-sm">Approved Members</h3>
                <span className="ml-auto text-xs text-muted-foreground">{stats.approved} members</span>
              </div>
              <div className="divide-y divide-border">
                {applications.filter(a => a.application_status === "approved").map(app => (
                  <div key={app.id} className="px-5 py-3.5 flex items-center justify-between hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 gradient-gold rounded-full flex items-center justify-center shadow-gold shrink-0">
                        <span className="text-navy font-bold text-xs">{app.profiles?.name?.[0]?.toUpperCase()}</span>
                      </div>
                      <div>
                        <p className="font-medium text-foreground text-sm">{app.profiles?.name}</p>
                        <p className="text-xs text-muted-foreground">{app.profiles?.phone}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">{app.plan_selected || "Free"}</p>
                      <p className="text-xs text-muted-foreground/60">{new Date(app.created_at).toLocaleDateString("en-IN")}</p>
                    </div>
                  </div>
                ))}
                {stats.approved === 0 && (
                  <p className="text-center py-10 text-muted-foreground text-sm">No approved members yet</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ─── Admins Tab ─── */}
        {tab === "admins" && (
          <div className="animate-fade-up d-200">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-serif text-xl font-bold text-foreground">Admin Management</h2>
              <span className="text-xs text-muted-foreground">{adminUsers.length} admin{adminUsers.length !== 1 ? "s" : ""}</span>
            </div>

            {/* Default WhatsApp Group Link */}
            <div className="bg-card border border-gold/20 rounded-2xl p-5 mb-5 shadow-card">
              <h3 className="font-semibold text-foreground text-sm mb-1 flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-gold" /> Default WhatsApp Group Link
              </h3>
              <p className="text-xs text-muted-foreground mb-3">
                This link auto-fills when you approve a user. You can still override it per user.
              </p>
              <div className="flex gap-2">
                <Input
                  value={defaultWaLink}
                  onChange={e => setDefaultWaLink(e.target.value)}
                  placeholder="https://chat.whatsapp.com/..."
                  className="h-9 text-sm flex-1"
                />
                <Button
                  size="sm"
                  className="gradient-gold text-navy font-bold shadow-gold text-xs shrink-0"
                  onClick={() => {
                    localStorage.setItem("default_wa_link", defaultWaLink);
                    toast({ title: "✅ Default link saved!", description: "It will auto-fill when you approve users." });
                  }}
                >
                  Save Link
                </Button>
              </div>
              {defaultWaLink && (
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[10px] bg-accent/20 text-accent border border-accent/30 rounded-full px-2 py-0.5 font-semibold">✓ Link set</span>
                  <a href={defaultWaLink} target="_blank" rel="noopener noreferrer" className="text-xs text-gold hover:underline truncate max-w-[250px]">{defaultWaLink}</a>
                </div>
              )}
            </div>

            {/* Promote a user to admin */}
            <div className="bg-card border border-gold/20 rounded-2xl p-5 mb-5 shadow-card">
              <h3 className="font-semibold text-foreground text-sm mb-3 flex items-center gap-2">
                <Crown className="w-4 h-4 text-gold" /> Promote User to Admin
              </h3>
              <p className="text-xs text-muted-foreground mb-3">
                Enter the exact email address of a registered user to promote them to admin.
              </p>
              <div className="flex gap-2">
                <Input
                  id="promote-email"
                  placeholder="user@email.com"
                  className="h-9 text-sm flex-1"
                />
                <Button
                  size="sm"
                  className="gradient-gold text-navy font-bold shadow-gold gap-1.5 text-xs shrink-0"
                  onClick={async () => {
                    const email = (document.getElementById("promote-email") as HTMLInputElement)?.value?.trim();
                    if (!email) { toast({ title: "Enter an email", variant: "destructive" }); return; }
                    const { data: prof } = await supabase.from("profiles").select("id").eq("email", email).single();
                    if (!prof) { toast({ title: "User not found", variant: "destructive" }); return; }
                    const { error } = await supabase.from("user_roles").upsert({ user_id: prof.id, role: "admin" }, { onConflict: "user_id,role" });
                    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
                    toast({ title: "✅ Promoted to Admin!", description: `${email} is now an admin.` });
                    (document.getElementById("promote-email") as HTMLInputElement).value = "";
                    await fetchData();
                  }}
                >
                  <Crown className="w-3.5 h-3.5" /> Promote
                </Button>
              </div>
            </div>

            {/* Current admins list */}
            <div className="space-y-3">
              {adminUsers.map(admin => {
                const isSelf = admin.profiles?.email === user?.email;
                return (
                  <div key={admin.id} className="bg-card border border-border rounded-2xl p-5 shadow-card hover-gold-border">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 gradient-gold rounded-full flex items-center justify-center shadow-gold shrink-0">
                          <span className="text-navy font-bold text-sm">{admin.profiles?.name?.[0]?.toUpperCase()}</span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-foreground text-sm">{admin.profiles?.name}</p>
                            <span className="gradient-gold text-navy text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                              <Crown className="w-2.5 h-2.5" /> Admin
                            </span>
                            {isSelf && <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">You</span>}
                          </div>
                          <p className="text-xs text-muted-foreground">{admin.profiles?.email}</p>
                          {admin.profiles?.phone && <p className="text-xs text-muted-foreground">{admin.profiles?.phone}</p>}
                        </div>
                      </div>
                      {!isSelf && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs h-8 px-3 gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10 shrink-0"
                          onClick={async () => {
                            await supabase.from("user_roles")
                              .update({ role: "client" })
                              .eq("user_id", admin.user_id)
                              .eq("role", "admin");
                            toast({ title: "Admin role removed", description: `${admin.profiles?.name} is now a regular client.` });
                            await fetchData();
                          }}
                        >
                          <ShieldOff className="w-3.5 h-3.5" /> Remove Admin
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
              {adminUsers.length === 0 && (
                <div className="text-center py-10 text-muted-foreground">
                  <Shield className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  <p className="text-sm">No admins found</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
