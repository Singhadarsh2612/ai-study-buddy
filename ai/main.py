# ai/main.py
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import uuid

from langgraph_db_backend import chatbot, retrieve_all_threads  # your friend's file
from langchain_core.messages import HumanMessage, AIMessage

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5001", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class PromptRequest(BaseModel):
    prompt: str
    thread_id: Optional[str] = None  # None = start a new conversation

# ── Chat ──────────────────────────────────────────────────────────────────────

@app.post("/process")
def process(body: PromptRequest):
    if not body.prompt.strip():
        raise HTTPException(status_code=400, detail="Prompt cannot be empty")

    # Use existing thread or create a new one
    thread_id = body.thread_id or str(uuid.uuid4())
    config = {"configurable": {"thread_id": thread_id}}

    # SQLite checkpointer automatically loads past messages for this thread —
    # no need to manually pass history anymore
    output = chatbot.invoke(
        {"messages": [HumanMessage(content=body.prompt)]},
        config=config
    )
    response = output["messages"][-1].content

    return {
        "response": response,
        "thread_id": thread_id  # returned so React can store it for future messages
    }

# ── Threads ───────────────────────────────────────────────────────────────────

@app.get("/threads")
def get_threads():
    """Return all past conversation thread IDs."""
    threads = retrieve_all_threads()
    return {"threads": threads}

@app.get("/threads/{thread_id}")
def get_thread_history(thread_id: str):
    """Return full message history for a given thread."""
    state = chatbot.get_state(config={"configurable": {"thread_id": thread_id}})
    messages = state.values.get("messages", [])

    history = []
    for msg in messages:
        if isinstance(msg, HumanMessage):
            history.append({"role": "user", "content": msg.content})
        elif isinstance(msg, AIMessage):
            history.append({"role": "assistant", "content": msg.content})

    return {"thread_id": thread_id, "messages": history}

@app.delete("/threads/{thread_id}")
def delete_thread(thread_id: str):
    """Clear all messages in a thread."""
    try:
        config = {"configurable": {"thread_id": thread_id}}
        chatbot.update_state(config, {"messages": []})
        return {"deleted": thread_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ── Health ────────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok"}