from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import Session


from ..crud import get_user_by_username


from ..auth import verify_password, create_access_token
from ..database import get_session
from ..models import Token


router = APIRouter(
    tags=["Login"] 
)

@router.post("/token", response_model=Token)
def login_for_access_token(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    session: Annotated[Session, Depends(get_session)]
):
    
    # 1. Busca al usuario en la BD
    user = get_user_by_username(session, form_data.username)
    
    # 2. Si no existe O la contraseña es incorrecta, lanza error
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # 3. Si todo es correcto, crea el token
    access_token = create_access_token(data={"sub": user.username})
    
    # 4. Devuelve el token
    return {"access_token": access_token, "token_type": "bearer"}