```markdown
# Medifame ERP Project

A production-grade, modular ERP web application built specifically for **Medifame Biomedical Services** (handling B2B hospital/clinic and B2C home-care biomedical equipment rentals, direct sales, repairs, calibration, Annual Maintenance Contracts, and Indian GST billing).

---

## Core Modules & Capabilities

- **Executive Dashboard:** Live KPIs for active/overdue rentals, asset readiness vs. quarantine/repair counts, critical ICU service SLAs, low-stock spare part alerts, and revenue stream analytics.
- **Serialized Asset & Inventory Control:** Asset tag & QR code tracking, full lifecycle audit trails, and a strict biomedical equipment state machine (`IN_STOCK` → `QC_PASSED` → `OUT_ON_RENT` → `RETURNED_QUARANTINE` → `SANITIZED_READY` → `QC_PASSED`).
- **Rental Lifecycle & Dispatch:** KYC-verified customer dispatch wizard, automated security deposit & cycle-rate calculation (Daily/Weekly/Monthly), digital handover checklists, WhatsApp renewal triggers, and deposit settlement on return.
- **Biomedical Service, Repair & AMC:** Priority repair ticketing, automatic spare-part inventory deduction, calibration logs, and quarterly Preventive Maintenance (PM) scheduling for hospital AMCs.
- **Sales & GST Billing:** Automated intra-state (CGST + SGST) and inter-state (IGST) tax calculations with HSN codes and a print-ready tax invoice template.
- **Role-Based Access Control (RBAC):** JWT authentication supporting `ADMIN`, `OPERATIONS_MANAGER`, and `BIOMEDICAL_ENGINEER` roles.

---

## Project Structure

```text
medifame-erp/
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── seed.py
│   └── app/
│       ├── core/
│       │   ├── database.py
│       │   └── security.py
│       ├── routers/
│       │   ├── auth.py
│       │   ├── billing.py
│       │   ├── dashboard.py
│       │   ├── inventory.py
│       │   ├── rentals.py
│       │   └── service_amc.py
│       ├── main.py
│       ├── models.py
│       └── schemas.py
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── tsconfig.json
    ├── index.html
    └── src/
        ├── types/
        │   └── erp.ts
        ├── components/
        │   └── layout/
        │       └── SidebarLayout.tsx
        ├── pages/
        │   ├── ExecutiveDashboard.tsx
        │   ├── AssetInventoryPage.tsx
        │   ├── RentalDispatchPage.tsx
        │   ├── ServiceAmcPage.tsx
        │   └── GstBillingPage.tsx
        ├── main.tsx
        ├── index.css
        └── App.tsx

```

---

## Option 1: Run with Docker Compose (Recommended — PostgreSQL + FastAPI + React)

1. **Copy the environment template:**
```bash
cp .env.example .env

```


2. **Build and start all containers:**
```bash
docker compose up --build -d

```


3. **Verify running services and view logs:**
```bash
docker compose ps
docker compose logs -f backend

```


4. **Access the application:**
* **Frontend Web UI:** `http://localhost` (or `http://localhost:80`)
* **FastAPI Swagger Docs:** `http://localhost:8000/docs`
* **PostgreSQL Database:** `localhost:5432`



---

## Option 2: Local Development Setup (SQLite Fallback)

### Step 1: Start the FastAPI Backend

```bash
cd backend

python -m venv venv

# Linux / macOS
source venv/bin/activate

# Windows
venv\Scripts\activate

pip install -r requirements.txt

uvicorn app.main:app --reload --port 8000

```

> **Notes:**
> * When `DATABASE_URL` is not set, `app.main` automatically creates a local SQLite database (`medifame_erp.db`).
> * On first startup, `seed.py` runs automatically and populates sample Medifame Biomedical Services equipment, hospital/home-care customers, rental contracts, service tickets, and GST invoices.
> * Interactive API docs are available at `http://localhost:8000/docs`.
> 
> 

### Step 2: Start the React + TypeScript Frontend

```bash
cd frontend

npm install

npm run dev

```

* Open `http://localhost:5173` in your browser.

---

## Default Demo Credentials

| Role | Email | Password |
| --- | --- | --- |
| **Admin / Owner** | `admin@medifame.in` | `Admin@123` |
| **Operations Manager** | `ops@medifame.in` | `Ops@123` |
| **Biomedical Engineer** | `rohan.eng@medifame.in` | `Eng@123` |

```

```
