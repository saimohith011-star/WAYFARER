# Wayfarer — Group Travel Coordination Hub

A full-stack group travel and convoy coordination platform built with **React 18**, **Vite**, **Tailwind CSS**, **Mapbox GL JS**, **Google Places API (New)**, **Node.js (Express)**, **MongoDB (Mongoose)**, **Cloudinary**, and **Razorpay / Stripe**.

---

## Core Features

- **Authentication & Trial / Pro Subscriptions**:
  - Email + password + phone number registration and JWT-protected sessions.
  - 3-day free trial tracking and Razorpay / Stripe checkout (`₹49` Single Expedition Pass, `₹69` Convoy Pro Unlimited Pass).
- **Dynamic India Location Search & PIN-Code Lookup**:
  - Backend-proxied **Google Places API (New)** autocomplete and Place Details restricted to India (`IN`).
  - Dedicated 6-digit Indian PIN-code resolution endpoint and reverse geocoding support.
- **Independent Per-Rider Journeys & Mapbox Routing**:
  - Group creators configure the shared group destination; each rider independently sets and edits their own starting location and destination.
  - **Mapbox Directions API** route calculation with distance, ETA, alternative route selection, and GeoJSON geometry rendered via **Mapbox GL JS** with per-rider colors, visibility toggles, and rider focus controls.
- **Live GPS Tracking (Separate from Planned Journeys)**:
  - Opt-in **Share My Live Location** (`watchPosition` / `clearWatch`) displaying real-time GPS pins strictly separate from planned origin markers.
- **Convoy Collaboration Tools**:
  - Group creation, invite codes/links, creator rider-management controls, emergency SOS alert modal, split-expense ledger in INR (`₹`) with CSV export, and Cloudinary-backed group photo vault.
- **Centralized Toast Notifications**:
  - Viewport-centered, non-blocking toast system (`success`, `error`, `warning`, `info`) with 2.5s auto-dismissal, outside-click/tap dismissal, deduplication, and error prioritization.

---

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Mapbox GL JS, Canvas Confetti, Material Symbols Outlined
- **Backend**: Node.js, Express, Mongoose (with in-memory resilient fallback when MongoDB is unreachable), JSON Web Tokens (`jsonwebtoken`), BcryptJS, Multer, Cloudinary SDK, Razorpay SDK
- **External Services**: Google Places API (New), Google Geocoding API (optional fallback), Mapbox GL JS & Mapbox Directions API, MongoDB Atlas, Cloudinary, Razorpay / Stripe

---

## Project Structure

```text
.
├── backend/
│   ├── config/          # MongoDB, Cloudinary, Google Places, and Mapbox clients
│   ├── middleware/      # JWT authentication middleware
│   ├── models/          # Mongoose schemas & resilient store
│   ├── routes/          # Auth, convoy, journey, location, mapbox, ledger, photo, payment APIs
│   ├── .env.example     # Backend environment variable template
│   ├── package.json
│   ├── server.js
│   ├── test_google_places_live.js
│   └── test_mapbox_journeys.js
├── frontend/
│   ├── src/
│   │   ├── components/  # Map, location search, modals, navbar, footer, toast provider
│   │   ├── context/     # AuthContext & ConvoyContext
│   │   ├── pages/       # Login, Register, GroupSelect, GroupDashboard
│   │   ├── services/    # API client & location/mapbox helpers
│   │   ├── utils/       # Centralized toast store
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example     # Frontend environment variable template
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .gitignore
├── DESIGN.md
├── package.json
└── README.md
```

---

## Environment Setup

Copy the example environment files and populate your own credentials (never commit `.env` files):

### 1. Backend (`backend/.env`)
Copy [backend/.env.example](backend/.env.example) to `backend/.env` and configure:
- `PORT=5000`
- `MONGODB_URI` — MongoDB connection string
- `JWT_SECRET` — Strong secret string for signing JWTs
- `GOOGLE_MAPS_API_KEY` — Google Maps Platform key with Places API (New) enabled
- `MAPBOX_ACCESS_TOKEN` — Server Mapbox token for Directions requests
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Optional Cloudinary credentials
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `STRIPE_SECRET_KEY` — Optional payment gateway credentials (runs in sandbox mode if omitted)

### 2. Frontend (`frontend/.env`)
Copy [frontend/.env.example](frontend/.env.example) to `frontend/.env` and configure:
- `VITE_MAPBOX_ACCESS_TOKEN` — URL-restricted Mapbox public (`pk.*`) token for Mapbox GL JS map rendering

---

## Running Locally

### Start Backend
```bash
cd backend
npm install
npm start
```
Backend listens on `http://localhost:5000` (`GET /api/health`).

### Start Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

### Build Frontend for Production
```bash
cd frontend
npm run build
```

### Run Backend Integration Tests
With the backend server running:
```bash
cd backend
npm test
```
