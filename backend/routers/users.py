from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session


from ..models import UserCreate, UserRead, Token


from ..crud import get_user_by_username, create_user


from ..auth import create_access_token, get_current_active_user
from ..database import get_session


router = APIRouter(
    prefix="/users",
    tags=["Users"]
)


@router.post("/", response_model=Token, status_code=status.HTTP_201_CREATED)
def register_user(user_create: UserCreate, session: Annotated[Session, Depends(get_session)]):
 
    db_user = get_user_by_username(session, user_create.username)
    
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered"
        )
    
    new_user = create_user(session, user_create)
    
    access_token = create_access_token(
        data={"sub": new_user.username}
    )
    
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=UserRead)
def read_users_me(current_user: Annotated[UserRead, Depends(get_current_active_user)]):
    return current_user