# MediSphere — Frontend (React + Vite)

The frontend for MediSphere is built with **React 18**, **Vite**, **React Router v6**, **Axios**, and **Supabase JS Client**.

---

## Folder Structure

```
frontend/
├── public/                 # Static assets served as-is (e.g. logos, favicons)
├── src/
│   ├── assets/             # Brand logos, icons, and illustrations
│   ├── components/         # Reusable presentation and interaction components
│   │   ├── common/         # Buttons, Cards, Loaders, Navbar, Sidebar
│   │   ├── forms/          # Login, Register, Consultation forms
│   │   └── layout/         # MainLayout, DashboardLayout, AuthLayout
│   ├── config/             # Supabase client and API endpoint configuration
│   ├── context/            # AuthContext for session & role management
│   ├── hooks/              # Custom React hooks (e.g. useAuth)
│   ├── pages/              # Route views grouped by domain & role
│   │   ├── admin/          # Admin/Receptionist dashboard & management
│   │   ├── auth/           # Login, Register, Unauthorized, Callback pages
│   │   ├── doctor/         # Doctor dashboard & consultation workspace
│   │   ├── laboratory/     # Lab technician dashboard & test processing
│   │   └── patient/        # Patient portal, appointments & medical records
│   ├── routes/             # AppRoutes and ProtectedRoute role guards
│   ├── services/           # Axios HTTP client and Supabase auth service wrappers
│   ├── styles/             # Global CSS design tokens, reset, utility classes
│   ├── utils/              # Roles enum, date formatters, token helpers
│   ├── App.jsx             # Root React component
│   └── main.jsx            # React DOM mounting entry
├── .env.example            # Environment variables template
├── index.html              # HTML5 entry template
├── package.json            # NPM dependencies and build scripts
└── vite.config.js          # Vite configuration
```

---

## Installation & Setup

1. **Install Node.js dependencies**:
   ```bash
   cd frontend
   npm install
   ```

2. **Configure Environment Variables**:
   Copy the example environment file:
   ```bash
   # On Windows PowerShell:
   Copy-Item .env.example .env
   # Or using standard cmd:
   copy .env.example .env
   ```
   Open `.env` and configure:
   - `VITE_SUPABASE_URL`: Your Supabase Project URL (e.g., `https://xyzcompany.supabase.co`)
   - `VITE_SUPABASE_ANON_KEY`: Your Supabase Anon Key (safe to expose publicly in client)
   - `VITE_API_BASE_URL`: Spring Boot backend REST API base URL (`http://localhost:8080/api`)

3. **Run Development Server**:
   ```bash
   npm run dev
   ```
   Open your browser to `http://localhost:5173`.

4. **Production Build**:
   ```bash
   npm run build
   ```
