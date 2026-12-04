# FindBack — Lost & Found, Reconnected

FindBack is a community-powered lost-and-found web application that helps people report missing or found belongings, discover potentially related reports, verify ownership, and coordinate a safe handover.

The project focuses on making the recovery process easier while keeping ownership details and participant conversations private.

## Features

### User features
- **Authentication:** Sign up and sign in with Supabase Auth, including Google OAuth and password recovery.
- **Lost and found reports:** Create, browse, and manage reports with item details, categories, dates, approximate locations, and optional images.
- **Potential matches:** Discover reports that may be related using rule-based comparisons such as category, description, date, and nearby location.
- **Ownership claims:** Submit ownership claims with private verification details.
- **Private messaging:** Communicate within conversations available to authorized participants.
- **Notifications:** Receive updates about relevant activity.
- **Safe handover:** Record confirmation from both participants before a handover is marked complete.

### Administration
- Review ownership claims.
- Review moderation reports.
- Manage user roles.
- View administrative analytics.

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS 4 |
| Backend and database | Supabase, PostgreSQL |
| Authentication | Supabase Auth |
| File storage | Supabase Storage |
| Maps | Leaflet, React Leaflet, OpenStreetMap |
| Icons | Lucide React |
| Hosting | Vercel |

## Project structure

```text
FindBack/
└── frontend/
    ├── src/
    │   ├── components/   # Reports, claims, messaging, admin and other UI
    │   ├── lib/          # Supabase client
    │   ├── App.tsx
    │   └── main.tsx
    ├── .env.example
    ├── package.json
    └── vite.config.ts
```

## Run locally

### Prerequisites
- Node.js and npm
- A Supabase project

### 1. Clone the repository

```bash
git clone https://github.com/MAHAKnigam/FindBack.git
cd FindBack/frontend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env.local` in the `frontend` directory and set the values for your Supabase project:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
```

Use your Supabase project URL and its anon/publishable key. **Never put a Supabase service-role key or other server secret in a frontend environment variable.**

### 4. Start the development server

```bash
npm run dev
```

Vite prints the local development URL in the terminal.

### 5. Create a production build

```bash
npm run build
```

## Security

Security controls implemented in the project include:
- PostgreSQL Row-Level Security (RLS) policies for application data.
- Role-based checks for administrative operations.
- Restricted profile updates so users cannot change their own role through ordinary profile permissions.
- Private item-image storage with user-folder ownership checks and file type/size restrictions.
- Controlled execution permissions for database functions.
- Audit logging for selected report, claim, moderation, handover, and role-change events.
- Participant-based access rules for private claims, conversations, messages, and handovers.

The application has been manually exercised with separate test accounts for core workflows and cross-user access restrictions. This is functional testing, not a formal penetration test or security certification.

## Testing performed

Manual checks have covered:
- Creating and browsing lost/found reports.
- Report ownership and edit restrictions.
- Ownership claim submission and review.
- Private messaging between claim participants.
- Two-party handover confirmation.
- Image visibility and ownership restrictions.
- Cross-account privacy checks.

## Live website

[Open the FindBack live website](https://findback-app-sigma.vercel.app/)

## Preview deployment

[Open the FindBack preview](https://findback-8h03ka876-mahaknigams-projects.vercel.app/)

## Future improvements

- AI-assisted image similarity matching.
- More advanced matching recommendations.
- Automated end-to-end and security testing.
