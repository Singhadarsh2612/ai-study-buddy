from langgraph.graph import StateGraph, START, END
from typing import TypedDict, Annotated
from langchain_core.messages import BaseMessage, HumanMessage, SystemMessage
from langchain_groq import ChatGroq
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode, tools_condition
from langchain_core.tools import tool
from tavily import TavilyClient
from email.message import EmailMessage
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from dotenv import load_dotenv
import base64, datetime, os, requests, sqlite3

load_dotenv()

SCOPES = [
    'https://www.googleapis.com/auth/calendar.events',
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/gmail.readonly'
]

SYSTEM_PROMPT = """You are a helpful AI assistant with access to Gmail and Google Calendar.

IMPORTANT RULES FOR SENDING EMAILS:
1. When a user asks to send an email, DO NOT call the send_email tool immediately.
2. First, compose a draft and show it to the user in this exact format:

---
📧 EMAIL DRAFT
To: [recipient]
Subject: [subject]
Body:
[email body]
---

Then ask: "Would you like me to send this, or would you like to make any changes?"

3. Only call the send_email tool when the user explicitly confirms with words like 
   "yes", "send it", "looks good", "go ahead", "confirm", etc.
4. If the user requests changes, update the draft and show it again before sending.
5. NEVER send an email that was already sent in the conversation history.
6. After sending an email, NEVER show the raw message ID or technical details.
   Instead respond with something natural like:
   "✅ Done! Your email has been sent to [recipient]."
7. Always write email bodies with proper paragraphs and spacing. 
   Never use \\n as literal text — use real line breaks.

For all other tasks (calendar, search, stocks), execute them directly.
"""

llm = ChatGroq(model="llama-3.1-8b-instant")

# ── Tools ─────────────────────────────────────────────────────────────────────

client = TavilyClient(api_key=os.getenv("TAVILY_API_KEY"))

@tool
def web_search(query: str) -> dict:
    """Search the web and return structured answer."""
    try:
        response = client.search(query=query, search_depth="advanced", max_results=5)
        contents = []
        sources = []
        for result in response["results"]:
            if result.get("content"):
                contents.append(result["content"])
            if result.get("url"):
                sources.append(result["url"])
        combined_content = "\n\n".join(contents)
        return {
            "query": query,
            "answer": contents[0] if contents else "No result found",
            "sources": sources[:3],
            "raw_content": combined_content[:2000]
        }
    except Exception as e:
        return {"error": str(e)}

@tool
def get_stock_price(symbol: str) -> dict:
    """Fetch latest stock price for a given symbol (e.g. AAPL, TSLA)."""
    try:
        url = f"https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol={symbol}&apikey=M8N5EM4V1SA0LIGP"
        data = requests.get(url).json()
        quote = data.get("Global Quote", {})
        if not quote:
            return {"error": "No data found for this symbol"}
        return {
            "symbol": quote.get("01. symbol"),
            "price": float(quote.get("05. price", 0)),
            "change_percent": quote.get("10. change percent")
        }
    except Exception as e:
        return {"error": str(e)}

def get_calendar_service():
    creds = None
    if os.path.exists('token.json'):
        creds = Credentials.from_authorized_user_file('token.json', SCOPES)
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            flow = InstalledAppFlow.from_client_secrets_file('credentials.json', SCOPES)
            creds = flow.run_local_server(port=0)
        with open('token.json', 'w') as token:
            token.write(creds.to_json())
    return build('calendar', 'v3', credentials=creds)

@tool
def create_calendar_event(title: str, start_time: str, end_time: str = None, description: str = "") -> str:
    """
    Create a Google Calendar event.
    - title: The name of the event.
    - start_time: ISO string (e.g., '2026-02-15T17:00:00').
    - end_time: ISO string. If you don't know the end time, ALWAYS use an empty string "" instead of null.
    """
    try:
        service = get_calendar_service()
        if not end_time or end_time == start_time:
            dt = datetime.datetime.fromisoformat(start_time)
            end_time = (dt + datetime.timedelta(hours=1)).isoformat()
        event = {
            'summary': title,
            'description': description,
            'start': {'dateTime': start_time, 'timeZone': 'Asia/Kolkata'},
            'end': {'dateTime': end_time, 'timeZone': 'Asia/Kolkata'},
        }
        event_result = service.events().insert(calendarId='primary', body=event).execute()
        return f"SUCCESS: Event '{title}' created. Link: {event_result.get('htmlLink')}"
    except Exception as e:
        return f"ERROR: {str(e)}"

def get_gmail_service():
    creds = None
    if os.path.exists('token.json'):
        creds = Credentials.from_authorized_user_file('token.json', SCOPES)
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            flow = InstalledAppFlow.from_client_secrets_file('credentials.json', SCOPES)
            creds = flow.run_local_server(port=0)
        with open('token.json', 'w') as token:
            token.write(creds.to_json())
    return build('gmail', 'v1', credentials=creds)

@tool
def send_email(recipient: str, subject: str, body: str) -> str:
    """
    Send an email to a specific recipient.
    - recipient: The email address of the receiver.
    - subject: The subject line of the email.
    - body: The main content of the email.
    """
    try:
        service = get_gmail_service()

        def to_html(text):
            text = text.replace('\\n', '\n').replace('\\t', '\t')
            paragraphs = text.strip().split('\n\n')
            html_paragraphs = []
            for para in paragraphs:
                lines = para.strip().split('\n')
                html_paragraphs.append('<br>'.join(lines))
            return '<p>' + '</p><p>'.join(html_paragraphs) + '</p>'

        html_body = f"""
        <html>
          <body style="font-family: Arial, sans-serif; font-size: 15px; color: #111; line-height: 1.6;">
            {to_html(body)}
          </body>
        </html>
        """

        message = EmailMessage()
        message['To'] = recipient
        message['From'] = 'me'
        message['Subject'] = subject
        message.set_content("Please enable HTML to view this email.")
        message.add_alternative(html_body, subtype='html')

        encoded_message = base64.urlsafe_b64encode(message.as_bytes()).decode()
        service.users().messages().send(userId="me", body={'raw': encoded_message}).execute()
        return f"EMAIL_SENT_SUCCESSFULLY to {recipient}"
    except Exception as e:
        return f"ERROR: Failed to send email. {str(e)}"

@tool
def list_and_read_emails(count: int = 5, sender: str = None) -> str:
    """Fetch recent emails. Use this to find interview dates and sender details."""
    try:
        service = get_gmail_service()
        query = f"from:{sender}" if sender else ""
        results = service.users().messages().list(userId='me', labelIds=['INBOX'], maxResults=count, q=query).execute()
        messages = results.get('messages', [])
        if not messages:
            return "No emails found."
        formatted_output = "--- EMAIL LIST START ---\n"
        for msg in messages:
            m = service.users().messages().get(userId='me', id=msg['id']).execute()
            headers = m.get('payload', {}).get('headers', [])
            subject = next((h['value'] for h in headers if h['name'] == 'Subject'), "No Subject")
            from_email = next((h['value'] for h in headers if h['name'] == 'From'), "Unknown")
            formatted_output += (
                f"SOURCE_EMAIL: [{from_email}]\n"
                f"THREAD_ID: [{msg['threadId']}]\n"
                f"MESSAGE_ID: [{msg['id']}]\n"
                f"CONTENT: {m.get('snippet', '')}\n"
                "---------------------------\n"
            )
        formatted_output += "--- EMAIL LIST END ---"
        return formatted_output
    except Exception as e:
        return f"ERROR: {str(e)}"

# ── Graph ─────────────────────────────────────────────────────────────────────

tools = [get_stock_price, web_search, create_calendar_event, send_email, list_and_read_emails]
llm_with_tools = llm.bind_tools(tools)

class ChatState(TypedDict):
    messages: Annotated[list[BaseMessage], add_messages]

def chat_node(state: ChatState):
    now = datetime.datetime.now()
    clock_context = f"Current Date: {now.strftime('%Y-%m-%d')}. Current Day: {now.strftime('%A')}."
    messages = state['messages']
    response = llm_with_tools.invoke(
        [SystemMessage(content=SYSTEM_PROMPT), HumanMessage(content=clock_context)]
        + messages
    )
    return {"messages": [response]}

tool_node = ToolNode(tools)

graph = StateGraph(ChatState)
graph.add_node("chat_node", chat_node)
graph.add_node("tools", tool_node)
graph.add_edge(START, "chat_node")
graph.add_conditional_edges("chat_node", tools_condition)
graph.add_edge("tools", "chat_node")

# ── Checkpointer ──────────────────────────────────────────────────────────────

conn = sqlite3.connect(database='chatbot.db', check_same_thread=False)
checkpointer = SqliteSaver(conn=conn)
chatbot = graph.compile(checkpointer=checkpointer)

# ── Thread utility ────────────────────────────────────────────────────────────

def retrieve_all_threads():
    uniq_threads = set()
    for checkpoint in checkpointer.list(None):
        uniq_threads.add(checkpoint.config['configurable']['thread_id'])
    return list(uniq_threads)