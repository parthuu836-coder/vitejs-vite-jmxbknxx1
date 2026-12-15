// Server-side SMS function template. Configure your SMS provider before use.
// Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SMS_API_URL, SMS_API_KEY,
// SMS_SENDER_ID and approved DLT template details as Supabase function secrets.
// Never expose provider credentials or service-role keys in the browser.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {"Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods":"POST, OPTIONS"};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", {headers:cors});
  if (req.method !== "POST") return new Response(JSON.stringify({error:"POST required"}),{status:405,headers:{...cors,"Content-Type":"application/json"}});
  const auth = req.headers.get("Authorization");
  if (!auth) return new Response(JSON.stringify({error:"Authentication required"}),{status:401,headers:{...cors,"Content-Type":"application/json"}});
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const {data:{user},error:userError} = await supabase.auth.getUser(auth.replace("Bearer ",""));
  if (userError || !user) return new Response(JSON.stringify({error:"Unauthorized"}),{status:401,headers:{...cors,"Content-Type":"application/json"}});
  const {student_id,kind} = await req.json();
  const {data:student,error} = await supabase.from("students").select("*").eq("id",student_id).single();
  if(error || !student?.parent_phone) return new Response(JSON.stringify({error:"Student or parent phone not found"}),{status:404,headers:{...cors,"Content-Type":"application/json"}});
  if(!["fee"].includes(kind)) return new Response(JSON.stringify({error:"Unsupported SMS type"}),{status:400,headers:{...cors,"Content-Type":"application/json"}});
  const month = new Date().toLocaleString("en-IN",{month:"long",year:"numeric",timeZone:"Asia/Kolkata"});
  const message = `Dear Parent, tuition fees of Rs. ${student.monthly_fee} for ${student.full_name} for ${month} are pending. Kindly contact Sejal Tuition Class.`;
  const apiUrl = Deno.env.get("SMS_API_URL");
  const apiKey = Deno.env.get("SMS_API_KEY");
  const sender = Deno.env.get("SMS_SENDER_ID");
  if(!apiUrl || !apiKey || !sender) return new Response(JSON.stringify({error:"SMS provider is not configured. Add provider secrets first."}),{status:503,headers:{...cors,"Content-Type":"application/json"}});
  // Adapt this request body and response parsing to the selected provider's official API.
  const providerRes = await fetch(apiUrl,{method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${apiKey}`},body:JSON.stringify({to:student.parent_phone,sender,message})});
  const providerBody = await providerRes.text();
  const status = providerRes.ok ? "submitted" : "failed";
  const {error:logError} = await supabase.from("sms_logs").insert({student_id,recipient_phone:student.parent_phone,message,message_type:kind,status,provider_response:{http_status:providerRes.status,body:providerBody}});
  if(logError) console.error("SMS log write failed",logError.message);
  return new Response(JSON.stringify({message:providerRes.ok?"SMS submitted to provider":"SMS provider rejected request",status}),{status:providerRes.ok?200:502,headers:{...cors,"Content-Type":"application/json"}});
});