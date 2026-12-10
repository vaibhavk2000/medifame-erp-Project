# Medifame ERP Project

A production-grade modular ERP tailored specifically for Medifame Biomedical Services.

## Project Structure

```text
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
        └── App.tsx
```

## Local Setup & Run Commands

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

### Notes

- On first boot, `app.main` automatically creates the SQLite database (`medifame_erp.db`).
- The application runs `seed.py` automatically and loads Medifame Biomedical Services sample data.
- Swagger API documentation is available at:

```text
http://localhost:8000/docs
```
