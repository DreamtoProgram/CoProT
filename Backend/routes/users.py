from fastapi import APIRouter, Depends, HTTPException, status

from Backend.database.connection import get_db
from Backend.schemas.user import (
    PasswordChange,
    ProfileUpdate,
    RefreshTokenRequest,
    TokenResponse,
    UserCreate,
    UserLogin,
    UserResponse,
)
from Backend.utils.auth import get_current_user
from Backend.utils.security import (
    create_access_token,
    generate_refresh_token,
    get_refresh_token_expiry,
    get_utc_now_naive,
    hash_password,
    hash_refresh_token,
    verify_password,
)

router = APIRouter(prefix="/users", tags=["Users"])


def ensure_refresh_tokens_table(cursor) -> None:
    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS refresh_tokens (
            token_id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            token_hash CHAR(64) NOT NULL UNIQUE,
            expires_at DATETIME NOT NULL,
            revoked_at DATETIME NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_refresh_tokens_user
                FOREIGN KEY (user_id) REFERENCES users(user_id)
                ON DELETE CASCADE
        )
        """
    )


def issue_refresh_token(cursor, user_id: int) -> str:
    raw_token = generate_refresh_token()
    token_hash = hash_refresh_token(raw_token)
    expires_at = get_refresh_token_expiry()
    cursor.execute(
        """
        INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
        VALUES (%s, %s, %s)
        """,
        (user_id, token_hash, expires_at),
    )
    return raw_token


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
        ensure_refresh_tokens_table(cursor)
        cursor.execute(
            """
            SELECT user_id, username, email, password_hash
            FROM users
            WHERE email = %s
            """,
            (user_data.email,),
        )
        user = cursor.fetchone()

        # Use one generic message so login does not reveal which field was incorrect.
        if not user or not verify_password(
            user_data.password, user["password_hash"]
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )

        refresh_token = issue_refresh_token(cursor, user["user_id"])
        db.commit()
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise
    finally:
        cursor.close()

    return {
        "access_token": create_access_token(user["user_id"]),
        "refresh_token": refresh_token,
        "token_type": "bearer",
    }


@router.post("/refresh", response_model=TokenResponse)
def refresh_access_token(
    body: RefreshTokenRequest,
    db=Depends(get_db),
):
    cursor = db.cursor()
    token_hash = hash_refresh_token(body.refresh_token)
    now = get_utc_now_naive()

    try:
        ensure_refresh_tokens_table(cursor)
        cursor.execute(
            """
            SELECT token_id, user_id, expires_at, revoked_at
            FROM refresh_tokens
            WHERE token_hash = %s
            """,
            (token_hash,),
        )
        record = cursor.fetchone()

        if (
            not record
            or record["revoked_at"] is not None
            or record["expires_at"] <= now
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token is invalid or expired. Please sign in again.",
            )

        cursor.execute(
            "SELECT user_id FROM users WHERE user_id = %s",
            (record["user_id"],),
        )
        if not cursor.fetchone():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found",
            )

        # Rotate token: revoke the used refresh token and issue a new one.
        cursor.execute(
            """
            UPDATE refresh_tokens
            SET revoked_at = %s
            WHERE token_id = %s AND revoked_at IS NULL
            """,
            (now, record["token_id"]),
        )
        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token was already used. Please sign in again.",
            )

        new_refresh_token = issue_refresh_token(cursor, record["user_id"])
        db.commit()
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise
    finally:
        cursor.close()

    return {
        "access_token": create_access_token(record["user_id"]),
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
    }


@router.post("/logout", response_model=dict)
def user_logout(
    body: RefreshTokenRequest,
    db=Depends(get_db),
):
    cursor = db.cursor()
    token_hash = hash_refresh_token(body.refresh_token)
    now = get_utc_now_naive()

    try:
        ensure_refresh_tokens_table(cursor)
        cursor.execute(
            """
            UPDATE refresh_tokens
            SET revoked_at = %s
            WHERE token_hash = %s AND revoked_at IS NULL
            """,
            (now, token_hash),
        )
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        cursor.close()

    return {"message": "Signed out successfully."}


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

        # Ensure table exists before mutating data (DDL causes implicit commit in MySQL).
        ensure_refresh_tokens_table(cursor)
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
        # Revoke all active refresh tokens when password changes.
        cursor.execute(
            """
            UPDATE refresh_tokens
            SET revoked_at = %s
            WHERE user_id = %s AND revoked_at IS NULL
            """,
            (get_utc_now_naive(), current_user["user_id"]),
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
