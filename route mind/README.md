# 🧠 RouteMind AI
### Enterprise AI-Powered Smart Route Optimization & Field Workforce Management System

[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-19.0-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-10.14-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Google OR-Tools](https://img.shields.io/badge/Google_OR--Tools-TSP_/_VRP-4285F4?logo=google&logoColor=white)](https://developers.google.com/optimization)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)

**RouteMind AI** is an enterprise-grade SaaS platform built for logistics companies, delivery services, field sales organizations, healthcare field agents, maintenance fleets, courier providers, and workforce management operations. It features real-time GPS tracking, smart multi-factor driver dispatch, turn-by-turn navigation, digital proof-of-delivery (photo + touch signature), live chat, emergency SOS, and dual-layer route optimization (in-browser metaheuristics + Python Google OR-Tools).

---

## 🏛 System Architecture

```mermaid
flowchart TD
    subgraph Client Layer [Frontend Client — React 19 + Vite]
        A1[Admin Dashboard]
        A2[Driver / Field Agent Portal]
        A3[Salesman Portal]
        A4[Customer Tracking Portal]
    end

    subgraph Security & State [Security & State Management]
        B1[Role-Based Access Control]
        B2[Global Error Boundary]
        B3[React Query Cache]
        B4[Offline IndexedDB Sync]
    end

    subgraph Optimization Engines [Route Optimization Subsystem]
        C1[Client-side Metaheuristic Engine<br/>Nearest-Neighbor + 2-opt + Simulated Annealing]
        C2[Python Microservice<br/>Google OR-Tools TSP / CVRP / Guided Local Search]
    end

    subgraph Cloud Infrastructure [Firebase & Google Cloud Platform]
        D1[Firebase Authentication]
        D2[Cloud Firestore Real-time DB]
        D3[Firebase Cloud Storage<br/>Proofs, Signatures, Photos]
        D4[Google Maps Platform<br/>Directions, Places, Distance Matrix]
    end

    Client Layer --> Security & State
    Security & State --> Optimization Engines
    Security & State --> Cloud Infrastructure
```

---

## 🚀 Key Features by User Role

### 🛡️ 1. Administrator Dashboard (`/admin`)
- **Operations Center**: Live fleet status, active deliveries, on-time percentage, and dynamic KPIs.
- **AI Route Optimization Engine**: Multi-stop routing with customizable optimization modes (`balanced`, `fastest`, `shortest`, `fuel-efficient`).
- **Smart Driver Assignment**: 9-factor multi-criteria decision algorithm (GPS distance, availability, workload, capacity, vehicle class, rating, current queue).
- **Fleet & Vehicle Management**: Odometer tracking, fuel consumption, service alerts, and vehicle allocation.
- **Attendance & Shift Logs**: GPS-verified check-in/out timestamps, hours worked, and weekly timesheets.
- **Analytics & Executive Reports**: Interactive charts (Bar, Area, Pie, Heatmap), distance saved, fuel cost reductions, exportable CSV/PDF reports.
- **Live Dispatch Map**: Real-time driver markers with heading indicators, route polylines, geofences, and deviation alerts.
- **Emergency SOS Center**: Instant broadcast monitor with priority triage and dispatch override.
- **Omnichannel Chat**: In-app conversation threads with drivers and customers.

### 🚚 2. Driver / Field Agent Dashboard (`/driver`)
- **Today's Optimized Schedule**: Ordered stop sequence with live ETAs and priority badges.
- **AI Navigation Interface**: Map polyline guidance, turn-by-turn prompts, and one-tap Google Maps handoff.
- **Digital Proof of Delivery (POD)**:
  - **Live Photo Capture**: Camera/file upload with instant preview.
  - **Touch/Pen Signature Pad**: High-DPR smooth canvas with undo, clear, and PNG export.
- **Real-Time GPS Broadcasting**: Background location streaming to Firestore with geofence entry/exit detection.
- **Attendance Check-In / Out**: One-tap shift logging with daily duration tracking.
- **Delivery Status Updates**: Mark stops as *In Progress*, *Delivered*, or *Failed* with recipient notes.

### 📦 3. Customer Portal (`/customer`)
- **Live Package Tracking**: Real-time driver location on interactive map.
- **Dynamic AI ETA**: Live countdown with remaining stops and traffic adjustments.
- **Order History & Proof Viewer**: Inspect delivered packages and verified signatures.
- **Support & Live Chat**: Direct messaging with fleet support.

### 📈 4. Salesman Portal (`/salesman`)
- **Field Visit Planner**: Optimized daily client visits with location routing.
- **Customer CRM**: Client profiles, purchase histories, and notes.
- **Order Booking**: Quick order creation and dispatch request.
- **Emergency SOS**: Instant field distress alert with GPS broadcast.

---

## 🛠 Technology Stack

| Domain | Technology | Details |
|---|---|---|
| **Frontend Framework** | React 19 + Vite 5 | Fast HMR, code splitting, lazy loading |
| **Styling & Design** | Tailwind CSS 3.4 + Framer Motion | Glassmorphism, smooth animations, dark/light theme |
| **State & Data Fetching** | TanStack React Query v5 | Automatic caching, stale-while-revalidate |
| **Forms & Validation** | React Hook Form + Zod | Strict schema validation across all forms |
| **Authentication & DB** | Firebase Auth + Cloud Firestore | Real-time snapshots, offline persistence |
| **Cloud Storage** | Firebase Cloud Storage | Encrypted storage for photos and signatures |
| **Maps & Geospatial** | Google Maps JS API + Leaflet | Live polyline drawing, custom markers |
| **Optimization (Client)** | Metaheuristic Algorithm | Nearest-Neighbor, 2-Opt Local Search, Simulated Annealing |
| **Optimization (Backend)** | Python 3.11 + FastAPI + Google OR-Tools | Guided Local Search, Path Cheapest Arc, CVRP |

---

## 📂 Project Structure

```
route-mind/
├── backend/                     # Python Google OR-Tools Microservice
│   ├── app.py                   # FastAPI server with TSP and VRP endpoints
│   ├── requirements.txt         # ortools, fastapi, uvicorn
│   ├── Dockerfile               # Production container image
│   └── README.md                # Microservice deployment guide
├── public/                      # Static assets & icons
├── src/
│   ├── components/
│   │   ├── charts/              # BarChart, LineChart, PieChart, Heatmap
│   │   ├── chat/                # ChatModule, ChatThread, ConversationList
│   │   ├── common/              # SignaturePad, ThemeToggle, NotificationBell, Logo
│   │   ├── layout/              # Sidebar, Navbar, AuthLayout, SidebarLayout
│   │   ├── maps/                # LiveMap, GoogleMap, LeafletMap, DriverMarker, RoutePolyline
│   │   └── ui/                  # Button, Card, Modal, Input, Badge, StatCard, Toggle, Skeleton
│   ├── constants/               # Roles, navigation, GPS, optimization, Firebase paths
│   ├── context/                 # AuthContext, ThemeContext, ToastContext, NotificationContext
│   ├── firebase/                # Firebase initialization, Firestore service, Storage service
│   ├── hooks/                   # React Query hooks, liveQueries, useOptimization, useBroadcastLocation
│   ├── pages/
│   │   ├── admin/               # 17+ Enterprise Admin Views
│   │   ├── auth/                # Login, Register, ForgotPassword, CompleteGoogleProfile
│   │   ├── customer/            # Dashboard, ETA, Orders, Messages, Support, Profile
│   │   ├── driver/              # Dashboard, Navigation, LiveGPS, UploadProof, Attendance, History
│   │   ├── salesman/            # Dashboard, Customers, Routes, Orders, SOS, LiveGPS
│   │   ├── Landing.jsx          # SaaS Landing Page
│   │   ├── NotFound.jsx         # 404 Error Page
│   │   └── Unauthorized.jsx     # 403 Forbidden Page
│   ├── routes/                  # ErrorBoundary, RoleProtectedRoute
│   ├── services/
│   │   ├── ai/                  # AI Insights, Predictive Alerts, Report Generator
│   │   ├── optimization/        # TSP Solver, Distance Matrix, ETA Engine, Driver Assignment
│   │   └── tracking/            # Deviation Monitor, Geofencing, Traffic Monitor
│   ├── styles/                  # Tailwind index.css with custom design tokens
│   ├── utils/                   # ErrorHandler, Formatters, Helpers, Zod Validators
│   ├── App.jsx                  # Main router configuration & role routing
│   └── main.jsx                 # Application entry point
├── .env.example                 # Environment variable templates
├── firestore.rules              # Enterprise Firestore Security Rules
├── storage.rules                # Enterprise Storage Security Rules
├── package.json
└── vite.config.js
```

---

## ⚡ Installation & Setup

### 1. Prerequisites
- **Node.js**: `v18.0.0` or higher
- **npm**: `v9.0.0` or higher
- *(Optional for Python solver)*: **Python 3.10+**

### 2. Frontend Installation
```bash
# Clone the repository
git clone https://github.com/your-org/routemind-ai.git
cd "route-mind"

# Install dependencies
npm install

# Start development server
npm run dev
```

### 3. Environment Configuration
Create a `.env` file in the root directory:
```env
# Mode: 'live' uses real Firebase/Google Maps; 'mock' runs offline sandbox
VITE_APP_MODE=live
VITE_APP_ENV=development

# Firebase Credentials
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-app.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-app.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id

# Google Maps API (Optional, fallback to OpenStreetMap/Haversine)
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key

# Gemini AI Key (Optional, for predictive fleet insights)
VITE_GEMINI_API_KEY=your_gemini_api_key

# Python Optimization Microservice URL (Optional)
VITE_API_BASE_URL=http://localhost:5000/api
```

### 4. Python OR-Tools Microservice (Optional)
```bash
cd backend
python -m venv venv
# Activate virtualenv (Windows: venv\Scripts\activate, Linux/macOS: source venv/bin/activate)
pip install -r requirements.txt
uvicorn app:app --reload --port 5000
```

---

## 🛡️ Creating the First Admin (Production Live Mode)

In live mode (`VITE_APP_MODE=live`), client-side role escalation is forbidden. Self-signup always assigns the `customer` role to prevent unauthorized privilege escalation. To configure the initial Administrator account:

1. **Create the user in Firebase Authentication**:
   - Go to [Firebase Console](https://console.firebase.google.com/) > **Authentication** > **Users**.
   - Click **Add User** and enter your desired administrator email and password (or register normally on the site).
   - Copy the generated `User UID`.

2. **Create the audited user document in Cloud Firestore**:
   - Navigate to **Firestore Database** > `users` collection.
   - Click **Add document** and set Document ID to the user's `User UID`.
   - Add the required audit and role fields:
     - `role`: string `"admin"`
     - `name`: string (e.g. `"System Administrator"`)
     - `email`: string (e.g. `"admin@yourdomain.com"`)
     - `status`: string `"active"`
     - `isDeleted`: boolean `false`
     - `version`: number `1`
     - `createdBy`: string (set to the user's `User UID`)
     - `createdAt`: timestamp (current server timestamp)
     - `updatedAt`: timestamp (current server timestamp)
3. Once created, log in through the application; the admin role will be verified directly from Firestore and full admin permissions will be granted.

---

## 🔒 Security Architecture

1. **Role-Based Access Control (RBAC)**:
   - Protected client-side routing via `RoleProtectedRoute`.
   - Firestore security rules strictly validating `request.auth.uid` and user role documents.
2. **Storage Security**:
   - Proof-of-delivery photos and digital signatures restricted to authenticated drivers and admins.
   - Strict content-type (`image/*`) and file size limits (<10MB).
3. **Soft Deletes**: Destructive deletion is blocked across all primary collections (`allow delete: if false`).
4. **Input Sanitization**: All form inputs validated client-side with Zod and sanitised server-side.

---

## 🚢 Deployment Guide

### A. Frontend on Vercel
1. Push code to your GitHub/GitLab repository.
2. Import repository in **Vercel**.
3. Set Framework Preset to **Vite**.
4. Add all environment variables from `.env.example`.
5. Deploy!

### B. Frontend on Firebase Hosting
```bash
npm run build
firebase login
firebase init hosting
firebase deploy --only hosting
```

### C. Python Backend on Render / Google Cloud Run
1. Create a new **Web Service** on Render or Cloud Run.
2. Link the repository with root directory set to `backend`.
3. Use Docker build or Python Runtime with command:
   ```bash
   uvicorn app:app --host 0.0.0.0 --port $PORT
   ```

---

## 👥 Demo Accounts

| Role | Email | Password |
|---|---|---|
| 🛡️ **Administrator** | `admin@routemind.ai` | `Admin@123` |
| 🚚 **Driver** | `driver@routemind.ai` | `Driver@123` |
| 📈 **Salesman** | `salesman@routemind.ai` | `Salesman@123` |
| 📦 **Customer** | `customer@routemind.ai` | `Customer@123` |

---

## 📄 License
This software is licensed under the **MIT License**.
