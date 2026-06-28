"""
Progress API — Learning progress tracking
"""
from flask import Blueprint, request, jsonify
from app.services.db_service import get_db
import base64, json as _json

progress_bp = Blueprint('progress', __name__)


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


@progress_bp.route('/<doc_id>', methods=['GET'])
def get_progress(doc_id):
    """Get learning progress for a document"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    db = get_db()

    # Get progress with concept details
    progress = db.table('learning_progress').select(
        '*, concepts(name, short_description, importance_score, planet_type)'
    ).eq('document_id', doc_id).eq('user_id', user_id).execute()

    # Get quiz stats
    quiz_stats = db.table('quiz_results').select(
        'percentage, completed_at, weak_areas, strong_areas'
    ).eq('document_id', doc_id).eq('user_id', user_id).order('completed_at', desc=True).limit(5).execute()

    # Calculate overall stats
    total_concepts = db.table('concepts').select('id', count='exact').eq('document_id', doc_id).eq('user_id', user_id).execute()
    
    status_counts = {'mastered': 0, 'learning': 0, 'weak': 0, 'not_started': 0}
    for p in progress.data:
        status = p.get('status', 'not_started')
        status_counts[status] = status_counts.get(status, 0) + 1

    total = total_concepts.count or len(progress.data)
    mastered = status_counts.get('mastered', 0)
    completion = (mastered / total * 100) if total > 0 else 0

    return jsonify({
        'progress': progress.data,
        'stats': {
            'total_concepts': total,
            'mastered': mastered,
            'learning': status_counts.get('learning', 0),
            'weak': status_counts.get('weak', 0),
            'not_started': status_counts.get('not_started', 0),
            'completion_percentage': round(completion, 1)
        },
        'quiz_history': quiz_stats.data
    })


@progress_bp.route('/update', methods=['POST'])
def update_progress():
    """Update concept mastery status"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    data = request.get_json()
    concept_id = data.get('concept_id')
    doc_id = data.get('document_id')
    status = data.get('status')  # mastered, learning, weak, not_started

    if status not in ['not_started', 'learning', 'weak', 'mastered']:
        return jsonify({'error': 'Invalid status'}), 400

    db = get_db()

    existing = db.table('learning_progress').select('id').eq(
        'concept_id', concept_id).eq('user_id', user_id).execute()

    if existing.data:
        update_data = {'status': status}
        if status == 'mastered':
            update_data['completed_at'] = 'now()'
        db.table('learning_progress').update(update_data).eq('id', existing.data[0]['id']).execute()
    else:
        db.table('learning_progress').insert({
            'user_id': user_id,
            'document_id': doc_id,
            'concept_id': concept_id,
            'status': status
        }).execute()

    # Update concept color
    color_map = {
        'mastered': '#00FFB2',
        'learning': '#FFD700',
        'weak': '#FF4FD8',
        'not_started': '#4A5568'
    }
    db.table('concepts').update({
        'mastery_status': status,
        'color': color_map.get(status, '#00E5FF')
    }).eq('id', concept_id).execute()

    return jsonify({'success': True, 'status': status})


@progress_bp.route('/overview', methods=['GET'])
def get_overview():
    """Get overall learning overview across all documents"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    db = get_db()

    docs = db.table('documents').select('id, title, status, created_at').eq('user_id', user_id).eq('status', 'ready').execute()
    
    overview = []
    for doc in docs.data:
        progress = db.table('learning_progress').select('status').eq('document_id', doc['id']).eq('user_id', user_id).execute()
        total = db.table('concepts').select('id', count='exact').eq('document_id', doc['id']).execute()
        
        mastered = sum(1 for p in progress.data if p['status'] == 'mastered')
        total_count = total.count or 0
        
        overview.append({
            **doc,
            'total_concepts': total_count,
            'mastered': mastered,
            'completion': round((mastered / total_count * 100) if total_count > 0 else 0, 1)
        })

    # Get misconceptions
    misconceptions = db.table('misconceptions').select('id, severity, is_resolved').eq('user_id', user_id).execute()

    return jsonify({
        'documents': overview,
        'misconceptions': {
            'total': len(misconceptions.data),
            'unresolved': sum(1 for m in misconceptions.data if not m['is_resolved']),
            'high_severity': sum(1 for m in misconceptions.data if m['severity'] == 'high')
        }
    })
