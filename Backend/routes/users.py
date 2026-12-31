from fastapi import APIRouter, Depends, HTTPException, status

from Backend.database.connection import get_db
from Backend.schemas.user import (
    PasswordChange,
    ProfileUpdate,
    TokenResponse,
    UserCreate,
    UserLogin,
    UserResponse,
)
from Backend.utils.auth import get_current_user
from Backend.utils.security import (
    create_access_token,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/users", tags=["Users"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_user(user_data: UserCreate, db=Depends(get_db)):
    cursor = db.cursor()

    try:
        cursor.execute(
            "SELECT user_id FROM users WHERE email = %s",
            (user_data.email,),
        )
        if cursor.fetchone():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already exists",
            )

        cursor.execute(
            """
            INSERT INTO users (username, email, password_hash)
            VALUES (%s, %s, %s)
            """,
            (
                user_data.username,
                user_data.email,
                hash_password(user_data.password),
            ),
        )
        db.commit()

        return {
            "user_id": cursor.lastrowid,
            "username": user_data.username,
            "email": user_data.email,
        }
    except Exception:
        db.rollback()
        raise
    finally:
        cursor.close()


@router.post("/login", response_model=TokenResponse)
def user_login(user_data: UserLogin, db=Depends(get_db)):
    cursor = db.cursor()

    try:
        cursor.execute(
            """
            SELECT user_id, username, email, password_hash
            FROM users
            WHERE email = %s
            """,
            (user_data.email,),
        )
        user = cursor.fetchone()
    finally:
        cursor.close()

    # Use one generic message so login does not reveal which field was incorrect.
    if not user or not verify_password(
        user_data.password, user["password_hash"]
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    return {
        "access_token": create_access_token(user["user_id"]),
        "token_type": "bearer",
    }


@router.get("/me", response_model=UserResponse)
def get_me(current_user=Depends(get_current_user)):
    return current_user


@router.put("/me/profile", response_model=UserResponse)
def update_my_profile(
    profile_data: ProfileUpdate,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    cursor = db.cursor()

    try:
        cursor.execute(
            """
            SELECT user_id
            FROM users
            WHERE email = %s AND user_id != %s
            """,
            (profile_data.email, current_user["user_id"]),
        )
        if cursor.fetchone():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="That email address is already in use.",
            )

        cursor.execute(
            """
            UPDATE users
            SET username = %s, email = %s
            WHERE user_id = %s
            """,
            (
                profile_data.username,
                profile_data.email,
                current_user["user_id"],
            ),
        )
        db.commit()

        return {
            "user_id": current_user["user_id"],
            "username": profile_data.username,
            "email": profile_data.email,
        }
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise
    finally:
        cursor.close()


@router.put("/me/password", response_model=dict)
def change_my_password(
    password_data: PasswordChange,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    cursor = db.cursor()

    try:
        cursor.execute(
            "SELECT password_hash FROM users WHERE user_id = %s",
            (current_user["user_id"],),
        )
        user = cursor.fetchone()

        if not user or not verify_password(
            password_data.current_password, user["password_hash"]
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect.",
            )

        if password_data.current_password == password_data.new_password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Your new password must be different from the current password.",
            )

        cursor.execute(
            """
            UPDATE users
            SET password_hash = %s
            WHERE user_id = %s
            """,
            (
                hash_password(password_data.new_password),
                current_user["user_id"],
            ),
        )
        db.commit()

        return {"message": "Password updated successfully."}
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise
    finally:
        cursor.close()
