from datetime import date, datetime, timedelta
from sqlmodel import Session, select
from app.core.database import engine, init_db
from app.core.security import get_password_hash
from app.models import (
    User, UserRole, Customer, CustomerType, EquipmentModel,
    SerializedAsset, AssetStatus, SparePart, RentalContract,
    BillingCycle, ContractStatus, ServiceTicket, IssueType,
    TicketPriority, TicketStatus, AMCContract, Invoice,
    InvoiceType, PaymentMode, PaymentStatus
)


def seed_database():
    init_db()
    with Session(engine) as session:
        if session.exec(select(User)).first():
            print("Database already seeded.")
            return

        # 1. Users (RBAC)
        admin = User(
            full_name="Vaibhav Kunghatkar",
            email="admin@medifame.in",
            phone="9767167565",
            hashed_password=get_password_hash("Admin@123"),
            role=UserRole.ADMIN,
        )
        ops = User(
            full_name="Sneha Deshmukh",
            email="ops@medifame.in",
            phone="7385805560",
            hashed_password=get_password_hash("Ops@123"),
            role=UserRole.OPERATIONS_MANAGER,
        )
        eng1 = User(
            full_name="Rohan Kulkarni (Sr. Biomed Eng)",
            email="rohan.eng@medifame.in",
            phone="9823011223",
            hashed_password=get_password_hash("Eng@123"),
            role=UserRole.BIOMEDICAL_ENGINEER,
        )
        session.add_all([admin, ops, eng1])
        session.commit()

        # 2. Customers (B2B Hospitals & B2C Home Care)
        c1 = Customer(
            customer_type=CustomerType.B2B_HOSPITAL,
            name="Apex Critical Care & Multispeciality Hospital",
            contact_phone="919822044510",
            email="biomed@apexhospital.in",
            address="Camp Road, Amravati, Maharashtra 444602",
            state_code="27",
            gstin="27AABCA8921M1Z5",
            credit_deposit_balance=25000.0,
        )
        c2 = Customer(
            customer_type=CustomerType.B2C_PATIENT,
            name="Rajeshwar Joshi (Home ICU Care)",
            contact_phone="919422155678",
            address="Gopal Nagar, Amravati, Maharashtra 444607",
            state_code="27",
            kyc_doc_type="Aadhaar Card",
            kyc_doc_url="https://storage.medifame.in/kyc/masked-doc-102.pdf",
            credit_deposit_balance=8000.0,
        )
        c3 = Customer(
            customer_type=CustomerType.B2B_HOSPITAL,
            name="Lifeline Trauma Center (Nagpur)",
            contact_phone="919765432109",
            address="Dharampeth, Nagpur, Maharashtra 440010",
            state_code="27",
            gstin="27AAACL4312K1Z1",
            credit_deposit_balance=40000.0,
        )
        session.add_all([c1, c2, c3])
        session.commit()

        # 3. Equipment Catalog (Matching Medifame Banner Offerings)
        m_oxy = EquipmentModel(
            category="Oxygen Concentrator",
            brand="Philips Respironics",
            model_name="EverFlo 5LPM Oxygen Concentrator",
            hsn_code="90192090",
            gst_rate=12.0,
            daily_rate=350.0,
            weekly_rate=2000.0,
            monthly_rate=5500.0,
            security_deposit=5000.0,
            sale_price=46500.0,
        )
        m_bipap = EquipmentModel(
            category="BiPAP / CPAP Machine",
            brand="ResMed",
            model_name="Lumis 150 VPAP ST BiPAP",
            hsn_code="90192010",
            gst_rate=12.0,
            daily_rate=500.0,
            weekly_rate=3000.0,
            monthly_rate=8500.0,
            security_deposit=8000.0,
            sale_price=68000.0,
        )
        m_suction = EquipmentModel(
            category="Suction Machine",
            brand="Yuwell",
            model_name="7E-A Portable Electric Suction Unit",
            hsn_code="90189099",
            gst_rate=12.0,
            daily_rate=200.0,
            weekly_rate=1100.0,
            monthly_rate=3000.0,
            security_deposit=2500.0,
            sale_price=11500.0,
        )
        m_bed = EquipmentModel(
            category="Hospital Bed / Cot",
            brand="Medifame Care",
            model_name="5-Function Motorized ICU Fowler Bed",
            hsn_code="94029010",
            gst_rate=18.0,
            daily_rate=400.0,
            weekly_rate=2400.0,
            monthly_rate=6500.0,
            security_deposit=6000.0,
            sale_price=42000.0,
        )
        m_monitor = EquipmentModel(
            category="ICU Monitor",
            brand="Mindray",
            model_name="uMEC12 5-Para Patient Monitor",
            hsn_code="90181990",
            gst_rate=12.0,
            daily_rate=650.0,
            weekly_rate=3800.0,
            monthly_rate=11000.0,
            security_deposit=10000.0,
            sale_price=74000.0,
        )
        session.add_all([m_oxy, m_bipap, m_suction, m_bed, m_monitor])
        session.commit()

        # 4. Serialized Assets
        today = date.today()
        assets = [
            SerializedAsset(
                asset_tag="MF-OXY-101",
                qr_code_payload="https://erp.medifame.in/asset/MF-OXY-101",
                serial_number="PR-EF-998120",
                model_id=m_oxy.id,
                purchase_date=today - timedelta(days=220),
                warranty_expiry=today + timedelta(days=510),
                calibration_due_date=today + timedelta(days=45),
                status=AssetStatus.OUT_ON_RENT,
                lifecycle_logs=[
                    {"date": str(today - timedelta(days=15)), "event": "QC Passed (95.4% O2 Purity @ 5LPM)", "by": "Rohan Kulkarni"},
                    {"date": str(today - timedelta(days=14)), "event": "Dispatched to Rajeshwar Joshi", "by": "Sneha Deshmukh"},
                ],
            ),
            SerializedAsset(
                asset_tag="MF-BIP-204",
                qr_code_payload="https://erp.medifame.in/asset/MF-BIP-204",
                serial_number="RM-L150-44109",
                model_id=m_bipap.id,
                purchase_date=today - timedelta(days=180),
                warranty_expiry=today + timedelta(days=550),
                calibration_due_date=today + timedelta(days=90),
                status=AssetStatus.QC_PASSED,
                lifecycle_logs=[
                    {"date": str(today - timedelta(days=2)), "event": "Pressure & Leak Test Passed", "by": "Rohan Kulkarni"},
                ],
            ),
            SerializedAsset(
                asset_tag="MF-SUC-309",
                qr_code_payload="https://erp.medifame.in/asset/MF-SUC-309",
                serial_number="YW-7EA-77231",
                model_id=m_suction.id,
                purchase_date=today - timedelta(days=300),
                calibration_due_date=today + timedelta(days=15),
                status=AssetStatus.RETURNED_QUARANTINE,
                lifecycle_logs=[
                    {"date": str(today), "event": "Returned from Home Care - Awaiting Disinfection & Filter Swap", "by": "Sneha Deshmukh"},
                ],
            ),
            SerializedAsset(
                asset_tag="MF-MON-402",
                qr_code_payload="https://erp.medifame.in/asset/MF-MON-402",
                serial_number="MD-UM12-66102",
                model_id=m_monitor.id,
                purchase_date=today - timedelta(days=400),
                calibration_due_date=today - timedelta(days=3),
                status=AssetStatus.UNDER_REPAIR,
                lifecycle_logs=[
                    {"date": str(today - timedelta(days=1)), "event": "NIBP cuff pump pressure fault reported", "by": "Apex Hospital"},
                ],
            ),
            SerializedAsset(
                asset_tag="MF-BED-501",
                qr_code_payload="https://erp.medifame.in/asset/MF-BED-501",
                serial_number="MF-ICU-5001",
                model_id=m_bed.id,
                purchase_date=today - timedelta(days=90),
                status=AssetStatus.QC_PASSED,
                lifecycle_logs=[
                    {"date": str(today - timedelta(days=5)), "event": "Actuator & Side-rail load test verified", "by": "Rohan Kulkarni"},
                ],
            ),
        ]
        session.add_all(assets)
        session.commit()

        # 5. Spare Parts
        parts = [
            SparePart(part_name="HEPA Bacteria Intake Filter", sku="SP-FLT-001", compatible_models="EverFlo, Yuwell 7E-A", stock_quantity=4, reorder_threshold=10, unit_cost=320.0),
            SparePart(part_name="Zeolite Sieve Bed Pair (5L)", sku="SP-ZEO-005", compatible_models="Philips EverFlo", stock_quantity=6, reorder_threshold=3, unit_cost=4800.0),
            SparePart(part_name="NIBP Internal Micro Air Pump", sku="SP-PMP-012", compatible_models="Mindray uMEC12", stock_quantity=2, reorder_threshold=4, unit_cost=2450.0),
            SparePart(part_name="BiPAP Humidifier Water Chamber", sku="SP-HUM-150", compatible_models="ResMed Lumis 150", stock_quantity=12, reorder_threshold=5, unit_cost=1650.0),
        ]
        session.add_all(parts)
        session.commit()

        # 6. Active Rental Contract
        rc1 = RentalContract(
            contract_number="RNT-2026-0041",
            customer_id=c2.id,
            asset_id=assets[0].id,
            start_date=today - timedelta(days=28),
            expected_end_date=today + timedelta(days=2),
            billing_cycle=BillingCycle.MONTHLY,
            rate_applied=5500.0,
            security_deposit_collected=5000.0,
            delivery_pickup_charges=400.0,
            handover_checklist={
                "power_cord": True,
                "humidifier_bottle": True,
                "nasal_cannula_sealed": True,
                "o2_purity_verified_pct": 95.4,
            },
            status=ContractStatus.ACTIVE,
        )
        session.add(rc1)

        # 7. Service Tickets & AMC
        t1 = ServiceTicket(
            ticket_number="SRV-2026-0118",
            customer_id=c1.id,
            asset_id=assets[3].id,
            issue_type=IssueType.BREAKDOWN_REPAIR,
            priority=TicketPriority.CRITICAL_ICU,
            assigned_engineer_id=eng1.id,
            sla_deadline=datetime.utcnow() + timedelta(hours=4),
            labor_charge=1200.0,
            engineer_notes="Inspecting NIBP pneumatic valve and cuff transducer.",
            status=TicketStatus.IN_PROGRESS,
        )
        amc1 = AMCContract(
            amc_number="AMC-2026-009",
            customer_id=c1.id,
            covered_equipment_summary="8x ICU Monitors, 4x Defibrillators, 6x Syringe Pumps",
            start_date=today - timedelta(days=85),
            end_date=today + timedelta(days=280),
            annual_value=96000.0,
            pm_visits_per_year=4,
            next_pm_due_date=today + timedelta(days=5),
        )
        session.add_all([t1, amc1])

        # 8. Sample GST Invoice
        inv1 = Invoice(
            invoice_number="INV-MF-2601",
            customer_id=c1.id,
            invoice_type=InvoiceType.SALE,
            line_items=[
                {"description": "Mindray uMEC12 Patient Monitor (New)", "hsn": "90181990", "qty": 1, "rate": 74000.0, "gst_pct": 12.0}
            ],
            subtotal=74000.0,
            cgst_amount=4440.0,
            sgst_amount=4440.0,
            igst_amount=0.0,
            total_amount=82880.0,
            payment_mode=PaymentMode.BANK_TRANSFER,
            payment_status=PaymentStatus.PAID,
        )
        session.add(inv1)
        session.commit()
        print("Medifame Biomedical ERP database seeded successfully.")


if __name__ == "__main__":
    seed_database()
