"""
Quiz API — Generate and submit quizzes
"""
from flask import Blueprint, request, jsonify
from app.services.db_service import get_db
from app.services.gemini_service import generate_quiz, detect_misconception
import base64, json as _json

quiz_bp = Blueprint('quiz', __name__)


def get_user_id(req):
    auth = req.headers.get('Authorization', '')
    if not auth.startswith('Bearer '):
        return None
    token = auth[7:]
    try:
        parts = token.split('.')
        padded = parts[1] + '=' * (4 - len(parts[1]) % 4)
        payload = _json.loads(base64.urlsafe_b64decode(padded))
        return payload.get('sub')
    except Exception:
        return None


@quiz_bp.route('/generate', methods=['POST'])
def create_quiz():
    """Generate a quiz for a document"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    data = request.get_json()
    doc_id = data.get('document_id')
    difficulty = data.get('difficulty', 'medium')
    quiz_type = data.get('quiz_type', 'mixed')
    num_questions = int(data.get('num_questions', 10))

    db = get_db()

    # Get concepts
    concepts_result = db.table('concepts').select(
        'name, short_description, detailed_explanation'
    ).eq('document_id', doc_id).eq('user_id', user_id).execute()

    # Get document text for context
    doc_result = db.table('documents').select('raw_text, title').eq('id', doc_id).single().execute()
    context = doc_result.data.get('raw_text', '')[:5000] if doc_result.data else ''

    quiz_data = generate_quiz(
        concepts=concepts_result.data,
        context=context,
        quiz_type=quiz_type,
        difficulty=difficulty,
        num_questions=num_questions
    )

    # Save quiz
    quiz_result = db.table('quizzes').insert({
        'document_id': doc_id,
        'user_id': user_id,
        'title': f"{doc_result.data['title']} — {difficulty.capitalize()} Quiz",
        'difficulty': difficulty,
        'quiz_type': quiz_type,
        'questions': quiz_data.get('questions', []),
        'total_questions': len(quiz_data.get('questions', []))
    }).execute()

    return jsonify({
        'quiz_id': quiz_result.data[0]['id'],
        'quiz': quiz_result.data[0]
    })


@quiz_bp.route('/<quiz_id>', methods=['GET'])
def get_quiz(quiz_id):
    """Get a quiz by ID"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401
    db = get_db()
    result = db.table('quizzes').select('*').eq('id', quiz_id).single().execute()
    return jsonify(result.data)


@quiz_bp.route('/submit', methods=['POST'])
def submit_quiz():
    """Submit quiz answers and get results with misconception analysis"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    data = request.get_json()
    quiz_id = data.get('quiz_id')
    answers = data.get('answers', [])  # [{question_id, answer}]
    time_taken = data.get('time_taken_seconds', 0)

    db = get_db()
    quiz_result = db.table('quizzes').select('*').eq('id', quiz_id).single().execute()
    quiz = quiz_result.data
    questions = quiz['questions']

    # Grade answers
    score = 0
    total = len(questions)
    graded_answers = []
    misconceptions = []
    weak_areas = []
    strong_areas = []

    for q in questions:
        user_ans = next((a['answer'] for a in answers if a['question_id'] == q['id']), '')
        is_correct = _check_answer(user_ans, q.get('correct_answer', ''), q.get('type', 'mcq'))
        
        if is_correct:
            score += q.get('points', 1)
            if q.get('concept') and q['concept'] not in strong_areas:
                strong_areas.append(q['concept'])
        else:
            if q.get('concept') and q['concept'] not in weak_areas:
                weak_areas.append(q['concept'])

            # Detect misconception for wrong answers
            try:
                misconception = detect_misconception(
                    question=q['question'],
                    correct_answer=q.get('correct_answer', ''),
                    student_answer=user_ans or 'No answer provided',
                    concept=q.get('concept', 'Unknown')
                )
                misconceptions.append({
                    'question': q['question'],
                    'correct_answer': q.get('correct_answer', ''),
                    'user_answer': user_ans,
                    'concept': q.get('concept', ''),
                    **misconception
                })
            except Exception:
                pass

        graded_answers.append({
            'question_id': q['id'],
            'question': q['question'],
            'user_answer': user_ans,
            'correct_answer': q.get('correct_answer', ''),
            'is_correct': is_correct,
            'explanation': q.get('explanation', ''),
            'concept': q.get('concept', '')
        })

    percentage = (score / total * 100) if total > 0 else 0
    improvement = _get_improvement_suggestions(percentage, weak_areas)

    # Save result
    result_row = db.table('quiz_results').insert({
        'quiz_id': quiz_id,
        'user_id': user_id,
        'document_id': quiz['document_id'],
        'answers': graded_answers,
        'score': score,
        'total_score': total,
        'percentage': percentage,
        'time_taken_seconds': time_taken,
        'weak_areas': weak_areas,
        'strong_areas': strong_areas,
        'improvement_suggestions': improvement,
        'feedback': {'misconceptions_count': len(misconceptions)}
    }).execute()

    result_id = result_row.data[0]['id']

    # Save misconceptions
    for m in misconceptions:
        try:
            # Find concept_id
            concept_result = db.table('concepts').select('id').eq(
                'document_id', quiz['document_id']
            ).ilike('name', f"%{m['concept']}%").execute()
            concept_id = concept_result.data[0]['id'] if concept_result.data else None

            db.table('misconceptions').insert({
                'user_id': user_id,
                'document_id': quiz['document_id'],
                'concept_id': concept_id,
                'quiz_result_id': result_id,
                'question_text': m['question'],
                'user_answer': m['user_answer'] or 'No answer',
                'correct_answer': m['correct_answer'],
                'misconception_type': m.get('misconception_type', 'incorrect'),
                'why_wrong': m.get('why_wrong', ''),
                'correct_explanation': m.get('correct_explanation', ''),
                'suggested_topics': m.get('suggested_topics', []),
                'severity': m.get('severity', 'medium')
            }).execute()
        except Exception:
            pass

    return jsonify({
        'result_id': result_id,
        'score': score,
        'total': total,
        'percentage': round(percentage, 1),
        'grade': _get_grade(percentage),
        'weak_areas': weak_areas,
        'strong_areas': strong_areas,
        'improvement_suggestions': improvement,
        'graded_answers': graded_answers,
        'misconceptions': misconceptions
    })


@quiz_bp.route('/results/<doc_id>', methods=['GET'])
def get_results(doc_id):
    """Get quiz history for a document"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401
    db = get_db()
    result = db.table('quiz_results').select('*').eq('document_id', doc_id).eq('user_id', user_id).order('completed_at', desc=True).execute()
    return jsonify({'results': result.data})


def _check_answer(user_ans: str, correct_ans: str, q_type: str) -> bool:
    if not user_ans:
        return False
    user_clean = user_ans.strip().lower()
    correct_clean = correct_ans.strip().lower()
    if q_type == 'mcq':
        # Check if first char (A/B/C/D) matches
        return user_clean[:1] == correct_clean[:1]
    else:
        # For short/viva: simple keyword check
        correct_words = set(correct_clean.split()[:5])
        user_words = set(user_clean.split())
        overlap = len(correct_words & user_words)
        return overlap >= max(1, len(correct_words) // 3)


def _get_grade(pct: float) -> str:
    if pct >= 90: return 'A+'
    if pct >= 80: return 'A'
    if pct >= 70: return 'B'
    if pct >= 60: return 'C'
    if pct >= 50: return 'D'
    return 'F'


def _get_improvement_suggestions(pct: float, weak_areas: list) -> str:
    if pct >= 90:
        return "Excellent! You have mastered these concepts. Consider exploring advanced topics."
    if pct >= 70:
        return f"Good progress! Focus on strengthening: {', '.join(weak_areas[:3])}."
    if pct >= 50:
        return f"Keep practicing! Review these concepts: {', '.join(weak_areas[:5])}. Use the AI chat for clarification."
    return f"You need more practice. Focus on fundamentals first, especially: {', '.join(weak_areas[:5])}. Use the AI Galaxy Chat for help."
