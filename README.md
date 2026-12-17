# SmartAmbulance.AI — Redesigned Predictive Resource Routing System

SmartAmbulance.AI is a premium emergency healthcare command & control platform. The application is structured around a centralized state engine that synchronizes hospital equipment, doctor rosters, dispatches, and alarms in real time.

This version has been redesigned to separate workflows into two highly distinct user roles, removing the ECC Coordinator dispatcher.

---

## 🛠️ Technology Stack
- **Framework**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4 (built-in configuration-free compiler via `@tailwindcss/vite`)
- **Icons**: Lucide React
- **Charts**: Custom responsive SVG dashboards (guarantees 100% compatibility with React 19, zero library bundle bloat, and pixel-perfect healthcare styling)
- **State Engine**: Centralized context dispatch (`AppContext.tsx`) managing real-time inter-dashboard synchronization

---

## 🚀 Installation & Running

### Prerequisites
Make sure you have Node.js (v18+) and npm installed.

### 1. Install Dependencies
In the root directory, run:
```bash
npm install
```

### 2. Start the Development Server
Launch the local server:
```bash
npm run dev
```
Open your browser and navigate to the address shown (usually `http://localhost:5173`).

### 3. Build for Production
Verify that compilation compiles cleanly:
```bash
npm run build
```

---

## 👥 Demo Login Credentials & Roles

For demonstration ease, we provide pre-configured roles. You can click any role link on the Landing Page to automatically fill the credentials below:

| Role Name | Demo Email | Password | Assigned Hospital / Context |
| :--- | :--- | :--- | :--- |
| 🚑 **Ambulance Operator** | `ambulance@demo.com` | `demo123` | Active Ambulance `TN-38-AB-1234` |
| 🏥 **CityCare Admin** | `citycare@demo.com` | `demo123` | CityCare Medical Center Dashboard |
| 🏥 **Metro General Admin** | `metro@demo.com` | `demo123` | Metro General Hospital Dashboard |
| 🏥 **Sunrise Specialist Admin** | `sunrise@demo.com` | `demo123` | Sunrise Multispeciality Hospital Dashboard |
| 🏥 **LifeLine Admin** | `lifeline@demo.com` | `demo123` | LifeLine Emergency Hospital Dashboard |
| 🏥 **Green Valley Admin** | `greenvalley@demo.com` | `demo123` | Green Valley Medical Center Dashboard |

---

## 💡 Transparent AI Scoring Weights

The matching engine ranks hospitals using the following formula:

$$\text{Match Score} = (\text{Compat} \times 0.35) + (\text{Avail} \times 0.25) + (\text{Forecast} \times 0.15) + (\text{ETA} \times 0.10) + (\text{Dist} \times 0.05) + (\text{Traffic} \times 0.05) + (\text{Readiness} \times 0.05)$$

### 1. Patient-Resource Compatibility (Weight: 35%)
- Checks mandatory checklist items (ICU beds, ventilators, blood groups, surgeons).
- Deducts severe penalties (15-35 points) if a mandatory required resource is missing.

### 2. Live Resource Availability (Weight: 25%)
- Scored on the absolute availability count of ICU beds and Ventilator units *currently* free.

### 3. AI Predictive Capacity Outlook (Weight: 15%)
- Forecasts bed occupancy 30-60 minutes in advance. If a facility has available beds *now* but is predicted to fill up by the time the ambulance arrives, the score decays.

### 4. Transit Distance & Traffic ETA (Weights: 10% ETA, 5% Distance, 5% Traffic, 5% Status)
- Live ETA is calculated based on street coordinates and traffic congestion multipliers:
  - 🟢 **Light Traffic**: 1.0x ETA multiplier
  - 🟡 **Moderate Traffic**: 1.25x ETA multiplier
  - 🔴 **Heavy Traffic**: 1.6x ETA multiplier

---

## 🎬 Suggested Presentation Flow (Demo Scenario)

1. On the Landing Page, click the floating **DEMO MODE** button in the bottom right.
2. Click **RUN EMERGENCY SIMULATION**.
3. Watch the automated presenter run the entire narrative:
   - Registers a patient trauma case under the **Ambulance Operator** role.
   - Runs the AI match, explaining why nearest Metro General (61%) is sub-optimal compared to CityCare (94%).
   - Dispatches the ambulance, changing status to `EN ROUTE`.
   - Switches views to **CityCare Hospital Admin**, showing the blinking alert. Clicking **ACCEPT & PREPARE** moves available resources to reserved.
   - Switches back to the **Operator**, showing the progress bar climbing to 100% and updating status to `Patient Arrived` and `Emergency Resources Ready`.
