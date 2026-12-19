"""EduPath LK - AI Engine test cases AI1 to AI10.

Runs the REAL AI engine code (ai-engine/analysis.py and ai-engine/app.py).
The database is a small in-memory copy, so the real Firestore is never read or changed.

Usage (PowerShell, in this folder):
    python run_ai_tests.py            run all ten test cases
    python run_ai_tests.py AI3        run one test case
Optional: set AI_ENGINE_FOLDER if the ai-engine folder is somewhere else.
"""
import io
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.environ.get("AI_ENGINE_FOLDER", os.path.join(HERE, ".."))
ENGINE = os.path.abspath(ENGINE)
sys.path.insert(0, HERE)
os.environ["PYTHONDONTWRITEBYTECODE"] = "1"
sys.dont_write_bytecode = True

from fake_fs import FakeDB, load_app  # noqa: E402

DB = FakeDB()
APP = load_app(DB, ENGINE)
import analysis  # noqa: E402  (the real analysis module)

CLIENT = APP.app.test_client()
RESULTS = {}
LINES = []


def out(kind, text=""):
    LINES.append((kind, text))
    print(f"{kind:5} {text}")


class Test:
    def __init__(self, test_id, name):
        self.id, self.name, self.checks = test_id, name, []
        out("TEST", f"{test_id} - {name}")

    def check(self, description, ok):
        self.checks.append((description, bool(ok)))
        out("PASS" if ok else "FAIL", description)

    def finish(self):
        RESULTS[self.id] = {"name": self.name, "passed": all(ok for _, ok in self.checks), "checks": self.checks}
        out("DONE", f"{self.id}: {'PASSED' if RESULTS[self.id]['passed'] else 'FAILED'} ({sum(ok for _, ok in self.checks)}/{len(self.checks)} checks)")


def r(sub, diff, answered, correct, concept=None, name=None, skill="recall"):
    return {"subtopicId": sub, "subtopicName": name or sub, "difficulty": diff, "answered": answered,
            "correct": correct, "concept": concept, "skill": skill}


# ---------------------------------------------------------------- AI1
def ai1():
    t = Test("AI1", "Flask AI Engine Health Check")
    import urllib.request
    live = None
    try:
        with urllib.request.urlopen("http://127.0.0.1:5001/health", timeout=3) as resp:
            live = (resp.status, json.loads(resp.read()))
        out("IN", "GET http://127.0.0.1:5001/health  (the AI engine that is running on this computer)")
        out("OUT", f"HTTP {live[0]}  {json.dumps(live[1])}")
        t.check("running AI engine answers with HTTP 200", live[0] == 200)
        t.check("response contains status = ok", live[1].get("status") == "ok")
        t.check("response contains service = EduPath LK AI Engine", live[1].get("service") == "EduPath LK AI Engine")
    except Exception as err:
        out("NOTE", f"The running AI engine on port 5001 was not reachable ({type(err).__name__}); using the test client instead.")
    resp = CLIENT.get("/health")
    out("IN", "GET /health  (Flask test client, same code)")
    out("OUT", f"HTTP {resp.status_code}  {json.dumps(resp.get_json())}")
    t.check("Flask app returns HTTP 200", resp.status_code == 200)
    t.check("status is ok and service is EduPath LK AI Engine", resp.get_json() == {"status": "ok", "service": "EduPath LK AI Engine"})
    t.finish()


# ---------------------------------------------------------------- AI2
def ai2():
    t = Test("AI2", "Quiz Data Validation")
    good = [r("sub1", "medium", True, True), r("sub1", "hard", True, False)]
    out("IN", "valid results: 2 records (medium correct, hard wrong), each with subtopicId, difficulty, answered, correct")
    try:
        analysis.validate(good)
        accepted = True
    except ValueError as err:
        accepted = False
    out("OUT", "valid data -> accepted" if accepted else "valid data -> rejected")
    t.check("valid quiz results are accepted", accepted)

    cases = [
        ("empty list", []),
        ("missing subtopicId", [{"difficulty": "medium", "answered": True, "correct": True}]),
        ("missing difficulty", [{"subtopicId": "s1", "answered": True, "correct": True}]),
        ("unsupported difficulty 'easy'", [r("s1", "easy", True, True)]),
        ("missing answered/correct", [{"subtopicId": "s1", "difficulty": "hard"}]),
        ("answered given as text 'yes'", [r("s1", "hard", "yes", True)]),
    ]
    for label, data in cases:
        try:
            analysis.validate(data)
            message, rejected = "accepted (wrong)", False
        except ValueError as err:
            message, rejected = f"rejected: {err}", True
        out("OUT", f"{label:32} -> {message}")
        t.check(f"{label} is rejected with a validation error", rejected)

    resp = CLIENT.post("/analyze-attempt", json={"userId": "u1", "subjectId": "s", "topicId": "t", "results": []})
    out("IN", "POST /analyze-attempt with results = []")
    out("OUT", f"HTTP {resp.status_code}  {json.dumps(resp.get_json())}")
    t.check("the API answers an empty result list with HTTP 400", resp.status_code == 400)
    t.finish()


# ---------------------------------------------------------------- AI3
def ai3():
    t = Test("AI3", "Weighted Quiz Score Calculation")
    results = [
        r("sub1", "medium", True, True), r("sub1", "medium", True, True), r("sub1", "medium", True, False),
        r("sub1", "hard", True, True), r("sub1", "hard", True, False),
    ]
    out("IN", "3 medium questions (2 correct, 1 wrong) and 2 hard questions (1 correct, 1 wrong)")
    out("IN", "hand calculation: earned = 2 x 1 + 1 x 2 = 4 points; possible = 3 x 1 + 2 x 2 = 7 points; 4 / 7 = 57%")
    a = analysis.analyze_attempt(results)
    out("OUT", f"points earned = {a['points']['earned']}, possible = {a['points']['possible']}, overall score = {a['metrics']['overall']}%")
    out("OUT", f"medium correct = {a['levels']['medium']['correct']}/{a['levels']['medium']['total']}, hard correct = {a['levels']['hard']['correct']}/{a['levels']['hard']['total']}")
    t.check("a correct medium question is worth 1 point", analysis.POINTS["medium"] == 1)
    t.check("a correct hard question is worth 2 points", analysis.POINTS["hard"] == 2)
    t.check("points earned = 4", a["points"]["earned"] == 4)
    t.check("points possible = 7", a["points"]["possible"] == 7)
    t.check("overall weighted score = 57%", a["metrics"]["overall"] == 57)
    t.finish()


# ---------------------------------------------------------------- AI4
def ai4():
    t = Test("AI4", "Historical Mastery Estimation")
    current = [r("sub1", "medium", True, True), r("sub1", "hard", True, False)]
    previous = [r("sub1", "medium", True, False), r("sub1", "hard", True, True)]
    history = [{"attemptedAt": "2026-12-01T10:00:00", "results": previous}]
    out("IN", "current quiz: medium correct, hard wrong.  previous quiz: medium wrong, hard correct")
    out("IN", "hand calculation (recency 0.7 for the older quiz; start value = 2 answers at 50%):")
    out("IN", "  weights: start 2.0 | current medium 1.0, hard 2.0 | previous medium 0.7, hard 1.4  -> total 7.1")
    out("IN", "  correct: start 1.0 + current medium 1.0 + previous hard 1.4 = 3.4  -> 3.4 / 7.1 = 47.9%, shown as 48")
    a = analysis.analyze_attempt(current, history)
    topic = a["topics"][0]
    only_current = analysis.mastery_estimate([current])
    out("OUT", f"mastery with the older quiz counted (x0.7) = {topic['mastery']}%, quizzes counted = {topic['quizzesCounted']}")
    out("OUT", f"mastery of the current quiz alone        = {only_current}%")
    t.check("recency factor is 0.7 for each older quiz", analysis.RECENCY == 0.7)
    t.check("mastery with history = 48% (matches the hand calculation)", topic["mastery"] == 48)
    t.check("two quizzes were counted", topic["quizzesCounted"] == 2)
    t.check("history changes the result (current quiz alone gives a different value)", only_current != topic["mastery"])
    # the engine takes the quizzes newest first; both cases use 3 answers per quiz
    new_good = analysis.mastery_estimate([[r("s", "medium", True, True)] * 3, [r("s", "medium", True, False)] * 3])
    new_bad = analysis.mastery_estimate([[r("s", "medium", True, False)] * 3, [r("s", "medium", True, True)] * 3])
    out("OUT", f"new quiz all correct, old quiz all wrong = {new_good}%   new quiz all wrong, old quiz all correct = {new_bad}%")
    t.check("newer answers count more than older answers", new_good > new_bad)
    t.finish()


# ---------------------------------------------------------------- AI5
def ai5():
    t = Test("AI5", "Learning Weakness Identification")
    results = [
        r("eco", "medium", True, False, "Food chains", "Ecosystems"),
        r("eco", "hard", False, False, "Food chains", "Ecosystems"),          # skipped
        r("eco", "hard", True, False, "Biomagnification", "Ecosystems"),
        r("eco", "medium", True, True, "Habitats", "Ecosystems"),
        r("cell", "medium", True, False, "Mitochondria", "Cell Structure"),
        r("cell", "hard", True, True, "Cell wall", "Cell Structure"),
    ]
    out("IN", "6 answers: 1 skipped, 3 wrong, 2 correct, in two sub-topics (Ecosystems, Cell Structure)")
    gaps = analysis.knowledge_gaps(results)
    for g in gaps:
        out("OUT", f"{g['subtopicName']:15} | {g['concept']:17} | missed {g['missed']} | hard missed {g['hardMissed']}")
    t.check("only wrong or skipped answers create gaps (3 concepts, correct ones ignored)", len(gaps) == 3)
    t.check("a skipped answer counts as missed", gaps[0]["concept"] == "Food chains" and gaps[0]["missed"] == 2)
    t.check("most missed concept is first (Food chains, 2 missed, 1 hard)", (gaps[0]["missed"], gaps[0]["hardMissed"]) == (2, 1))
    t.check("equal misses: the one with a hard miss comes first (Biomagnification before Mitochondria)",
            [g["concept"] for g in gaps] == ["Food chains", "Biomagnification", "Mitochondria"])
    t.check("each gap keeps its sub-topic name", {g["subtopicName"] for g in gaps} == {"Ecosystems", "Cell Structure"})
    t.finish()


# ---------------------------------------------------------------- AI6
def ai6():
    t = Test("AI6", "Weakness Severity and Priority Calculation")
    out("IN", "formula: (weakness x 0.6) + (recency x 0.3) + (exam weight x 0.1), weakness = (100 - accuracy) / 100")
    rows = [
        # accuracy, days since quiz, exam weight, hand-calculated recency, hand-calculated priority, severity
        (30, 0, 1.0, 1.0, 0.82, "High"),     # 0.7 x 0.6 + 1.0 x 0.3 + 1.0 x 0.1
        (49, 0, 1.0, 1.0, 0.706, "High"),
        (50, 15, 0.8, 0.5, 0.53, "Medium"),  # 0.5 x 0.6 + 0.5 x 0.3 + 0.8 x 0.1 = 0.30 + 0.15 + 0.08
        (74, 30, 1.0, 0.0, 0.256, "Medium"),
        (75, 0, 0.5, 1.0, 0.50, "Low"),      # 0.25 x 0.6 + 0.3 + 0.05 = 0.15 + 0.30 + 0.05
        (90, 30, 0.5, 0.0, 0.11, "Low"),     # 0.1 x 0.6 + 0 + 0.05
    ]
    for accuracy, days, weight, recency_hand, priority_hand, severity_hand in rows:
        severity = APP.severity_for(accuracy)
        recency = APP.recency_score(days)
        priority = APP.priority_score(accuracy, recency, weight)
        out("OUT", f"accuracy {accuracy:3}% | {days:2} days | exam weight {weight} -> {severity:6} recency {recency:.2f} priority {priority}")
        t.check(f"accuracy {accuracy}% is {severity_hand}", severity == severity_hand)
        t.check(f"accuracy {accuracy}%, {days} days, weight {weight}: recency {recency_hand} and priority {priority_hand}",
                abs(recency - recency_hand) < 1e-9 and abs(priority - priority_hand) < 1e-6)
    t.check("exam weight above 1 is limited to 1", APP.priority_score(60, 0.5, 5) == APP.priority_score(60, 0.5, 1))
    t.finish()


# ---------------------------------------------------------------- AI7
def ai7():
    t = Test("AI7", "Recommended Study Hours Calculation")
    out("IN", "severity values: High, Medium, Low")
    values = {s: APP.recommended_hours(s) for s in ("High", "Medium", "Low")}
    for s, h in values.items():
        out("OUT", f"recommended_hours('{s}') = {h}")
    t.check("High severity -> 4 hours", values["High"] == 4)
    t.check("Medium severity -> 2.5 hours", values["Medium"] == 2.5)
    t.check("Low severity -> 1 hour", values["Low"] == 1)
    t.finish()


def seed_weaknesses(user, scores):
    """scores: [(subtopicId, accuracy, priorityScore)] saved as weakness records."""
    for sub, accuracy, priority in scores:
        severity = APP.severity_for(accuracy)
        DB.collection("weaknesses").add({
            "userId": user, "subjectId": "subj", "topicId": "top", "subtopicId": sub, "accuracy": accuracy,
            "severity": severity, "priorityScore": priority, "recommendedHours": APP.recommended_hours(severity),
            "lastUpdated": "2026-12-05T10:00:00",
        })


# ---------------------------------------------------------------- AI8
def ai8():
    t = Test("AI8", "Personalized Learning Path Generation")
    seed_weaknesses("student-1", [("sub-A", 35, 0.55), ("sub-B", 20, 0.90), ("sub-C", 60, 0.40), ("sub-D", 45, 0.70)])
    seed_weaknesses("student-2", [("other", 10, 0.99)])
    out("IN", "student-1 weaknesses (priorityScore): sub-A 0.55, sub-B 0.90, sub-C 0.40, sub-D 0.70;  student-2 has 1 record")
    items = APP.generate_learning_path("student-1")
    for i in items:
        out("OUT", f"priority {i['priority']}  {i['subtopicId']}  status {i['status']}")
    t.check("sub-topics are in descending priority order (B, D, A, C)", [i["subtopicId"] for i in items] == ["sub-B", "sub-D", "sub-A", "sub-C"])
    t.check("priority numbers are 1, 2, 3, 4", [i["priority"] for i in items] == [1, 2, 3, 4])
    t.check("every status starts as pending", {i["status"] for i in items} == {"pending"})
    t.check("another student's weakness is not used", all(i["subtopicId"] != "other" for i in items))
    stored = [d for d in DB.rows("learningPaths") if d["userId"] == "student-1"]
    out("OUT", f"learningPaths collection: {len(stored)} document for student-1, {len(stored[0]['items'])} items, generatedAt {stored[0]['generatedAt'][:19]}")
    t.check("the path is stored in the learningPaths collection (one document)", len(stored) == 1 and len(stored[0]["items"]) == 4)
    again = APP.generate_learning_path("student-1")
    t.check("generating again replaces the old path (still one document)", len([d for d in DB.rows("learningPaths") if d["userId"] == "student-1"]) == 1 and again == items)
    resp = CLIENT.get("/learning-path/student-1")
    t.check("GET /learning-path/student-1 returns the stored path", resp.status_code == 200 and len(resp.get_json()["items"]) == 4)
    t.finish()


# ---------------------------------------------------------------- AI9
def ai9():
    t = Test("AI9", "Personalized Study Schedule Generation")
    path = APP.generate_learning_path("student-1")
    out("IN", "learning path of student-1 with 4 priority-ordered sub-topics (B, D, A, C) and their recommended hours")
    days = APP.generate_study_schedule("student-1", path)
    for d in days:
        out("OUT", f"{d['day']}  subtopic {str(d['subtopicId']):6}  hours {d['hours']}  completed {d['completed']}")
    t.check("seven entries from Monday to Sunday", [d["day"] for d in days] == ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
    t.check("the 4 sub-topics are assigned in priority order", [d["subtopicId"] for d in days[:4]] == ["sub-B", "sub-D", "sub-A", "sub-C"])
    t.check("hours follow the severity (4, 4, 4, 2.5)", [d["hours"] for d in days[:4]] == [4, 4, 4, 2.5])
    t.check("days without a sub-topic have zero hours", all(d["subtopicId"] is None and d["hours"] == 0 for d in days[4:]))
    stored = [d for d in DB.rows("studySchedule") if d["userId"] == "student-1"]
    t.check("the schedule is stored in the studySchedule collection (one document)", len(stored) == 1 and len(stored[0]["days"]) == 7)

    seed_weaknesses("student-3", [(f"s{i}", 30 + i, round(0.9 - i * 0.05, 2)) for i in range(9)])
    long_path = APP.generate_learning_path("student-3")
    long_days = APP.generate_study_schedule("student-3", long_path)
    out("IN", "second case: student-3 with 9 weak sub-topics")
    out("OUT", f"path items = {len(long_path)}, scheduled days with a sub-topic = {sum(1 for d in long_days if d['subtopicId'])}")
    t.check("with 9 weak sub-topics only the top 7 are scheduled", sum(1 for d in long_days if d["subtopicId"]) == 7 and len(long_days) == 7)
    t.finish()


# ---------------------------------------------------------------- AI10
FACTS = [
    ("Photosynthesis", "is the process by which green plants make glucose from carbon dioxide and water using light energy"),
    ("Chlorophyll", "is the green pigment in chloroplasts that absorbs light from the sun"),
    ("Stomata", "are tiny openings in the leaf that let carbon dioxide enter and oxygen leave"),
    ("The xylem", "carries water and minerals from the roots up to the leaves"),
    ("The phloem", "carries sugars made in the leaves to the other parts of the plant"),
    ("Respiration", "releases energy from glucose in every living cell"),
    ("The nucleus", "controls the activities of the cell and holds the genetic material"),
    ("Mitochondria", "are the parts of the cell where most of the energy is released"),
    ("The cell wall", "gives a plant cell its fixed shape and extra support"),
    ("The cell membrane", "controls which substances enter and leave the cell"),
    ("Ribosomes", "make the proteins that a cell needs for growth and repair"),
    ("Vacuoles", "store water and dissolved substances inside plant cells"),
    ("A food chain", "shows how energy passes from one living thing to the next"),
    ("Producers", "are green plants that make their own food at the start of a food chain"),
    ("Consumers", "get their energy by eating plants or other animals"),
    ("Decomposers", "break down dead organisms and return nutrients to the soil"),
    ("A habitat", "is the place where an organism lives and finds food and shelter"),
    ("Pollution", "can damage habitats and reduce the number of species in an area"),
    ("Deforestation", "removes the homes of many animals and increases soil erosion"),
    ("Conservation", "means protecting forests, water and wildlife for future generations"),
    ("Diffusion", "is the movement of particles from a place of high concentration to low concentration"),
    ("Osmosis", "is the movement of water through a partially permeable membrane"),
    ("Enzymes", "are proteins that speed up chemical reactions in living things"),
    ("The heart", "pumps blood around the body through arteries, veins and capillaries"),
    ("Red blood cells", "carry oxygen from the lungs to all the tissues"),
    ("White blood cells", "help the body to fight germs that cause disease"),
    ("The lungs", "take in oxygen and remove carbon dioxide during breathing"),
    ("The kidneys", "filter waste substances from the blood to make urine"),
    ("Vaccination", "prepares the body to defend itself against a particular disease"),
    ("A balanced diet", "contains carbohydrates, proteins, fats, vitamins, minerals and water"),
    ("Vitamin C", "helps to prevent scurvy and is found in fresh fruits"),
    ("Calcium", "is needed for strong bones and teeth"),
    ("Pollination", "is the transfer of pollen from an anther to a stigma"),
    ("Germination", "is the growth of a seed into a young plant when it has water, air and warmth"),
    ("A seed", "contains an embryo and a store of food for the young plant"),
    ("Evaporation", "is the change of a liquid into a gas below its boiling point"),
    ("Condensation", "is the change of a gas into a liquid when it cools"),
    ("The water cycle", "moves water between the sea, the air and the land"),
    ("Acid rain", "is caused by gases from factories and vehicles dissolving in rainwater"),
    ("Renewable energy", "comes from sources such as the sun, wind and flowing water"),
]
SENTENCES = [f"{term} {fact}." for term, fact in FACTS]


def make_pdf(pages):
    import fitz
    doc = fitz.open()
    for p in range(pages):
        page = doc.new_page()
        body = " ".join(SENTENCES[(p * 2 + k) % len(SENTENCES)][:-1] + f", as taught in Unit {p + 1}." for k in range(10))
        page.insert_textbox(fitz.Rect(50, 60, 545, 780), f"Science Notes - Page {p + 1}\n\n{body}", fontsize=11)
    data = doc.tobytes()
    doc.close()
    return data


def ai10():
    t = Test("AI10", "PDF Text Extraction and Summarisation")
    pdf = make_pdf(20)
    out("IN", f"text-based test PDF 'Science_Notes.pdf': 20 pages, {len(pdf) // 1024} KB, subjectId = subj-science, addedBy = admin-1")
    resp = CLIENT.post("/extract-notes", data={"file": (io.BytesIO(pdf), "Science_Notes.pdf"), "subjectId": "subj-science",
                                              "addedBy": "admin-1", "bookTitle": "Science Notes"}, content_type="multipart/form-data")
    body = resp.get_json()
    out("OUT", f"HTTP {resp.status_code}; chaptersFound = {body.get('chaptersFound')}; error = {body.get('error')}")
    t.check("the endpoint accepts the PDF (HTTP 200)", resp.status_code == 200)
    if resp.status_code == 200:
        for res in body["resources"]:
            sentences = res["content"].count(". ") + 1
            out("OUT", f"{res['title']} | status {res['status']} | source {res['source']} | summary {sentences} sentences")
        out("OUT", "summary of section 1: " + body["resources"][0]["content"][:210] + "...")
        t.check("20 pages are divided into 2 page ranges (pp. 1-15 and pp. 16-20)", [x["title"].split("(")[1].rstrip(")") for x in body["resources"]] == ["pp. 1-15", "pp. 16-20"])
        t.check("each section has a TextRank summary of at most 6 sentences", all(0 < x["content"].count(". ") + 1 <= 6 for x in body["resources"]))
        t.check("each summary is shorter than the page range it came from", all(len(x["content"]) < 4000 for x in body["resources"]))
        saved = [d for d in DB.rows("resources") if d.get("source") == "ai_generated"]
        t.check("2 notes are stored in the resources collection", len(saved) == 2)
        t.check("stored notes have status pending, type notes and the given subject and admin",
                all(d["status"] == "pending" and d["type"] == "notes" and d["subjectId"] == "subj-science" and d["addedBy"] == "admin-1" for d in saved))
    bad = CLIENT.post("/extract-notes", data={"file": (io.BytesIO(b"hello"), "notes.txt"), "subjectId": "s", "addedBy": "a"}, content_type="multipart/form-data")
    out("IN", "extra case: a .txt file instead of a PDF")
    out("OUT", f"HTTP {bad.status_code}  {json.dumps(bad.get_json())}")
    t.check("a file that is not a PDF is refused (HTTP 400)", bad.status_code == 400)
    t.finish()


TESTS = {"AI1": ai1, "AI2": ai2, "AI3": ai3, "AI4": ai4, "AI5": ai5, "AI6": ai6, "AI7": ai7, "AI8": ai8, "AI9": ai9, "AI10": ai10}

if __name__ == "__main__":
    wanted = [a.upper() for a in sys.argv[1:]] or list(TESTS)
    if "AI9" in wanted and "AI8" not in wanted:
        wanted.insert(wanted.index("AI9"), "AI8")  # AI9 needs the data that AI8 creates
    for name in wanted:
        marker = len(LINES)
        TESTS[name]()
        RESULTS[name]["lines"] = LINES[marker:]
        print()
    total = sum(len(v["checks"]) for v in RESULTS.values())
    passed = sum(sum(ok for _, ok in v["checks"]) for v in RESULTS.values())
    print(f"SUMMARY: {sum(v['passed'] for v in RESULTS.values())} of {len(RESULTS)} test cases passed ({passed} of {total} checks)")
    if len(wanted) == len(TESTS):
        with open(os.path.join(HERE, "ai_test_results.json"), "w", encoding="utf-8") as f:
            json.dump(RESULTS, f, indent=1)
    sys.exit(0 if all(v["passed"] for v in RESULTS.values()) else 1)
