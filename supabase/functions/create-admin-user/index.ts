import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const email = "gandhirakshil190@gmail.com";
    const password = "Rakshil@123";

    // Check if user already exists
    const { data: existing } = await supabaseAdmin.auth.admin.listUsers();
    const alreadyExists = existing?.users?.find(u => u.email === email);

    if (alreadyExists) {
      // Update password just in case
      await supabaseAdmin.auth.admin.updateUserById(alreadyExists.id, { password });

      // Ensure profile exists
      const { data: profile } = await supabaseAdmin.from("profiles").select("id").eq("auth_id", alreadyExists.id).single();
      if (!profile) {
        const { data: newProfile } = await supabaseAdmin.from("profiles").insert({
          auth_id: alreadyExists.id,
          email,
          name: "Rakshil Gandhi",
          kyc_status: "approved",
        }).select("id").single();
        if (newProfile) {
          await supabaseAdmin.from("user_roles").upsert({ user_id: newProfile.id, role: "admin" }, { onConflict: "user_id,role" });
        }
      } else {
        await supabaseAdmin.from("user_roles").upsert({ user_id: profile.id, role: "admin" }, { onConflict: "user_id,role" });
      }

      return new Response(JSON.stringify({ success: true, message: "Admin user already exists, password updated." }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create new auth user
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (authError) throw authError;

    const userId = authData.user.id;

    // Create profile
    const { data: profile, error: profileError } = await supabaseAdmin.from("profiles").insert({
      auth_id: userId,
      email,
      name: "Rakshil Gandhi",
      kyc_status: "approved",
    }).select("id").single();

    if (profileError) throw profileError;

    // Assign admin role
    const { error: roleError } = await supabaseAdmin.from("user_roles").insert({
      user_id: profile.id,
      role: "admin",
    });

    if (roleError) throw roleError;

    return new Response(JSON.stringify({ success: true, message: "Admin user created successfully!" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
