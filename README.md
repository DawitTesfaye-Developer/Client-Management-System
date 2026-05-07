# 🚀 ClientOS — Advanced Client Management System

> A modern CRM built for speed, clarity, and control.
> React + TypeScript + Firebase — engineered for real-world client workflows, not toy demos.

---

## ⚙️ Tech Stack

* ⚛️ React (Vite)
* 🟦 TypeScript
* 🔥 Firebase (Auth + Firestore)
* 🧭 React Router
* 🎨 CSS Variables Design System
* 📊 Recharts
* 🧠 Modular Service Architecture

---

## 🧱 Architecture Overview

ClientOS is structured with a clean separation of concerns:

* **UI Layer** → `components/`, `pages/`
* **State Layer** → `context/`
* **Data Layer** → `lib/`
* **Types Layer** → `types/`
* **Routing Layer** → `App.tsx`

> No chaos. No coupling hell. Just predictable flow.

---

## 📁 Project Structure

```
src/
├── App.tsx
├── main.tsx
├── index.css
│
├── components/
│   ├── Sidebar.tsx
│   ├── StatusBadge.tsx
│   ├── LoadingSpinner.tsx
│   ├── Skeleton.tsx
│   └── ErrorBoundary.tsx
│
├── context/
│   └── AuthContext.tsx
│
├── pages/
│   ├── Login.tsx
│   ├── Dashboard.tsx
│   ├── Clients.tsx
│   ├── Pipeline.tsx
│   ├── Invoices.tsx
│   ├── Followups.tsx
│   └── Analytics.tsx
│
├── lib/
│   ├── firebase.ts
│   ├── clientService.ts
│   ├── invoiceService.ts
│   └── followupService.ts
│
└── types/
    └── index.ts
```

---

## ✨ Core Features

### 🔐 Authentication

* Email/password login
* Google OAuth login
* Persistent session handling

### 👥 Client Management

* CRUD operations
* Search & filtering
* Tags & status tracking

### 🧭 Pipeline (Kanban)

* Drag & drop workflow stages
* Visual deal tracking

### 🧾 Invoices

* Line-item based billing
* Payment status tracking

### 📌 Follow-ups

* Priority system
* Overdue detection
* Task scheduling

### 📊 Analytics

* Revenue metrics
* Client insights
* Charts & KPIs

---

## 🗄️ Firestore Structure

```
users/{uid}
clients/{id}
invoices/{id}
followups/{id}
```

Simple. Scalable. Production-ready.

---

## 🎨 Design System

Powered by CSS variables:

```css
--accent
--bg-base
--bg-surface
--text-primary
--text-secondary
```

> Fully themeable without touching components.

---

## 🚀 Setup

### Install dependencies

```bash
npm install
npm install react-router-dom
```

### Run project

```bash
npm run dev
```

---

## 🔐 Firebase Note

Ensure:

* Firebase config is correctly set in `src/lib/firebase.ts`
* Firestore rules are deployed

---

## 🧠 Philosophy

This system is built with one principle:

> “Structure beats complexity every time.”

No shortcuts. No messy coupling. Just scalable engineering.

---

## 🚧 Future Upgrades

* Multi-tenant SaaS support
* Role-based access control
* Stripe billing integration
* Real-time updates (WebSockets)
* Mobile PWA version
* Audit logging system

---

## 🧭 Closing Thought

Built like old-school engineering discipline:
clean layers, strict boundaries, predictable behavior.

Modern stack. Traditional mindset. Forward vision.
