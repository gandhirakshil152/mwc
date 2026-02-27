import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, Upload, Loader2, FileCheck, ArrowRight, Shield, CheckCircle } from "lucide-react";

const KYCUpload = () => {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [panFile, setPanFile] = useState<File | null>(null);
  const [aadhaarFile, setAadhaarFile] = useState<File | null>(null);
  const [panNumber, setPanNumber] = useState("");
  const [aadhaarNumber, setAadhaarNumber] = useState("");

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!panFile || !aadhaarFile) {
      toast({ title: "Upload both PAN card and Aadhaar card", variant: "destructive" });
      return;
    }
    if (!profile) { navigate("/login"); return; }
    setLoading(true);
    try {
      const authUser = (await supabase.auth.getUser()).data.user;
      if (!authUser) throw new Error("Not authenticated");

      const panPath = `${authUser.id}/pan_${Date.now()}.${panFile.name.split(".").pop()}`;
      const aadhaarPath = `${authUser.id}/aadhaar_${Date.now()}.${aadhaarFile.name.split(".").pop()}`;

      const [panRes, aadhaarRes] = await Promise.all([
        supabase.storage.from("kyc-documents").upload(panPath, panFile),
        supabase.storage.from("kyc-documents").upload(aadhaarPath, aadhaarFile),
      ]);
      if (panRes.error) throw panRes.error;
      if (aadhaarRes.error) throw aadhaarRes.error;

      await supabase.from("user_applications")
        .update({ pan_card_path: panPath, aadhaar_card_path: aadhaarPath, pan_number: panNumber, aadhaar_number: aadhaarNumber })
        .eq("profile_id", profile.id);

      await refreshProfile();
      toast({ title: "KYC Submitted!", description: "Admin will review your documents shortly." });
      navigate("/dashboard");
    } catch (err: unknown) {
      toast({ title: "Upload Failed", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    }
    setLoading(false);
  };

  const UploadBox = ({ label, file, onFile, id }: { label: string; file: File | null; onFile: (f: File) => void; id: string }) => (
    <div
      onClick={() => document.getElementById(id)?.click()}
      className={`relative border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all hover-lift ${
        file ? "border-gold/60 bg-gold/5" : "border-border hover:border-gold/40 bg-muted/30"
      }`}
    >
      {file ? (
        <div className="flex items-center justify-center gap-3">
          <div className="w-10 h-10 gradient-gold rounded-xl flex items-center justify-center shadow-gold">
            <FileCheck className="w-5 h-5 text-navy" />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">{label} uploaded</p>
            <p className="text-xs text-muted-foreground truncate max-w-[180px]">{file.name}</p>
          </div>
        </div>
      ) : (
        <>
          <div className="w-12 h-12 bg-muted rounded-xl flex items-center justify-center mx-auto mb-3">
            <Upload className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground">{label}</p>
          <p className="text-xs text-muted-foreground mt-1">JPG, PNG or PDF · Max 5MB</p>
        </>
      )}
      <input id={id} type="file" accept="image/*,.pdf" className="hidden"
        onChange={e => e.target.files?.[0] && onFile(e.target.files[0])} />
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left panel */}
      <div className="hidden lg:flex w-2/5 gradient-hero flex-col justify-between p-10 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 right-0 w-64 h-64 bg-gold/10 blur-3xl rounded-full" />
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
          <div className="w-14 h-14 gradient-gold rounded-2xl flex items-center justify-center mb-6 shadow-gold animate-float">
            <Shield className="w-7 h-7 text-navy" />
          </div>
          <h2 className="font-serif text-3xl font-bold text-primary-foreground mb-4">KYC Verification</h2>
          <p className="text-primary-foreground/60 text-sm mb-8 leading-relaxed">
            Your identity documents are reviewed by admin to ensure a safe and trusted community.
          </p>
          <div className="space-y-3">
            {[
              "PAN Card — for identity proof",
              "Aadhaar Card — for address proof",
              "Admin verifies name match",
              "Approved members get WhatsApp link",
            ].map(s => (
              <div key={s} className="flex items-center gap-3">
                <CheckCircle className="w-4 h-4 text-gold shrink-0" />
                <p className="text-primary-foreground/70 text-sm">{s}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="text-primary-foreground/30 text-xs relative z-10">Documents are stored securely and never shared</p>
      </div>

      {/* Right form */}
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

          <h1 className="font-serif text-3xl font-bold text-foreground mb-1">Upload KYC Documents</h1>
          <p className="text-muted-foreground text-sm mb-7">Admin checks name on PAN & Aadhaar before approving</p>

          <form onSubmit={handleUpload} className="space-y-5">
            <div>
              <Label className="text-sm font-medium">PAN Number *</Label>
              <input
                type="text"
                value={panNumber}
                onChange={e => setPanNumber(e.target.value.toUpperCase())}
                placeholder="ABCDE1234F"
                maxLength={10}
                required
                className="w-full mt-1.5 px-3 py-2.5 border border-input bg-background rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono tracking-widest h-10"
              />
            </div>

            <UploadBox label="Upload PAN Card" file={panFile} onFile={setPanFile} id="pan-upload" />

            <div>
              <Label className="text-sm font-medium">Aadhaar Number *</Label>
              <input
                type="text"
                value={aadhaarNumber}
                onChange={e => setAadhaarNumber(e.target.value.replace(/\D/g, "").slice(0, 12))}
                placeholder="XXXX XXXX XXXX"
                maxLength={12}
                required
                className="w-full mt-1.5 px-3 py-2.5 border border-input bg-background rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono tracking-widest h-10"
              />
            </div>

            <UploadBox label="Upload Aadhaar Card" file={aadhaarFile} onFile={setAadhaarFile} id="aadhaar-upload" />

            <div className="bg-muted/60 rounded-xl p-3.5 text-xs text-muted-foreground">
              🔒 Your documents are stored securely. Admin only sees name and document details for verification.
            </div>

            <Button type="submit" disabled={loading} className="w-full gradient-gold text-navy font-bold shadow-gold h-11">
              {loading
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Uploading...</>
                : <>Submit KYC Documents <ArrowRight className="w-4 h-4 ml-2" /></>}
            </Button>
          </form>

          <Link to="/dashboard" className="block text-center text-xs text-muted-foreground/50 hover:text-muted-foreground mt-4">
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};

export default KYCUpload;
