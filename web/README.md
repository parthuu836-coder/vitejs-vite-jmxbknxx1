# Sejal Tuition Class

A mobile-friendly tuition management web app starter using React + Vite and Supabase cloud storage. It includes student records, fee payments, exam timetable entries, attendance, CSV exports, and a server-side SMS function template.

## Important status

This is a source-code starter, not a deployed/production-ready service. You must create a Supabase project, configure credentials, deploy the app, and configure an Indian SMS provider before live use. The SMS function is deliberately a provider-neutral template; its request format must be adapted to the provider you choose. It does not send WhatsApp messages.

## 1. Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env
```

Create a Supabase project at https://supabase.com. Copy the Project URL and anon/public key into `.env`:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

In Supabase Dashboard → SQL Editor, run the complete contents of `supabase/schema.sql`.

Then run:

```bash
npm run dev
```

Open the local URL shown by Vite.

## 2. Cloud database and security

The app uses Supabase Postgres. The SQL enables Row Level Security and creates authenticated-user policies. Before production:
- Enable Supabase Auth and create the owner/admin account.
- Add a proper admin-role check to each RLS policy. The starter's authenticated-only policies are not a complete role system.
- Require login before allowing access to student/parent data. The current UI is an admin prototype and does not yet include a login screen.
- Never use the Supabase service-role key in frontend code.
- Configure backups, strong passwords, and least-privilege access.
- Collect only necessary student information and obtain appropriate parent/guardian consent.

## 3. SMS setup (SMS only)

The Edge Function template is at `supabase/functions/send-sms/index.ts`.

Deploy it with Supabase CLI after installing and logging in to the CLI:

```bash
supabase functions deploy send-sms
```

Set secrets in the Supabase project (Dashboard → Edge Functions → Secrets or CLI):

```bash
supabase secrets set SMS_API_URL="PROVIDER_API_ENDPOINT"
supabase secrets set SMS_API_KEY="PROVIDER_SECRET"
supabase secrets set SMS_SENDER_ID="YOUR_APPROVED_SENDER_ID"
```

The function also uses the Supabase project URL and service role key in its server environment. Follow Supabase's current deployment guidance.

**Provider-specific work is required:** update the `fetch()` URL, headers, request body, and response parsing to match the chosen provider's official API. Do not assume all providers use the same API format.

For India, use an authorized SMS provider and complete applicable TRAI DLT entity registration, header/sender ID and content-template approvals before sending commercial/service messages. Check current rules with your provider/telecom operator. Use approved templates and required template identifiers/parameters. Avoid sending unsolicited messages. Delivery status needs provider delivery reports/webhooks; HTTP acceptance is not proof of delivery.

## 4. Current MVP features

- Add and list students with parent contact and monthly fee.
- Record fee payments and see payment history.
- Add subject-wise examination timetable entries.
- Mark daily attendance.
- Dashboard totals and upcoming exams.
- CSV exports for students, fee payments and exams.
- Fee SMS action invokes the server-side function template.

## 5. Not yet included

- Admin login UI and role-based admin authorization.
- Edit/delete student and fee records.
- Automated recurring reminders and scheduled SMS.
- SMS delivery receipt webhook and provider-specific DLT template payload.
- Parent portal, marks/results, PDF receipts, and PDF timetable exports.
- Full monthly fee ledger/arrears calculation across all months.
- Production audit logs and automated backup configuration.

These should be completed and tested before real student data is entered.
