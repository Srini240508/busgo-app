# BusGo

BusGo is a full-stack, AI-powered bus tracking and crowd prediction application. It features a modern, responsive frontend and a robust Node.js/SQLite backend, providing users with real-time tracking, intelligent route searching, and predictive bus crowding insights.

## Features Currently Implemented

- **Authentication & User Profiles:** Secure registration, login (JWT), wallet balances, and user profile management.
- **Real-Time Bus Tracking:** Live bus tracking on Google Maps using WebSockets (Socket.io) with a backend simulator mimicking bus movements.
- **AI Crowd Prediction (Heuristic):** A smart algorithm that predicts bus crowding based on time of day (rush hours), major transit hubs, bus type, and active user reports.
- **Route Search & Stops:** Search for direct and connecting (transfer) buses between locations, calculating estimated travel times.
- **Saved Routes & Notifications:** Users can favorite specific routes and receive system notifications (e.g., welcome bonus).
- **Crowd Reporting System:** Community-driven system allowing users to report live crowding conditions on their current bus.

## What Needs to Be Implemented (TODOs)

1. **Real GPS/MQTT Integration (Driver Mode):** Replace the current `simulator.js` with real-world location ingestion from GPS trackers or a dedicated 'Driver Mode' mobile application broadcasting location data via MQTT.
2. **Machine Learning Model Integration:** Upgrade the `predictCrowd` heuristic algorithm in `routes/buses.js` to a true ML model trained on historical ridership data.
3. **Payment Gateway Integration:** The wallet system currently seeds users with an initial ₹100 balance. Integrate a real payment gateway (e.g., Stripe, Razorpay) to allow users to recharge wallets and book tickets digitally.
4. **Push Notifications:** Expand the current in-app notification system to support native web push notifications or PWA push events.
5. **Progressive Web App (PWA):** Add a `manifest.json` and service workers to enable offline support and allow users to install BusGo as a standalone mobile app.
6. **Profile Picture Uploads:** Implement an image upload pipeline (e.g., AWS S3 or local storage) so users can update their `avatar_url` from the profile page.

## Getting Started

### Prerequisites

- Node.js (v16+)
- A Google Maps API Key (for tracking visualization)

### Installation

1. Clone the repository and navigate into it.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up your environment variables. Create a `.env` file in the root directory:
   ```env
   PORT=3000
   JWT_SECRET=your_jwt_secret_key
   GOOGLE_MAPS_API_KEY=your_google_maps_key
   ```
4. Start the application:
   ```bash
   npm run dev
   ```
   *Note: This will automatically initialize and seed the SQLite database if it doesn't exist, and start the bus movement simulator.*

5. Open your browser and navigate to `http://localhost:3000`.
