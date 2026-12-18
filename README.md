# Wayfarer — Group Travel Coordination Hub

A full-stack motorcycle convoy expedition coordination platform built with **React**, **Node.js (Express)**, **MongoDB**, and **Cloudinary**, featuring **Razorpay / Stripe** payments and a **3-Day Free Trial**.

---

## 🚀 Key Features Implemented

### 1. Connected UI Pages & Unified Navigation
- **Master Dashboard**: Complete Command Center uniting Convoy Telemetry, Elevation sparkline, Expedition Ledger, and Shared Gallery.
- **Live Map & Convoy**: Real-time corridor telemetry (SR-120 West Corridor), rider formation tracking, compass bearing, speed, and emergency SOS beacon.
- **Split Ledger**: Automatic expense splitting, net balances (+$85.50 to receive), Add New Bill modal, quick split, instant reimbursement settle-up, and CSV export.
- **Shared Photo Vault**: Roadside media drop with instant altitude/telemetry stamping, Cloudinary CDN sync, category filter chips, likes, and full-resolution lightbox viewer.
- **Convoy Roster & Access**: QR muster access code, encrypted invite dispatch with copy button, gate approval toggle, and active rider roster.

### 2. Group Creator Rider Management ("Kick Out" Feature)
- **Special Creator Privilege**: The person who creates the group (**Captain Marcus Vance** or any creator) gets an extra **"Kick Out"** option on non-lead riders.
- Includes a dedicated confirmation modal with telemetry details and impact warning.
- Non-creators cannot see or invoke kick actions (enforced on both React UI and Express backend).

### 3. Authentication with Mandatory Phone Number
- **Login Page**: Email & password authentication with 1-click demo switcher accounts (Captain Marcus, Elena Rostova, Dave Miller).
- **Register Page**: Email, password, full name, vehicle model, and **explicitly requires a phone number for every registrant** for SAR and VHF mesh comms.

### 4. 3-Day Free Trial & Subscription System (₹49 / ₹69 INR)
- **Automatic 3-Day Free Trial**: Every newly registered user immediately receives a 3-day trial period with live days-left countdown ribbon in the navbar.
- **Post-Trial / Upgrade Paywall**:
  - **₹49 INR** — *Single Expedition Pass* (5 days full telemetry & ledger).
  - **₹69 INR** — *Convoy Pro Unlimited Pass* (1 Year unlimited trips, Captain kick tools, Starlink sync, unlimited Cloudinary photos, SAR dispatch).
- **Payment Gateway Integration**:
  - **Razorpay**: Full support for UPI, GPay, PhonePe, Cards, and NetBanking.
  - **Stripe**: Support for International & Domestic Credit/Debit Cards.
  - Interactive simulation toggle in the navbar to test trial expiry and reset anytime!

### 5. Media & Database
- **Cloudinary**: Roadside photo uploads stored and served via Cloudinary with responsive fallbacks.
- **MongoDB**: User profiles, convoy telemetry, ledger expenses, and media metadata persistence (with resilient dual-store fallback if local mongod is offline).

---

## 🛠️ Tech Stack
- **Frontend**: React 18, Vite, Tailwind CSS, Google Material Symbols, Plus Jakarta Sans, Inter, JetBrains Mono, Canvas Confetti.
- **Backend**: Node.js, Express, Mongoose (MongoDB), Cloudinary SDK, Razorpay SDK, Multer, JWT, BcryptJS.

---

## 💻 How to Run Locally

### 1. Start Backend API Server
```bash
cd backend
npm install
node server.js
```
*Backend runs on `http://localhost:5000`*

### 2. Start Frontend React App
```bash
cd frontend
npm install
npm run dev
```
*Frontend runs on `http://localhost:5173`*

---

## ⚙️ Environment Configuration (`backend/.env`)

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/wayfarer
JWT_SECRET=wayfarer_super_secret_jwt_key_2026

# Cloudinary CDN (Optional - runs in resilient fallback if keys omitted)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Razorpay / Stripe
RAZORPAY_KEY_ID=rzp_test_wayfarer_demo
RAZORPAY_KEY_SECRET=rzp_test_secret_demo
STRIPE_SECRET_KEY=sk_test_wayfarer_demo
```
