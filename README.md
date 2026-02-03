# AMOS – Aircraft Maintenance Management System

Cloud-based application for aircraft data administration, maintenance task monitoring (by days, flight hours, flight cycles), and planning when tasks are close to due limits.

## Stack

- **Frontend**: React (Vite) + TypeScript
- **Auth**: Firebase Authentication
- **Database**: Firebase Firestore
- **Scheduled job**: Firebase Cloud Functions (daily refresh of due status)

## Setup

1. **Firebase project**
   - Create a project in [Firebase Console](https://console.firebase.google.com/)
   - Enable **Authentication** (Email/Password sign-in)
   - Create a **Firestore** database
   - Copy your Firebase config from Project settings

2. **Environment**
   - Copy `.env.example` to `.env`
   - Fill in the Firebase config values:
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_STORAGE_BUCKET`
     - `VITE_FIREBASE_MESSAGING_SENDER_ID`
     - `VITE_FIREBASE_APP_ID`

3. **Firestore indexes**
   - Deploy Firestore rules and indexes (requires Firebase CLI):
     - `firebase init` (select Firestore and Functions if not already)
     - `firebase deploy --only firestore`

4. **Install and run**
   - `npm install`
   - `npm run dev` – open the URL shown (e.g. http://localhost:5173)
   - Sign up with an email/password, then use Aircraft, Tasks, Compliance, and Dashboard.

## Deploy Cloud Functions (scheduled job)

The scheduled function `refreshDueStatus` runs daily at 06:00 UTC and recomputes all aircraft × task due status (next due date/hours/cycles, remaining, status: ok / due_soon / overdue).

- `cd functions && npm install && npm run build`
- `firebase deploy --only functions`

You can also refresh due status manually from the Dashboard (“Refresh due status” button).

## Features

- **Aircraft**: CRUD, update flight hours/cycles, fleet list
- **Task definitions**: CRUD, limits by days / flight hours / flight cycles (any limit triggers “due”)
- **Compliance**: Record task completion (date + FH/FC at completion); next due is computed from that
- **Dashboard**: Due soon / overdue list; filter by status; “By aircraft” view; refresh due status
- **Settings**: Configurable “due soon” thresholds (days, hours, cycles)

## Project structure

- `src/` – React app (pages, components, lib, contexts)
- `src/lib/` – Firestore helpers (aircraft, taskDefinitions, compliance, nextDue, dueLogic)
- `functions/` – Firebase Cloud Functions (scheduled refresh)
