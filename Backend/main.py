from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Body, Depends, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import aiosqlite

from auth import (
    hash_password, verify_password,
    create_session_cookie, get_current_user,
    SESSION_MAX_AGE,
)
from database import get_db, init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield

app = FastAPI(title="RoutineFlow API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://localhost:\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



# ── helpers ──────────────────────────────────────────────────────────────────

def ok(data):
    return {"success": True, "data": data}


def row_to_dict(row) -> dict:
    return dict(row) if row else None


def rows_to_list(rows) -> list:
    return [dict(r) for r in rows]


def camel_routine(r: dict) -> dict:
    return {
        "id": str(r["id"]),
        "userId": str(r["user_id"]),
        "title": r["title"],
        "description": r.get("description"),
        "frequency": r["frequency"],
        "time": r.get("time"),
        "createdAt": r["created_at"],
        "updatedAt": r["updated_at"],
    }


def camel_goal(g: dict) -> dict:
    return {
        "id": str(g["id"]),
        "userId": str(g["user_id"]),
        "title": g["title"],
        "description": g.get("description"),
        "targetDate": g.get("target_date"),
        "progress": g["progress"],
        "category": g.get("category"),
        "createdAt": g["created_at"],
        "updatedAt": g["updated_at"],
    }


def camel_todo(t: dict) -> dict:
    return {
        "id": str(t["id"]),
        "userId": str(t["user_id"]),
        "title": t["title"],
        "description": t.get("description"),
        "dueDate": t.get("due_date"),
        "priority": t["priority"],
        "category": t.get("category"),
        "completed": bool(t["completed"]),
        "createdAt": t["created_at"],
        "updatedAt": t["updated_at"],
    }


# ── AUTH ─────────────────────────────────────────────────────────────────────

class RegisterBody(BaseModel):
    email: str
    password: str
    name: str


class LoginBody(BaseModel):
    email: str
    password: str


@app.post("/api/auth/register")
async def register(body: RegisterBody, response: Response, db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute("SELECT id FROM users WHERE email = ?", (body.email,)) as cur:
        if await cur.fetchone():
            raise HTTPException(400, "Email already in use")

    hashed = hash_password(body.password)
    async with db.execute(
        "INSERT INTO users (email, name, password) VALUES (?, ?, ?)",
        (body.email, body.name, hashed),
    ) as cur:
        user_id = cur.lastrowid
    await db.commit()

    token = create_session_cookie(user_id, body.email, body.name)
    response.set_cookie("session", token, httponly=True, secure=False, max_age=SESSION_MAX_AGE, samesite="lax")

    user = {"id": str(user_id), "email": body.email, "name": body.name}
    # Also return a fake token field so the frontend's localStorage logic doesn't break
    return ok({"token": token, "user": user})


@app.post("/api/auth/login")
async def login(body: LoginBody, response: Response, db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT id, email, name, password FROM users WHERE email = ?", (body.email,)
    ) as cur:
        row = await cur.fetchone()

    if not row or not verify_password(body.password, row["password"]):
        raise HTTPException(401, "Invalid email or password")

    user_id, email, name = row["id"], row["email"], row["name"]
    token = create_session_cookie(user_id, email, name)
    response.set_cookie("session", token, httponly=True, secure=False, max_age=SESSION_MAX_AGE, samesite="lax")

    user = {"id": str(user_id), "email": email, "name": name}
    return ok({"token": token, "user": user})


@app.get("/api/auth/me")
async def me(current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT id, email, name FROM users WHERE id = ?", (current_user["user_id"],)
    ) as cur:
        row = await cur.fetchone()
    if not row:
        raise HTTPException(404, "User not found")
    return ok({"id": str(row["id"]), "email": row["email"], "name": row["name"]})


@app.post("/api/auth/logout")
async def logout(response: Response):
    response.delete_cookie("session")
    return ok(None)


# ── ROUTINES ─────────────────────────────────────────────────────────────────

class RoutineBody(BaseModel):
    title: str
    description: Optional[str] = None
    frequency: str = "daily"
    time: Optional[str] = None


@app.get("/api/routines")
async def get_routines(current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT * FROM routines WHERE user_id = ? ORDER BY created_at DESC",
        (current_user["user_id"],),
    ) as cur:
        rows = await cur.fetchall()
    return ok([camel_routine(row_to_dict(r)) for r in rows])


@app.get("/api/routines/{routine_id}")
async def get_routine(routine_id: int, current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT * FROM routines WHERE id = ? AND user_id = ?",
        (routine_id, current_user["user_id"]),
    ) as cur:
        row = await cur.fetchone()
    if not row:
        raise HTTPException(404, "Routine not found")
    return ok(camel_routine(row_to_dict(row)))


@app.post("/api/routines")
async def create_routine(body: RoutineBody, current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        """INSERT INTO routines (user_id, title, description, frequency, time)
           VALUES (?, ?, ?, ?, ?)""",
        (current_user["user_id"], body.title, body.description, body.frequency, body.time),
    ) as cur:
        new_id = cur.lastrowid
    await db.commit()
    async with db.execute("SELECT * FROM routines WHERE id = ?", (new_id,)) as cur:
        row = await cur.fetchone()
    return ok(camel_routine(row_to_dict(row)))


@app.put("/api/routines/{routine_id}")
async def update_routine(routine_id: int, body: RoutineBody, current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT id FROM routines WHERE id = ? AND user_id = ?",
        (routine_id, current_user["user_id"]),
    ) as cur:
        if not await cur.fetchone():
            raise HTTPException(404, "Routine not found")

    await db.execute(
        """UPDATE routines SET title=?, description=?, frequency=?, time=?,
           updated_at=datetime('now') WHERE id=?""",
        (body.title, body.description, body.frequency, body.time, routine_id),
    )
    await db.commit()
    async with db.execute("SELECT * FROM routines WHERE id = ?", (routine_id,)) as cur:
        row = await cur.fetchone()
    return ok(camel_routine(row_to_dict(row)))


@app.delete("/api/routines/{routine_id}")
async def delete_routine(routine_id: int, current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT id FROM routines WHERE id = ? AND user_id = ?",
        (routine_id, current_user["user_id"]),
    ) as cur:
        if not await cur.fetchone():
            raise HTTPException(404, "Routine not found")
    await db.execute("DELETE FROM routines WHERE id = ?", (routine_id,))
    await db.commit()
    return ok(None)


# ── GOALS ────────────────────────────────────────────────────────────────────

class GoalBody(BaseModel):
    title: str
    description: Optional[str] = None
    targetDate: Optional[str] = None
    progress: int = 0
    category: Optional[str] = None


@app.get("/api/goals")
async def get_goals(current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC",
        (current_user["user_id"],),
    ) as cur:
        rows = await cur.fetchall()
    return ok([camel_goal(row_to_dict(r)) for r in rows])


@app.get("/api/goals/{goal_id}")
async def get_goal(goal_id: int, current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT * FROM goals WHERE id = ? AND user_id = ?",
        (goal_id, current_user["user_id"]),
    ) as cur:
        row = await cur.fetchone()
    if not row:
        raise HTTPException(404, "Goal not found")
    return ok(camel_goal(row_to_dict(row)))


@app.post("/api/goals")
async def create_goal(body: GoalBody, current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        """INSERT INTO goals (user_id, title, description, target_date, progress, category)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (current_user["user_id"], body.title, body.description, body.targetDate, body.progress, body.category),
    ) as cur:
        new_id = cur.lastrowid
    await db.commit()
    async with db.execute("SELECT * FROM goals WHERE id = ?", (new_id,)) as cur:
        row = await cur.fetchone()
    return ok(camel_goal(row_to_dict(row)))


@app.put("/api/goals/{goal_id}")
async def update_goal(goal_id: int, body: GoalBody, current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT id FROM goals WHERE id = ? AND user_id = ?",
        (goal_id, current_user["user_id"]),
    ) as cur:
        if not await cur.fetchone():
            raise HTTPException(404, "Goal not found")

    await db.execute(
        """UPDATE goals SET title=?, description=?, target_date=?, progress=?, category=?,
           updated_at=datetime('now') WHERE id=?""",
        (body.title, body.description, body.targetDate, body.progress, body.category, goal_id),
    )
    await db.commit()
    async with db.execute("SELECT * FROM goals WHERE id = ?", (goal_id,)) as cur:
        row = await cur.fetchone()
    return ok(camel_goal(row_to_dict(row)))


@app.patch("/api/goals/{goal_id}/progress")
async def update_goal_progress(goal_id: int, body: dict = Body(...), current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT id FROM goals WHERE id = ? AND user_id = ?",
        (goal_id, current_user["user_id"]),
    ) as cur:
        if not await cur.fetchone():
            raise HTTPException(404, "Goal not found")

    progress = max(0, min(100, int(body.get("progress", 0))))
    await db.execute(
        "UPDATE goals SET progress=?, updated_at=datetime('now') WHERE id=?",
        (progress, goal_id),
    )
    await db.commit()
    async with db.execute("SELECT * FROM goals WHERE id = ?", (goal_id,)) as cur:
        row = await cur.fetchone()
    return ok(camel_goal(row_to_dict(row)))


@app.delete("/api/goals/{goal_id}")
async def delete_goal(goal_id: int, current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT id FROM goals WHERE id = ? AND user_id = ?",
        (goal_id, current_user["user_id"]),
    ) as cur:
        if not await cur.fetchone():
            raise HTTPException(404, "Goal not found")
    await db.execute("DELETE FROM goals WHERE id = ?", (goal_id,))
    await db.commit()
    return ok(None)


# ── TODOS ────────────────────────────────────────────────────────────────────

class TodoBody(BaseModel):
    title: str
    description: Optional[str] = None
    dueDate: Optional[str] = None
    priority: str = "medium"
    category: Optional[str] = None
    completed: bool = False


@app.get("/api/todos")
async def get_todos(current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT * FROM todos WHERE user_id = ? ORDER BY created_at DESC",
        (current_user["user_id"],),
    ) as cur:
        rows = await cur.fetchall()
    return ok([camel_todo(row_to_dict(r)) for r in rows])


@app.get("/api/todos/{todo_id}")
async def get_todo(todo_id: int, current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT * FROM todos WHERE id = ? AND user_id = ?",
        (todo_id, current_user["user_id"]),
    ) as cur:
        row = await cur.fetchone()
    if not row:
        raise HTTPException(404, "Todo not found")
    return ok(camel_todo(row_to_dict(row)))


@app.post("/api/todos")
async def create_todo(body: TodoBody, current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        """INSERT INTO todos (user_id, title, description, due_date, priority, category, completed)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (current_user["user_id"], body.title, body.description, body.dueDate,
         body.priority, body.category, int(body.completed)),
    ) as cur:
        new_id = cur.lastrowid
    await db.commit()
    async with db.execute("SELECT * FROM todos WHERE id = ?", (new_id,)) as cur:
        row = await cur.fetchone()
    return ok(camel_todo(row_to_dict(row)))


@app.put("/api/todos/{todo_id}")
async def update_todo(todo_id: int, body: TodoBody, current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT id FROM todos WHERE id = ? AND user_id = ?",
        (todo_id, current_user["user_id"]),
    ) as cur:
        if not await cur.fetchone():
            raise HTTPException(404, "Todo not found")

    await db.execute(
        """UPDATE todos SET title=?, description=?, due_date=?, priority=?, category=?,
           completed=?, updated_at=datetime('now') WHERE id=?""",
        (body.title, body.description, body.dueDate, body.priority,
         body.category, int(body.completed), todo_id),
    )
    await db.commit()
    async with db.execute("SELECT * FROM todos WHERE id = ?", (todo_id,)) as cur:
        row = await cur.fetchone()
    return ok(camel_todo(row_to_dict(row)))


@app.patch("/api/todos/{todo_id}/toggle")
async def toggle_todo(todo_id: int, current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT completed FROM todos WHERE id = ? AND user_id = ?",
        (todo_id, current_user["user_id"]),
    ) as cur:
        row = await cur.fetchone()
    if not row:
        raise HTTPException(404, "Todo not found")

    new_val = 0 if row["completed"] else 1
    await db.execute(
        "UPDATE todos SET completed=?, updated_at=datetime('now') WHERE id=?",
        (new_val, todo_id),
    )
    await db.commit()
    async with db.execute("SELECT * FROM todos WHERE id = ?", (todo_id,)) as cur:
        row = await cur.fetchone()
    return ok(camel_todo(row_to_dict(row)))


@app.delete("/api/todos/{todo_id}")
async def delete_todo(todo_id: int, current_user=Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        "SELECT id FROM todos WHERE id = ? AND user_id = ?",
        (todo_id, current_user["user_id"]),
    ) as cur:
        if not await cur.fetchone():
            raise HTTPException(404, "Todo not found")
    await db.execute("DELETE FROM todos WHERE id = ?", (todo_id,))
    await db.commit()
    return ok(None)


# ── NOTIFICATIONS (stub) ─────────────────────────────────────────────────────

@app.get("/api/notifications")
async def get_notifications(current_user=Depends(get_current_user)):
    return ok([])


@app.patch("/api/notifications/{nid}/read")
async def mark_notification_read(nid: int, current_user=Depends(get_current_user)):
    return ok(None)


@app.patch("/api/notifications/read-all")
async def mark_all_read(current_user=Depends(get_current_user)):
    return ok(None)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
