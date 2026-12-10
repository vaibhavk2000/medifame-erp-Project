from datetime import date, datetime
from typing import Dict, Set, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.security import get_current_user, require_roles
from app.models import SerializedAsset, AssetStatus, EquipmentModel, User, UserRole

router = APIRouter(prefix="/api/v1/inventory", tags=["Inventory & Assets"])

# Strict Biomedical Equipment State Machine
ALLOWED_TRANSITIONS: Dict[AssetStatus, Set[AssetStatus]] = {
    AssetStatus.IN_STOCK: {AssetStatus.QC_PASSED, AssetStatus.UNDER_REPAIR, AssetStatus.SOLD, AssetStatus.SCRAPPED},
    AssetStatus.QC_PASSED: {AssetStatus.OUT_ON_RENT, AssetStatus.SOLD, AssetStatus.UNDER_REPAIR},
    AssetStatus.OUT_ON_RENT: {AssetStatus.RETURNED_QUARANTINE, AssetStatus.SOLD},
    AssetStatus.RETURNED_QUARANTINE: {AssetStatus.SANITIZED_READY, AssetStatus.UNDER_REPAIR, AssetStatus.SCRAPPED},
    AssetStatus.SANITIZED_READY: {AssetStatus.QC_PASSED, AssetStatus.IN_STOCK},
    AssetStatus.UNDER_REPAIR: {AssetStatus.IN_STOCK, AssetStatus.QC_PASSED, AssetStatus.SCRAPPED},
    AssetStatus.SOLD: set(),
    AssetStatus.SCRAPPED: set(),
}


class AssetCreate(BaseModel):
    asset_tag: str
    serial_number: str
    model_id: int
    purchase_date: date
    warranty_expiry: Optional[date] = None
    calibration_due_date: Optional[date] = None


class StateTransitionRequest(BaseModel):
    target_status: AssetStatus
    notes: str
    calibration_reading: Optional[str] = None


@router.get("/models")
def list_models(session: Session = Depends(get_session)):
    return session.exec(select(EquipmentModel).where(EquipmentModel.is_deleted == False)).all()


@router.get("/assets")
def list_assets(
    status: Optional[AssetStatus] = None,
    search: Optional[str] = None,
    session: Session = Depends(get_session),
):
    query = select(SerializedAsset).where(SerializedAsset.is_deleted == False)
    if status:
        query = query.where(SerializedAsset.status == status)
    assets = session.exec(query).all()
    if search:
        s = search.lower()
        assets = [a for a in assets if s in a.asset_tag.lower() or s in a.serial_number.lower()]
    return assets


@router.post("/assets")
def register_asset(
    payload: AssetCreate,
    session: Session = Depends(get_session),
    user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATIONS_MANAGER])),
):
    asset = SerializedAsset(
        asset_tag=payload.asset_tag.upper(),
        qr_code_payload=f"https://erp.medifame.in/asset/{payload.asset_tag.upper()}",
        serial_number=payload.serial_number.upper(),
        model_id=payload.model_id,
        purchase_date=payload.purchase_date,
        warranty_expiry=payload.warranty_expiry,
        calibration_due_date=payload.calibration_due_date,
        status=AssetStatus.IN_STOCK,
        lifecycle_logs=[{"date": str(date.today()), "event": "Asset registered in inventory", "by": user.full_name}],
    )
    session.add(asset)
    session.commit()
    session.refresh(asset)
    return asset


@router.post("/assets/{asset_id}/transition")
def transition_asset_status(
    asset_id: int,
    payload: StateTransitionRequest,
    session: Session = Depends(get_session),
    user: User = Depends(get_current_user),
):
    asset = session.get(SerializedAsset, asset_id)
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    if payload.target_status not in ALLOWED_TRANSITIONS.get(asset.status, set()):
        raise HTTPException(
            status_code=400,
            detail=f"Invalid biomedical workflow transition: {asset.status} -> {payload.target_status}",
        )

    asset.status = payload.target_status
    asset.updated_at = datetime.utcnow()
    logs = list(asset.lifecycle_logs or [])
    event_desc = f"Status -> {payload.target_status.value}: {payload.notes}"
    if payload.calibration_reading:
        event_desc += f" (Reading: {payload.calibration_reading})"
    logs.append({"date": str(date.today()), "event": event_desc, "by": user.full_name})
    asset.lifecycle_logs = logs

    session.add(asset)
    session.commit()
    session.refresh(asset)
    return asset
