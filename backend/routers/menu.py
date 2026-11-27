from fastapi import APIRouter, Depends, HTTPException
from backend.database import get_db_connection
from backend.security import get_current_user
from backend.schemas.menu import MenuCreate
from backend.repositories.analytics import invalidate_analysis_cache
from backend.repositories.menu import (
    get_menu as repo_get_menu,
    create_menu_item as repo_create_menu_item,
    update_menu_item as repo_update_menu_item,
    get_menu_item_by_id,
    delete_menu_item as repo_delete_menu_item,
)

router = APIRouter(prefix="/api/menu", tags=["Menu"])


@router.get("")
def get_menu(current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        return repo_get_menu(current_user["id"], conn)
    finally:
        conn.close()


@router.post("")
def create_menu_item(menu: MenuCreate, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        data = {
            "item_name": menu.item_name,
            "category": menu.category,
            "sale_price": menu.sale_price,
            "portion_cost": menu.portion_cost,
        }
        new_id = repo_create_menu_item(current_user["id"], data, conn)
        invalidate_analysis_cache(current_user["id"], conn)
        conn.commit()
        created = get_menu_item_by_id(current_user["id"], new_id, conn)
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error adding menu item: {str(e)}")
    finally:
        conn.close()
    return {"status": "success", "id": new_id, "message": "Menu item added successfully.", "item": created}


@router.put("/{menu_id}")
def update_menu_item(menu_id: int, menu: MenuCreate, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        existing = get_menu_item_by_id(current_user["id"], menu_id, conn)
        if not existing:
            raise HTTPException(status_code=404, detail="Menu item not found or you do not have permission to update it.")

        data = {
            "item_name": menu.item_name,
            "category": menu.category,
            "sale_price": menu.sale_price,
            "portion_cost": menu.portion_cost,
        }
        repo_update_menu_item(current_user["id"], menu_id, data, conn)
        invalidate_analysis_cache(current_user["id"], conn)
        conn.commit()
        updated = get_menu_item_by_id(current_user["id"], menu_id, conn)
    finally:
        conn.close()
    return {"status": "success", "message": "Menu item updated successfully.", "item": updated}


@router.delete("/{menu_id}")
def delete_menu_item(menu_id: int, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    try:
        menu_item = get_menu_item_by_id(current_user["id"], menu_id, conn)
        if not menu_item:
            raise HTTPException(status_code=404, detail="Menu item not found or you do not have permission to delete it.")

        repo_delete_menu_item(current_user["id"], menu_id, conn)
        invalidate_analysis_cache(current_user["id"], conn)
        conn.commit()
    finally:
        conn.close()
    return {"status": "success", "message": "Menu item deleted successfully."}
