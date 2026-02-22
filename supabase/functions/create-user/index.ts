// Supabase Edge Function: User Creation with Validation
// Purpose: Create new users in Supabase Auth with RH integration
// Triggered by: POST /functions/v1/create-user

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

// CORS headers for cross-origin requests
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

// Email validation regex (RFC 5322 simplified)
const emailRegex =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Type definitions
interface CreateUserRequest {
  email?: string;
  password?: string;
  first_name?: string;
  last_name?: string;
}

interface CreateUserResponse {
  status: "success" | "error";
  user_id?: string;
  email?: string;
  error?: string;
}

// Helper: Validate email format
function validateEmail(email: string): boolean {
  return emailRegex.test(email);
}

// Helper: Validate password strength
function validatePassword(password: string): {
  valid: boolean;
  error?: string;
} {
  if (!password || password.length < 6) {
    return {
      valid: false,
      error: "Password must be at least 6 characters long",
    };
  }

  // Optional: Add more strict password requirements
  // const hasUpperCase = /[A-Z]/.test(password);
  // const hasLowerCase = /[a-z]/.test(password);
  // const hasNumbers = /\d/.test(password);
  // const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

  return { valid: true };
}

// Main handler
serve(async (req) => {
  console.log("📨 create-user function invoked:", {
    method: req.method,
    path: req.url,
    timestamp: new Date().toISOString(),
  });

  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
      status: 200
    });
  }

  // Only accept POST requests
  if (req.method !== "POST") {
    console.warn("❌ Invalid method:", req.method);
    return new Response(
      JSON.stringify({
        status: "error",
        error: "Method not allowed. Use POST instead.",
      } as CreateUserResponse),
      {
        status: 405,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }

  try {
    // Parse request body
    let body: CreateUserRequest;
    try {
      body = await req.json();
    } catch (parseError) {
      console.error("❌ JSON parse error:", parseError);
      return new Response(
        JSON.stringify({
          status: "error",
          error: "Invalid JSON in request body",
        } as CreateUserResponse),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    const { email, password, first_name, last_name } = body;

    // Validate required fields
    if (!email || !password) {
      console.warn("❌ Missing required fields:", { email: !!email, password: !!password });
      return new Response(
        JSON.stringify({
          status: "error",
          error: "Email and password are required fields",
        } as CreateUserResponse),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Validate email format
    if (!validateEmail(email)) {
      console.warn("❌ Invalid email format:", email);
      return new Response(
        JSON.stringify({
          status: "error",
          error: "Invalid email format",
        } as CreateUserResponse),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Validate password strength
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      console.warn("❌ Invalid password:", passwordValidation.error);
      return new Response(
        JSON.stringify({
          status: "error",
          error: passwordValidation.error,
        } as CreateUserResponse),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Get environment variables
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      console.error("❌ Missing environment variables");
      return new Response(
        JSON.stringify({
          status: "error",
          error: "Server configuration error: missing environment variables",
        } as CreateUserResponse),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Create Supabase admin client
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    console.log("🔐 Creating user in Supabase Auth:", { email });

    // Create user via Supabase Auth Admin API
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email (assumes verified)
      user_metadata: {
        first_name: first_name || "",
        last_name: last_name || "",
      },
    });

    if (authError) {
      console.error("❌ Auth error:", {
        message: authError.message,
        status: authError.status,
      });

      // Provide more specific error messages
      let statusCode = 500;
      let errorMessage = authError.message;

      if (authError.message?.includes("already registered")) {
        statusCode = 400;
        errorMessage = "Email already registered";
      } else if (authError.message?.includes("Invalid")) {
        statusCode = 400;
      }

      return new Response(
        JSON.stringify({
          status: "error",
          error: errorMessage,
        } as CreateUserResponse),
        {
          status: statusCode,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    if (!authData?.user?.id) {
      console.error("❌ No user ID returned from Supabase");
      return new Response(
        JSON.stringify({
          status: "error",
          error: "Failed to create user: no user ID returned",
        } as CreateUserResponse),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    console.log("✅ User created successfully:", {
      user_id: authData.user.id,
      email: authData.user.email,
    });

    // Return success response
    return new Response(
      JSON.stringify({
        status: "success",
        user_id: authData.user.id,
        email: authData.user.email,
      } as CreateUserResponse),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error) {
    console.error("❌ Unexpected error:", {
      message: error.message,
      stack: error.stack,
    });

    return new Response(
      JSON.stringify({
        status: "error",
        error: "Internal server error",
      } as CreateUserResponse),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});
