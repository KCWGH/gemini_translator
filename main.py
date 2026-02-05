import os
import json
import logging
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel
from google import genai
from dotenv import load_dotenv

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Environment & Config
load_dotenv()
API_KEY = os.getenv("GEMINI_API_KEY")
if not API_KEY:
    raise ValueError("GEMINI_API_KEY missing from environment")

MODEL_ID = "gemini-2.5-flash"
client = genai.Client(api_key=API_KEY)

# Refined System Instruction
SYSTEM_INSTRUCTION = """
Professional KR-UK translator.
Rules:
1. JSON output: {"translated_text": "main result", "verification_text": "English verification"}.
2. KO->UK: Male speaker to Female listener grammar.
3. UK->KO: Polite Korean (해요체).
4. Concise, natural, and expressive.
"""

app = FastAPI()

# Mount static and templates
app.mount("/static", StaticFiles(directory="/home/cwkim/gemini_translator/static"), name="static")
templates = Jinja2Templates(directory="/home/cwkim/gemini_translator/templates")

class TranslationRequest(BaseModel):
    text: str
    source_lang: str
    target_lang: str

@app.get("/", response_class=HTMLResponse)
async def index(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})

@app.post("/translate")
async def translate(request: TranslationRequest):
    try:
        direction = f"{request.source_lang.upper()} to {request.target_lang.upper()}"
        user_prompt = f"Direction: {direction}\nSource: {request.text}"

        # Use async (aio) client for truly non-blocking I/O
        response = await client.aio.models.generate_content(
            model=MODEL_ID,
            contents=user_prompt,
            config={
                "system_instruction": SYSTEM_INSTRUCTION,
                "response_mime_type": "application/json",
                "temperature": 0.0,
            }
        )
        
        return json.loads(response.text)
        
    except Exception as e:
        logger.error(f"Translation failed: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8013)
