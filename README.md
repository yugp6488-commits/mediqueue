# MediQueue

[![Next.js](https://img.shields.io/badge/Next.js-App%20Router-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel)](https://vercel.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

**MediQueue** is a full-stack smart clinic and hospital queue management web application built with **Next.js (App Router)** and **TypeScript**. It streamlines patient check-ins, live token tracking, and doctor consultation workflows—reducing physical waiting-room congestion and administrative overhead through dedicated role-based portals and passwordless OTP authentication.

---

## ✨ Key Features

### 👤 Patient Portal
- **Passwordless OTP Sign-In:** Fast, secure authentication using One-Time Passcodes (OTP).
- **Token & Appointment Booking:** Join a doctor or department queue remotely or upon arrival at the clinic.
- **Live Queue Tracking:** Monitor real-time token status, current queue position, and dynamic estimated wait times.
- **Visit History:** View active queue tokens and past consultation records.

### 🩺 Doctor Portal
- **Real-Time Consultation Queue:** View ordered patient queues with live status indicators (`waiting`, `in-consultation`, `completed`, `skipped`).
- **One-Click Queue Progression:** Call the next patient, mark consultations complete, or prioritize urgent cases seamlessly.
- **Availability Controls:** Toggle active consultation availability and manage daily patient flow.

### 🏥 Reception & Administrative Workflows
- **Walk-In Registration:** Issue instant queue tokens for walk-in or priority patients.
- **Centralized Queue Oversight:** Monitor queue load across doctors and departments to balance wait times.
- **Role-Based Route Protection:** Middleware-enforced access control (`middleware.ts`) separating public, patient, doctor, and staff portals.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js (App Router), React, TypeScript |
| **Styling & UI** | Tailwind CSS, Responsive Component Architecture |
| **Backend API** | Next.js Route Handlers (`app/api/*`) & Repository Layer |
| **Database** | Document / Collection-Based NoSQL Database (MongoDB) |
| **Authentication** | Time-Bound OTP Verification & HTTP-Only Session Cookies (`middleware.ts`) |
| **Deployment** | Vercel (`vercel.json`) |

---

## 🗺️ Portal & API Routes Overview

| Route | Access | Purpose |
| :--- | :--- | :--- |
| `/` | Public | Landing page, clinic overview, and sign-in entry point |
| `/patient` | Patient | Token booking, active queue tracker, and consultation history |
| `/doctor` | Doctor | Live patient queue controls, consultation status, and availability |
| `/api/*` | Server | REST route handlers for OTP auth, token lifecycle, and portal data |

---

## 🏗️ Architecture

The diagram below shows how the portals, API layer, persistence, and identity/triage modules connect.

```mermaid
flowchart TD

subgraph group_portals["User Portals"]
  node_patient["Patient Portal<br/>[page.tsx]"]
  node_checkin["Patient Check-in<br/>[entry-form.tsx]"]
  node_queueview["Queue Status<br/>[status.tsx]"]
  node_history["Visit History<br/>[history.tsx]"]
  node_report["AI Report<br/>[ai-report.tsx]"]
  node_doctor["Doctor Portal<br/>[page.tsx]"]
  node_admin["Staff Oversight<br/>[page.tsx]"]
end

subgraph group_api["Hospital API"]
  node_hospitalclient["Hospital API Client<br/>[hospital.ts]"]
  node_hospitalroutes["Hospital Route Handlers"]
end

subgraph group_data["Persistence"]
  node_repository["Hospital Repository<br/>[repository.ts]"]
  node_mongodbclient["MongoDB Connection<br/>[mongodb.ts]"]
end

subgraph group_identity["Identity and Triage"]
  node_middleware["Role Protection<br/>[middleware.ts]"]
  node_auth["OTP Authentication<br/>[page.tsx]"]
  node_triage["Triage Analysis<br/>[route.ts]"]
  node_analysis["Report Analysis<br/>[route.ts]"]
end

node_mongodb[("MongoDB")]
node_patientactor(("Patient"))
node_doctoractor(("Doctor"))
node_staffactor(("Staff"))

node_patientactor -->|"uses"| node_patient
node_patient -->|"renders"| node_checkin
node_patient -->|"renders"| node_queueview
node_patient -->|"renders"| node_history
node_patient -->|"renders"| node_report
node_checkin -->|"requests departments and check-in"| node_hospitalclient
node_queueview -->|"requests queue status"| node_hospitalclient
node_history -->|"requests visit records"| node_hospitalclient
node_report -.->|"analyzes report"| node_analysis
node_checkin -.->|"submits assessment"| node_triage
node_doctoractor -->|"uses"| node_doctor
node_doctor -->|"fetches dashboard and updates visits"| node_hospitalclient
node_staffactor -->|"uses"| node_admin
node_admin -->|"requests staff data"| node_hospitalclient
node_hospitalclient -->|"sends HTTP requests"| node_hospitalroutes
node_hospitalroutes -->|"delegates data operations"| node_repository
node_repository -->|"gets database connection"| node_mongodbclient
node_mongodbclient -.->|"connects"| node_mongodb
node_auth -.->|"establishes session for"| node_middleware
node_middleware -->|"protects role routes"| node_patient
node_middleware -->|"protects role routes"| node_doctor
node_middleware -->|"protects staff routes"| node_admin

classDef toneBlue fill:#dbeafe,stroke:#2563eb,stroke-width:1.5px,color:#172554
classDef toneAmber fill:#fef3c7,stroke:#d97706,stroke-width:1.5px,color:#78350f
classDef toneMint fill:#dcfce7,stroke:#16a34a,stroke-width:1.5px,color:#14532d
classDef toneRose fill:#ffe4e6,stroke:#e11d48,stroke-width:1.5px,color:#881337
classDef toneIndigo fill:#e0e7ff,stroke:#4f46e5,stroke-width:1.5px,color:#312e81
class node_patient,node_checkin,node_queueview,node_history,node_report,node_doctor,node_admin toneBlue
class node_hospitalclient,node_hospitalroutes,node_mongodb toneAmber
class node_repository,node_mongodbclient toneMint
class node_middleware,node_auth,node_triage,node_analysis toneRose
class node_patientactor,node_doctoractor,node_staffactor toneIndigo
```

**Layers at a glance**

- **User Portals:** Patient, Doctor, and Staff UIs. The patient portal composes check-in, queue status, visit history, and AI report components.
- **Hospital API:** A single client (`lib/api/hospital.ts`) that all portals use to call the Next.js route handlers under `app/api/hospital`.
- **Persistence:** Route handlers delegate to a repository layer (`repository.ts`), which obtains its connection from `mongodb.ts`.
- **Identity & Triage:** OTP authentication establishes the session; `middleware.ts` enforces role-based access. Triage and report analysis run as separate API routes (`/api/triage-analysis`, `/api/analyze-report`).

---

## 📁 Project Structure

```text
mediqueue/
├── app/                      # Next.js App Router pages, layouts, and API routes
│   ├── api/                  # Backend REST route handlers (auth/OTP, queue, portals)
│   ├── doctor/               # Doctor dashboard & live consultation management
│   ├── patient/              # Patient booking & live token status portal
│   ├── layout.tsx            # Root application layout and global providers
│   └── page.tsx              # Landing page & portal entry point
├── lib/                      # Database connection, repository layer, auth & helpers
├── scripts/                  # Database seeding, indexing, and maintenance scripts
├── types/                    # Shared TypeScript interfaces and domain models
├── middleware.ts             # Role-based route protection & session validation
├── .env.example              # Template for local environment variables
├── .env.production           # Production environment configuration template
├── vercel.json               # Vercel routing, build, and deployment settings
├── LICENSE                   # MIT License
└── package.json              # Project dependencies and scripts
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** `v18.18+` (`v20+ LTS` recommended)
- **npm** (or `pnpm` / `yarn`)
- Configured database connection URI and OTP delivery credentials

### 2. Clone the Repository
```bash
git clone https://github.com/yugp6488-commits/mediqueue.git
cd mediqueue
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Configure Environment Variables
Create a `.env.local` file from the provided template and fill in your credentials:
```bash
cp .env.example .env.local
```

### 5. Start the Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to launch **MediQueue**.

---

## 📜 Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Next.js development server with hot reload |
| `npm run build` | Compiles an optimized production build |
| `npm run start` | Starts the production server locally |
| `npm run lint` | Runs ESLint checks across TypeScript and React files |

---

## 🔄 Core Workflow

1. **Authentication:** Users sign in with their email or phone number and verify their identity using a time-bound OTP.
2. **Role Routing:** `middleware.ts` validates the active session and directs users to the appropriate Patient, Doctor, or Staff portal.
3. **Token Generation:** Booking a slot or registering a walk-in assigns a sequential or priority queue token scoped to the selected doctor or department.
4. **Live Queue Progression:** As doctors call and complete tokens from the Doctor Portal, patient queue positions and estimated wait times update automatically.

---

## ☁️ Deployment

MediQueue is pre-configured for deployment on **Vercel** via `vercel.json`:

1. Push the repository to GitHub (`https://github.com/yugp6488-commits/mediqueue`).
2. Import the repository into the [Vercel Dashboard](https://vercel.com/dashboard).
3. Add all required environment variables from `.env.example` / `.env.production` under **Project Settings → Environment Variables**.
4. Click **Deploy** to build and publish the application.

---

## 🤝 Contributing

Contributions are welcome! Follow these steps to contribute:

1. Fork the repository.
2. Create a feature branch:
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. Commit your changes:
   ```bash
   git commit -m "feat: add your feature description"
   ```
4. Push to your branch and open a Pull Request:
   ```bash
   git push origin feature/your-feature-name
   ```

---

## 📄 License

This project is licensed under the **MIT License**.

<details>
<summary>View full MIT License text</summary>

```text
MIT License

Copyright (c) 2026 yugp6488-commits

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

</details>
