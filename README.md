# LINGKODBAYAN

A community volunteer and donation coordination platform built with React, TypeScript, Vite, Tailwind CSS, and Supabase (PostgreSQL + REST API).

## Start locally

1. Install dependencies: `npm.cmd install`
2. Copy `.env.example` to `.env` and provide your Supabase project URL and anon key.
3. Run every SQL migration in `supabase/migrations` in date order. These migrations enable the coordination features, admin dashboard, administrator-controlled activity review and pledge status updates, donation delivery choices, public aggregate pledge counts, and live pledge refresh. `supabase/schema.sql` is retained as a pointer; the ordered migrations are the complete schema setup.
4. Run: `npm.cmd run dev`

The public impact summary exposes aggregate pledge counts only; individual pledge details remain protected by row-level security.

The portal runs in demo mode without Supabase credentials. Once configured, residents can browse and use the coordination features without creating an account: submit activities for administrator review, register for volunteer roles, add supply points, post transport or evacuation requests, and offer vehicles or response teams. Approved activities show organization contact details, and pledges can request pickup or choose self delivery. Anonymous registrations are not associated with a personal account. The coordination feed refreshes as records change when Supabase Realtime is enabled for the project.

Guests can submit pledges and volunteer registrations with a name or contact method. Volunteer registrations are accepted automatically and do not show a tracking code. Pledge tracking codes are saved in the browser and can be entered on the community page. Users should copy or save the code shown after submitting a pledge if they need it on another device.

If Supabase reports that `public.contributions` is missing, the migration has not yet been run in that specific Supabase project. Open Supabase Dashboard → SQL Editor, paste the migration file contents, select **Run**, then refresh the app.

## Authentication

Community members can submit activities, pledges, volunteer registrations, and coordination updates without an account. Only administrators sign in through the app. Admin accounts use Supabase Auth and must have the trusted `app_metadata.role = admin` claim; create and manage those accounts through the Supabase Auth Admin API.

## Admin dashboard

Administrator sign-in is the only sign-in flow shown in the app. Admin permissions are enforced by Supabase row-level security and require a trusted Supabase Auth `app_metadata.role` claim set through the Auth Admin API. Run all migrations in filename order to enable anonymous submissions while preserving admin-only database management and activity review.

To grant administrator access to an existing user, copy that user's UUID from **Authentication → Users**, then run `grant-admin.mjs` from PowerShell with the project URL and a Supabase secret or service-role key set in the current session:

```powershell
$env:SUPABASE_URL = 'https://YOUR_PROJECT_REF.supabase.co'
$env:SUPABASE_SECRET_KEY = 'YOUR_SERVER_SECRET_KEY'
node .\grant-admin.mjs USER_UUID
```

Keep the secret key private and do not use the browser publishable/anon key. The script updates `app_metadata.role` for the specified user; it does not create an account.

## Development tooling

- VS Code recommendations: ESLint, Tailwind CSS IntelliSense, and Prettier are defined in `.vscode/extensions.json`.
- Format source: `npm.cmd run format`
- Check formatting: `npm.cmd run format:check`
- Lint source: `npm.cmd run lint`
