## medifame-erp-Project
Here is a complete, production-grade modular ERP tailored specifically for Medifame Biomedical Services.

---
# Project Structure
---
---
medifame-erp/
├── backend/
│   ├── app/
│   │   ├── core/
│   │   │   ├── database.py
│   │   │   └── security.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── routers/
│   │   │   ├── auth.py
│   │   │   ├── inventory.py
│   │   │   ├── rentals.py
│   │   │   ├── service_amc.py
│   │   │   ├── billing.py
│   │   │   └── dashboard.py
│   │   └── main.py
│   ├── seed.py
│   └── requirements.txt
└── frontend/
    ├── package.json
    └── src/
        ├── types/erp.ts
        ├── components/layout/SidebarLayout.tsx
        ├── pages/
        │   ├── ExecutiveDashboard.tsx
        │   ├── AssetInventoryPage.tsx
        │   ├── RentalDispatchPage.tsx
        │   ├── ServiceAmcPage.tsx
        │   └── GstBillingPage.tsx
        └── App.tsx
---
---

# Local Setup & Run Commands
Step 1: Start the FastAPI Backend

---

cd backend
python -m venv venv
source venv/bin/activate        # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

---

Note: On first boot, app.main automatically creates the SQLite database (medifame_erp.db) and runs seed.py with Medifame Biomedical Services data. Interactive Swagger API docs are available at http://localhost:8000/docs.

---

# Step 2: Start the React + TypeScript Frontend

---

cd frontend
npm install
npm run dev

---

Open http://localhost:5173 in your browser to use the ERP

---
