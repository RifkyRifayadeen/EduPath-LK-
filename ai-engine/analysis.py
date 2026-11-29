"""
EduPath LK - quiz performance analysis (transparent, rule-based).

Every number is calculated from the student's own answers. These are pure
functions with no database access, so the calculations can be tested directly.

Each result is a dict:
  {subtopicId, subtopicName, difficulty: "medium"|"hard", skill, concept,
   answered: bool, correct: bool}
"""

POINTS = {"medium": 1, "hard": 2}  # Overall score: Hard questions count double
RECENCY = 0.7                      # Mastery: each older quiz counts 70% as much
PRIOR_WEIGHT = 2.0                 # Mastery starts like two answers at 50%, so one
PRIOR_SCORE = 0.5                  # lucky answer can't show 100% mastery
STRONG_AT = 75
IMPROVE_AT = 50
MAX_PLAN_DAYS = 7


def percent(part, whole):
    """Whole-number percentage (halves round up), or None when there is nothing to measure."""
    if not whole:
        return None
    return int(100 * part / whole + 0.5)


def level_for(accuracy):
    if accuracy >= STRONG_AT:
        return "strong"
    if accuracy >= IMPROVE_AT:
        return "improve"
    return "weak"


def validate(results):
    if not isinstance(results, list) or not results:
        raise ValueError("results must be a non-empty list")
    for r in results:
        if not isinstance(r, dict) or not r.get("subtopicId") or r.get("difficulty") not in POINTS:
            raise ValueError("each result needs subtopicId and difficulty")
        if not isinstance(r.get("answered"), bool) or not isinstance(r.get("correct"), bool):
            raise ValueError("each result needs answered and correct (true/false)")


def mastery_estimate(quizzes_newest_first):
    """
    Estimated understanding of one sub-topic from the answers across quizzes.
    Newer quizzes and Hard questions count more; skipped questions count as not yet mastered.
    """
    weight_sum = PRIOR_WEIGHT
    correct_sum = PRIOR_WEIGHT * PRIOR_SCORE
    for age, results in enumerate(quizzes_newest_first):
        for r in results:
            weight = POINTS.get(r.get("difficulty"), 1) * (RECENCY ** age)
            weight_sum += weight
            if r.get("correct"):
                correct_sum += weight
    return int(100 * correct_sum / weight_sum + 0.5)


def _tally(results):
    return {"correct": sum(1 for r in results if r["correct"]), "total": len(results)}


def _rate(results):
    if not results:
        return None
    tally = _tally(results)
    return {**tally, "rate": percent(tally["correct"], tally["total"])}


def topic_performance(results, history):
    past = sorted(history, key=lambda a: a.get("attemptedAt") or "", reverse=True)
    topics = []
    for subtopic_id in dict.fromkeys(r["subtopicId"] for r in results):
        mine = [r for r in results if r["subtopicId"] == subtopic_id]
        earlier = [[r for r in a.get("results", []) if r.get("subtopicId") == subtopic_id] for a in past]
        earlier = [quiz for quiz in earlier if quiz]
        tally = _tally(mine)
        accuracy = percent(tally["correct"], tally["total"])
        topics.append({
            "subtopicId": subtopic_id,
            "name": mine[0].get("subtopicName") or "Sub-topic",
            **tally,
            "accuracy": accuracy,
            "mastery": mastery_estimate([mine] + earlier),
            "quizzesCounted": 1 + len(earlier),
            "level": level_for(accuracy),
        })
    return topics


def knowledge_gaps(results):
    """Concepts behind every wrong or skipped answer, most missed first."""
    gaps = {}
    for r in results:
        if r["correct"]:
            continue
        concept = r.get("concept") or r.get("subtopicName") or "General"
        gap = gaps.setdefault((r["subtopicId"], concept), {
            "subtopicName": r.get("subtopicName") or "Sub-topic", "concept": concept, "missed": 0, "hardMissed": 0,
        })
        gap["missed"] += 1
        if r["difficulty"] == "hard":
            gap["hardMissed"] += 1
    return sorted(gaps.values(), key=lambda g: (-g["missed"], -g["hardMissed"], g["concept"]))


def improvement_areas(topics, metrics, skills, skipped):
    areas = [{"kind": "topic", "name": t["name"], "accuracy": t["accuracy"]}
             for t in sorted(topics, key=lambda t: t["accuracy"]) if t["level"] != "strong"]
    medium, hard = metrics["medium"], metrics["hard"]
    if medium is not None and hard is not None and medium - hard >= 25:
        areas.append({"kind": "hard_gap", "medium": medium, "hard": hard})
    for kind in ("reasoning", "application"):
        if skills[kind] and skills[kind]["rate"] < 60:
            areas.append({"kind": kind, "rate": skills[kind]["rate"]})
    if skipped:
        areas.append({"kind": "skipped", "count": skipped})
    return areas


def next_difficulty(metrics):
    medium, hard = metrics["medium"], metrics["hard"]
    if medium is not None and medium >= 80 and (hard is None or hard >= 60):
        return {"level": "hard", "reason": "ready"}
    if (medium is not None and medium < 50) or (medium is None and (hard or 0) < 40):
        return {"level": "medium", "reason": "build_basics"}
    return {"level": "mixed", "reason": "keep_balance"}


def study_plan(topics):
    """A day-by-day plan: weak topics first (revise, practise, retest), strong ones get a challenge."""
    ordered = sorted(topics, key=lambda t: t["accuracy"])
    weak = [t for t in ordered if t["level"] == "weak"]
    improve = [t for t in ordered if t["level"] == "improve"]
    strong = [t for t in ordered if t["level"] == "strong"]

    steps = []
    for t in weak:
        steps += [(t, "revise", 45, "medium"), (t, "practice", 30, "medium")]
    steps += [(t, "practice", 45, "mixed") for t in improve]
    steps += [(t, "retest", 20, "mixed") for t in weak + improve]
    steps += [(t, "challenge", 20, "hard") for t in strong]

    return [
        {"day": day, "subtopicId": t["subtopicId"], "subtopicName": t["name"],
         "activity": activity, "minutes": minutes, "difficulty": difficulty}
        for day, (t, activity, minutes, difficulty) in enumerate(steps[:MAX_PLAN_DAYS], start=1)
    ]


def analyze_attempt(results, history=None):
    """The full analysis of one quiz. history = earlier quizzes: [{attemptedAt, results}]."""
    validate(results)
    history = history or []

    total = len(results)
    attempted = sum(1 for r in results if r["answered"])
    correct = sum(1 for r in results if r["correct"])
    skipped = total - attempted
    earned = sum(POINTS[r["difficulty"]] for r in results if r["correct"])
    possible = sum(POINTS[r["difficulty"]] for r in results)
    medium = [r for r in results if r["difficulty"] == "medium"]
    hard = [r for r in results if r["difficulty"] == "hard"]

    topics = topic_performance(results, history)
    metrics = {
        "overall": percent(earned, possible),
        "accuracy": percent(correct, attempted),
        "medium": percent(_tally(medium)["correct"], len(medium)),
        "hard": percent(_tally(hard)["correct"], len(hard)),
        "mastery": int(sum(t["mastery"] * t["total"] for t in topics) / total + 0.5),
    }
    skills = {name: _rate([r for r in results if r.get("skill") == name])
              for name in ("recall", "application", "reasoning")}
    plan = study_plan(topics)

    return {
        "counts": {"total": total, "attempted": attempted, "correct": correct,
                   "incorrect": attempted - correct, "skipped": skipped},
        "points": {"earned": earned, "possible": possible},
        "levels": {"medium": _tally(medium), "hard": _tally(hard)},
        "metrics": metrics,
        "skills": skills,
        "topics": topics,
        "gaps": knowledge_gaps(results),
        "improvementAreas": improvement_areas(topics, metrics, skills, skipped),
        "nextDifficulty": next_difficulty(metrics),
        "studyPlan": plan,
        "earlierQuizzesUsed": len(history),
    }
