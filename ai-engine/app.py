"""
EduPath LK - AI Recommendation Engine
Rule-based weakness detection, priority ranking, quiz performance analysis
(see analysis.py), learning path and study schedule generation. Reads/writes
the same Firestore project as the Node.js API (see ../backend/serviceAccountKey.json).
"""
import os
import re
import uuid
from datetime import datetime, timedelta

import fitz  # PyMuPDF
import nltk
import firebase_admin
from firebase_admin import credentials, firestore
from flask import Flask, request, jsonify
from flask_cors import CORS
from sumy.parsers.plaintext import PlaintextParser
from sumy.nlp.tokenizers import Tokenizer
from sumy.summarizers.text_rank import TextRankSummarizer

from analysis import analyze_attempt


def ensure_language_data():
    """
    The summariser needs NLTK's 'punkt_tab' file to split text into sentences. pip does not
    install it, so it is downloaded here the first time the engine runs on a computer.
    """
    try:
        nltk.data.find("tokenizers/punkt_tab/english/")
    except LookupError:
        if not nltk.download("punkt_tab", quiet=True):
            print("WARNING: could not download punkt_tab. Connect to the internet and restart the AI engine.")


ensure_language_data()

KEY_PATH = os.path.join(os.path.dirname(__file__), "..", "backend", "serviceAccountKey.json")

if not firebase_admin._apps:
    cred = credentials.Certificate(KEY_PATH)
    firebase_admin.initialize_app(cred)

db = firestore.client()
app = Flask(__name__)
CORS(app)

DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]


def severity_for(accuracy: float) -> str:
    if accuracy < 50:
        return "High"
    if accuracy < 75:
        return "Medium"
    return "Low"


def recency_score(last_attempt_days_ago: float) -> float:
    # more recent weakness -> higher urgency (score closer to 1)
    return max(0.0, 1 - min(last_attempt_days_ago, 30) / 30)


def priority_score(accuracy: float, recency: float, exam_weight: float) -> float:
    weakness = (100 - accuracy) / 100  # 0 (strong) .. 1 (very weak)
    # matches the proposal's formula: weakness*0.6 + recency*0.3 + exam-weight*0.1
    return round(weakness * 0.6 + recency * 0.3 + min(exam_weight, 1) * 0.1, 4)


def recommended_hours(severity: str) -> float:
    return {"High": 4, "Medium": 2.5, "Low": 1}[severity]


def clean_text(raw: str) -> str:
    text = re.sub(r"\s+", " ", raw).strip()
    return text


def summarize(text: str, sentence_count: int = 6) -> str:
    if not text.strip():
        return ""
    parser = PlaintextParser.from_string(text, Tokenizer("english"))
    summarizer = TextRankSummarizer()
    sentences = summarizer(parser.document, sentence_count)
    return " ".join(str(s) for s in sentences)


# Old Tamil and Sinhala fonts that are not Unicode: the page looks right, but the text stored
# in the PDF is a jumble of English letters and symbols.
LEGACY_FONTS = re.compile(r"bamini|baamini|kalaham|fmabhaya|fmemanee|fmbindumathi|dl-?manel", re.IGNORECASE)


def is_unreadable(page) -> bool:
    """True when a page's text comes from a non-Unicode font and would give nonsense notes."""
    total = legacy = 0
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            for span in line["spans"]:
                size = len("".join(span["text"].split()))
                total += size
                if LEGACY_FONTS.search(span["font"]):
                    legacy += size
    if total == 0:
        return False
    # Fonts with other names still show up as many accented letters and symbols (English has very few).
    symbols = sum(1 for c in page.get_text() if "\u0080" <= c <= "\u024f")
    return legacy / total > 0.3 or symbols / total > 0.15


def extract_chapter_notes(pdf_bytes: bytes, pages_per_chapter: int = 15, sentence_count: int = 6):
    """
    Splits the PDF into page-range 'chapters', extracts raw text with PyMuPDF,
    and condenses each chapter into a short TextRank summary — real extractive
    summarization, not a fabricated placeholder.
    """
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    chapters = []
    unreadable = {p for p in range(doc.page_count) if is_unreadable(doc[p])}
    for start in range(0, doc.page_count, pages_per_chapter):
        end = min(start + pages_per_chapter, doc.page_count)
        raw_text = "".join(doc[p].get_text() for p in range(start, end) if p not in unreadable)
        text = clean_text(raw_text)
        if len(text) < 200:  # skip near-empty page ranges (covers, blank pages)
            continue
        summary = summarize(text, sentence_count)
        if summary:
            chapters.append({
                "pageRange": f"pp. {start + 1}-{end}",
                "summary": summary,
                "sourceCharCount": len(text),
            })
    doc.close()
    if not chapters and unreadable:
        raise ValueError(
            "The text in this PDF cannot be read because it uses an old (non-Unicode) Tamil or "
            "Sinhala font. Please upload a Unicode PDF or an English book."
        )
    return chapters


@app.get("/health")
def health():
    return jsonify({"status": "ok", "service": "EduPath LK AI Engine"})


def upsert_weakness(user_id, subject_id, topic_id, subtopic_id, accuracy, taken_at=None):
    """
    Saves one sub-topic's latest weakness record. Older results never replace newer
    ones (for example when an earlier quiz is analysed again later).
    """
    taken_at = taken_at or datetime.utcnow().isoformat()

    weaknesses_ref = db.collection("weaknesses")
    existing = (
        weaknesses_ref.where("userId", "==", user_id)
        .where("subtopicId", "==", subtopic_id)
        .limit(1)
        .get()
    )
    if existing and str(existing[0].to_dict().get("lastUpdated", "")) > taken_at:
        return existing[0].to_dict()

    subtopic_doc = db.collection("subtopics").document(subtopic_id).get()
    exam_weight = (subtopic_doc.to_dict() or {}).get("examWeight", 1.0)
    severity = severity_for(accuracy)

    payload = {
        "userId": user_id,
        "subjectId": subject_id,
        "topicId": topic_id,
        "subtopicId": subtopic_id,
        "accuracy": accuracy,
        "severity": severity,
        "priorityScore": priority_score(accuracy, recency_score(0), exam_weight),
        "recommendedHours": recommended_hours(severity),
        "lastUpdated": taken_at,
    }
    if existing:
        weaknesses_ref.document(existing[0].id).set(payload)
    else:
        weaknesses_ref.add(payload)
    return payload


@app.post("/analyze")
def analyze():
    """
    Called by the Node.js API right after a quiz attempt is scored.
    Body: { userId, subjectId, topicId, subtopicId, accuracy }
    Recomputes this subtopic's weakness record, then regenerates the
    user's whole learning path + weekly study schedule from all weaknesses.
    """
    data = request.get_json(force=True)
    user_id = data["userId"]
    weakness = upsert_weakness(
        user_id, data["subjectId"], data["topicId"], data["subtopicId"], float(data["accuracy"])
    )

    path = generate_learning_path(user_id)
    schedule = generate_study_schedule(user_id, path)

    return jsonify({"weakness": weakness, "learningPath": path, "studySchedule": schedule})


@app.post("/analyze-attempt")
def analyze_quiz_attempt():
    """
    Called by the Node.js API after an adaptive quiz is submitted and scored.
    Body: { userId, subjectId, topicId, attemptedAt, results: [...], history: [...] }
    Analyses the answers (see analysis.py), updates the weakness record of every
    sub-topic in the quiz, then rebuilds the learning path and study schedule once.
    """
    data = request.get_json(silent=True) or {}
    try:
        user_id = data["userId"]
        subject_id = data["subjectId"]
        topic_id = data["topicId"]
        result = analyze_attempt(data["results"], data.get("history"))
    except (KeyError, ValueError, TypeError, AttributeError) as e:
        return jsonify({"error": f"Invalid quiz data: {e}"}), 400

    for topic in result["topics"]:
        upsert_weakness(
            user_id, subject_id, topic_id, topic["subtopicId"], topic["accuracy"], data.get("attemptedAt")
        )

    path = generate_learning_path(user_id)
    generate_study_schedule(user_id, path)

    return jsonify({"analysis": result})


def generate_learning_path(user_id: str):
    """Rank all of a student's weak subtopics by priority score, High severity first."""
    snap = (
        db.collection("weaknesses")
        .where("userId", "==", user_id)
        .order_by("priorityScore", direction=firestore.Query.DESCENDING)
        .get()
    )
    items = [{"subtopicId": d.to_dict()["subtopicId"], "priority": i + 1, "status": "pending"}
             for i, d in enumerate(snap)]

    # Firestore doesn't upsert-by-query cleanly; wipe and rewrite this user's path each time.
    old = db.collection("learningPaths").where("userId", "==", user_id).get()
    for d in old:
        d.reference.delete()

    db.collection("learningPaths").add({
        "userId": user_id,
        "generatedAt": datetime.utcnow().isoformat(),
        "items": items,
    })
    return items


def generate_study_schedule(user_id: str, path_items: list):
    """Spread the top weak subtopics across the week, most hours to highest priority."""
    old = db.collection("studySchedule").where("userId", "==", user_id).get()
    for d in old:
        d.reference.delete()

    weaknesses = {
        d.to_dict()["subtopicId"]: d.to_dict()
        for d in db.collection("weaknesses").where("userId", "==", user_id).get()
    }

    week_label = datetime.utcnow().strftime("%G-W%V")
    days_plan = []
    top_items = path_items[:7]  # at most one focus subtopic per day
    for i, day in enumerate(DAYS):
        if i < len(top_items):
            subtopic_id = top_items[i]["subtopicId"]
            hours = weaknesses.get(subtopic_id, {}).get("recommendedHours", 1)
        else:
            subtopic_id, hours = None, 0
        days_plan.append({"day": day, "subtopicId": subtopic_id, "hours": hours, "completed": False})

    db.collection("studySchedule").add({"userId": user_id, "week": week_label, "days": days_plan})
    return days_plan


@app.post("/extract-notes")
def extract_notes():
    """
    Book-to-notes pipeline: PyMuPDF extracts real text from the uploaded PDF,
    sumy's TextRank condenses each chapter into a summary. Called by the Node
    API's /admin/books/upload route, which forwards the uploaded file here.
    Body (multipart/form-data): file, subjectId, topicId, subtopicId, addedBy, bookTitle
    """
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
    file = request.files["file"]
    if not file.filename.lower().endswith(".pdf"):
        return jsonify({"error": "Only PDF files are supported"}), 400

    subject_id = request.form.get("subjectId")
    topic_id = request.form.get("topicId") or None
    subtopic_id = request.form.get("subtopicId") or None
    added_by = request.form.get("addedBy")
    book_title = request.form.get("bookTitle") or file.filename

    if not subject_id or not added_by:
        return jsonify({"error": "subjectId and addedBy are required"}), 400

    pdf_bytes = file.read()
    try:
        chapters = extract_chapter_notes(pdf_bytes)
    except Exception as e:
        return jsonify({"error": f"Failed to process PDF: {e}"}), 422

    if not chapters:
        return jsonify({"error": "No extractable text found in this PDF (it may be scanned images without OCR)"}), 422

    batch = db.batch()
    created = []
    for i, chapter in enumerate(chapters, start=1):
        ref = db.collection("resources").document()
        payload = {
            "subjectId": subject_id,
            "topicId": topic_id,
            "subtopicId": subtopic_id,
            "title": f"{book_title} — Section {i} ({chapter['pageRange']})",
            "type": "notes",
            "language": "en",
            "url": None,
            "source": "ai_generated",
            "status": "pending",
            "addedBy": added_by,
            "createdAt": datetime.utcnow().isoformat(),
            "content": chapter["summary"],
        }
        batch.set(ref, payload)
        created.append({"id": ref.id, **payload})
    batch.commit()

    return jsonify({"bookTitle": book_title, "chaptersFound": len(chapters), "resources": created})


# A Firestore document holds at most 1 MB; this keeps Sinhala/Tamil text (3 bytes a letter) within it.
MAX_SYLLABUS_CHARS = 200_000


def syllabus_text(pdf_bytes: bytes):
    """The full text of a PDF (not a summary), with extra spaces and blank lines removed."""
    with fitz.open(stream=pdf_bytes, filetype="pdf") as doc:
        pages = doc.page_count
        raw = "\n\n".join(doc[p].get_text() for p in range(pages))
    text = re.sub(r"[ \t]+", " ", raw)
    return re.sub(r"\n\s*\n+", "\n\n", text).strip(), pages


@app.post("/extract-text")
def extract_text():
    """
    Reads a syllabus PDF so the admin's AI-drafted questions can be based on it.
    Nothing is saved here: the Node API stores the returned text.
    """
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
    file = request.files["file"]
    if not file.filename.lower().endswith(".pdf"):
        return jsonify({"error": "Only PDF files are supported"}), 400
    try:
        text, pages = syllabus_text(file.read())
    except Exception as e:
        return jsonify({"error": f"Failed to read the PDF: {e}"}), 422
    if len(text) < 100:
        return jsonify({"error": "No readable text was found in this PDF. It may be a scanned copy."}), 422
    return jsonify({
        "text": text[:MAX_SYLLABUS_CHARS],
        "pages": pages,
        "chars": len(text),
        "truncated": len(text) > MAX_SYLLABUS_CHARS,
    })


@app.get("/learning-path/<user_id>")
def get_learning_path(user_id):
    snap = db.collection("learningPaths").where("userId", "==", user_id).limit(1).get()
    if not snap:
        return jsonify({"items": []})
    return jsonify(snap[0].to_dict())


@app.get("/study-schedule/<user_id>")
def get_study_schedule(user_id):
    snap = db.collection("studySchedule").where("userId", "==", user_id).limit(1).get()
    if not snap:
        return jsonify({"days": []})
    return jsonify(snap[0].to_dict())


if __name__ == "__main__":
    app.run(port=5001, debug=True)
