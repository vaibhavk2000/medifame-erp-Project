from datetime import date, datetime, timedelta
from typing import Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.security import get_current_user
from app.models import (
    RentalContract, ContractStatus, BillingCycle,
    SerializedAsset, AssetStatus, Customer, EquipmentModel, User
)

router = APIRouter(prefix="/api/v1/rentals", tags=["Rentals & Dispatch"])


class RentalDispatchRequest(BaseModel):
    customer_id: int
    asset_id: int
    start_date: date
    expected_end_date: date
    billing_cycle: BillingCycle
    delivery_pickup_charges: float = 0.0
    handover_checklist: Dict[str, Any]


class RentalReturnRequest(BaseModel):
    actual_return_date: date
    damage_or_late_fee: float = 0.0
    return_notes: str = "Returned in good condition"


@router.get("")
def list_rentals(session: Session = Depends(get_session)):
    return session.exec(select(RentalContract).where(RentalContract.is_deleted == False)).all()


@router.post("/dispatch")
def dispatch_rental(
    payload: RentalDispatchRequest,
    session: Session = Depends(get_session),
    user: User = Depends(get_current_user),
):
    asset = session.get(SerializedAsset, payload.asset_id)
    if not asset or asset.status != AssetStatus.QC_PASSED:
        raise HTTPException(status_code=400, detail="Asset must be in QC_PASSED state before dispatch")

    customer = session.get(Customer, payload.customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    model = session.get(EquipmentModel, asset.model_id)
    rate_map = {
        BillingCycle.DAILY: model.daily_rate,
        BillingCycle.WEEKLY: model.weekly_rate,
        BillingCycle.MONTHLY: model.monthly_rate,
    }

    contract_num = f"RNT-{datetime.utcnow().strftime('%Y%m%d%H%M')}"
    contract = RentalContract(
        contract_number=contract_num,
        customer_id=customer.id,
        asset_id=asset.id,
        start_date=payload.start_date,
        expected_end_date=payload.expected_end_date,
        billing_cycle=payload.billing_cycle,
        rate_applied=rate_map[payload.billing_cycle],
        security_deposit_collected=model.security_deposit,
        delivery_pickup_charges=payload.delivery_pickup_charges,
        handover_checklist=payload.handover_checklist,
        status=ContractStatus.ACTIVE,
    )

    asset.status = AssetStatus.OUT_ON_RENT
    logs = list(asset.lifecycle_logs or [])
    logs.append({"date": str(date.today()), "event": f"Dispatched on {contract_num} to {customer.name}", "by": user.full_name})
    asset.lifecycle_logs = logs

    session.add(contract)
    session.add(asset)
    session.commit()
    session.refresh(contract)
    return contract


@router.post("/{contract_id}/extend")
def extend_rental(contract_id: int, extra_days: int = 15, session: Session = Depends(get_session)):
    contract = session.get(RentalContract, contract_id)
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")
    contract.expected_end_date = contract.expected_end_date + timedelta(days=extra_days)
    contract.status = ContractStatus.ACTIVE
    session.add(contract)
    session.commit()
    session.refresh(contract)
    return contract


@router.post("/{contract_id}/return")
def process_asset_return(
    contract_id: int,
    payload: RentalReturnRequest,
    session: Session = Depends(get_session),
    user: User = Depends(get_current_user),
):
    contract = session.get(RentalContract, contract_id)
    if not contract or contract.status == ContractStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Invalid or already closed contract")

    contract.actual_return_date = payload.actual_return_date
    contract.damage_or_late_fee = payload.damage_or_late_fee
    contract.status = ContractStatus.COMPLETED

    # Mandatory biomedical quarantine on return
    asset = session.get(SerializedAsset, contract.asset_id)
    asset.status = AssetStatus.RETURNED_QUARANTINE
    logs = list(asset.lifecycle_logs or [])
    logs.append({
        "date": str(payload.actual_return_date),
        "event": f"Returned from {contract.contract_number} -> Quarantine ({payload.return_notes})",
        "by": user.full_name,
    })
    asset.lifecycle_logs = logs

    refundable_deposit = max(0.0, contract.security_deposit_collected - payload.damage_or_late_fee)
    session.add(contract)
    session.add(asset)
    session.commit()
    return {
        "contract": contract,
        "security_deposit_collected": contract.security_deposit_collected,
        "deductions": payload.damage_or_late_fee,
        "net_deposit_refund": refundable_deposit,
    }
