# Supabase & Google OAuth Configuration Guide

This guide walks you through configuring **Supabase Authentication**, **Google OAuth 2.0**, and the **Supabase PostgreSQL Database** connection for **MediSphere**.

---

## 1. Supabase Project Setup

1. Sign in to your [Supabase Dashboard](https://supabase.com/dashboard).
2. Click **New Project**.
3. Choose your organization, assign a project name (`medisphere-prod` or `medisphere-dev`), and set a **strong database password** (save this password securely; it is required for your Spring Boot `application.properties`).
4. Select the geographic region closest to your users.
5. Wait for the project initialization to complete.

---

## 2. Supabase API Credentials

Once initialized, navigate to **Project Settings > API**:
- **Project URL:** `https://<your-project-ref>.supabase.co`
- **Anon Public Key:** `eyJhbGciOi...` (safe to expose in frontend `.env`)
- **JWT Secret:** Located under **Project Settings > API > JWT Settings**. Keep this secret safe; it is used by Spring Boot to verify token signatures.

---

## 3. Configuring Google OAuth 2.0

> [!IMPORTANT]
> **Google OAuth is NOT enabled automatically.** You must manually create OAuth 2.0 credentials in the Google Cloud Console and register them within the Supabase Dashboard.

### Step 3.1: Google Cloud Console Setup
1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project or select an existing one (e.g., `medisphere-auth`).
3. Navigate to **APIs & Services > OAuth consent screen**:
   - Choose User Type: **External** (for any Gmail user) or **Internal** (if restricted to a Google Workspace domain).
   - Enter your App name: `MediSphere`.
   - Provide user support email and developer contact information.
   - Save and proceed through the scopes step (default `email`, `profile`, `openid` scopes).
4. Navigate to **APIs & Services > Credentials**:
   - Click **+ Create Credentials > OAuth client ID**.
   - Application type: **Web application**.
   - Name: `MediSphere Web Client`.
   - **Authorized JavaScript origins:**
     - `http://localhost:5173` (for local frontend development)
     - `https://<your-project-ref>.supabase.co`
   - **Authorized redirect URIs:**
     - Add the exact Supabase callback URL:
       ```
       https://<your-project-ref>.supabase.co/auth/v1/callback
       ```
     *(Replace `<your-project-ref>` with your actual Supabase project ID).*
   - Click **Create**.
5. Copy your **Client ID** and **Client Secret**.

### Step 3.2: Enable Google Provider in Supabase
1. Return to the [Supabase Dashboard](https://supabase.com/dashboard).
2. Go to **Authentication > Providers**.
3. Click on **Google** to expand its settings.
4. Toggle **Enable Google provider** to ON.
5. Paste the **Client ID** and **Client Secret** copied from Google Cloud Console.
6. Click **Save**.

### Step 3.3: Configure Redirect URLs in Supabase
1. In the Supabase Dashboard, go to **Authentication > URL Configuration**.
2. **Site URL:** Set to `http://localhost:5173` during local development.
3. **Redirect URLs:** Add:
   - `http://localhost:5173/**`
   - `http://localhost:5173/auth/callback`

---

## 4. Supabase PostgreSQL Connection for Spring Boot

Spring Boot connects directly to Supabase PostgreSQL using standard JDBC.

1. In the Supabase Dashboard, navigate to **Project Settings > Database**.
2. Locate the **Connection string** section and select the **URI** or **JDBC** format.
3. Recommended settings:
   - **Host:** `db.<your-project-ref>.supabase.co`
   - **Port:** `5432` (Direct connection) or `6543` (Connection Pooler / PgBouncer)
   - **Database Name:** `postgres`
   - **User:** `postgres`
   - **Password:** `<the-db-password-you-set-at-project-creation>`
   - **SSL Mode:** Must be set to `require` (`sslmode=require`).

Example Spring Boot JDBC URL:
```
jdbc:postgresql://db.<your-project-ref>.supabase.co:5432/postgres?sslmode=require
```

---

## 5. Security & Secret Hygiene

- **NEVER** commit real `.env` files, Supabase `service_role` secret keys, or database passwords to Git.
- Always use `.env.example` as a template.
- Frontend only requires `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Backend requires database credentials and JWT verification settings.
