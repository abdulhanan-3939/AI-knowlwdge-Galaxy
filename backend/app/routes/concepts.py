"""
Concepts API — Knowledge graph data and explanations
"""
from flask import Blueprint, request, jsonify
from app.services.db_service import get_db
from app.services.gemini_service import generate_explanation, generate_embeddings

concepts_bp = Blueprint('concepts', __name__)


def get_user_id(request):
    auth = request.headers.get('Authorization', '')
    if not auth.startswith('Bearer '):
        return None
    token = auth[7:]
    import base64, json as _json
    try:
        parts = token.split('.')
        padded = parts[1] + '=' * (4 - len(parts[1]) % 4)
        payload = _json.loads(base64.urlsafe_b64decode(padded))
        return payload.get('sub')
    except Exception:
        return None


@concepts_bp.route('/galaxy/<doc_id>', methods=['GET'])
def get_galaxy_data(doc_id):
    """Get full galaxy data: concepts + relationships for a document"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    db = get_db()

    # Get concepts
    concepts_result = db.table('concepts').select(
        'id, name, short_description, importance_score, cluster_group, '
        'position_x, position_y, position_z, color, size, planet_type, mastery_status'
    ).eq('document_id', doc_id).eq('user_id', user_id).execute()

    # Get relationships
    rels_result = db.table('relationships').select(
        'id, source_concept_id, target_concept_id, relationship_type, strength, description'
    ).eq('document_id', doc_id).eq('user_id', user_id).execute()

    # Get progress
    progress_result = db.table('learning_progress').select(
        'concept_id, status, time_spent_seconds, quiz_best_score'
    ).eq('document_id', doc_id).eq('user_id', user_id).execute()

    # Merge progress into concepts
    progress_map = {p['concept_id']: p for p in progress_result.data}
    concepts = []
    for c in concepts_result.data:
        prog = progress_map.get(c['id'], {})
        c['mastery_status'] = prog.get('status', c['mastery_status'])
        c['time_spent'] = prog.get('time_spent_seconds', 0)
        c['quiz_score'] = prog.get('quiz_best_score', 0)
        concepts.append(c)

    return jsonify({
        'concepts': concepts,
        'relationships': rels_result.data
    })


@concepts_bp.route('/<concept_id>', methods=['GET'])
def get_concept(concept_id):
    """Get full concept details"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    db = get_db()
    result = db.table('concepts').select('*').eq('id', concept_id).eq('user_id', user_id).single().execute()
    if not result.data:
        return jsonify({'error': 'Not found'}), 404

    # Track view in progress
    try:
        existing = db.table('learning_progress').select('id, views_count').eq(
            'concept_id', concept_id).eq('user_id', user_id).execute()
        if existing.data:
            db.table('learning_progress').update({
                'views_count': existing.data[0]['views_count'] + 1,
                'last_studied': 'now()',
                'status': 'learning' if existing.data[0].get('status') == 'not_started' else existing.data[0].get('status')
            }).eq('id', existing.data[0]['id']).execute()
        else:
            doc_id = result.data['document_id']
            db.table('learning_progress').insert({
                'user_id': user_id,
                'document_id': doc_id,
                'concept_id': concept_id,
                'status': 'learning',
                'views_count': 1,
                'last_studied': 'now()'
            }).execute()
    except Exception:
        pass

    return jsonify(result.data)


@concepts_bp.route('/<concept_id>/explain', methods=['POST'])
def explain_concept(concept_id):
    """Generate AI explanation for a concept"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    db = get_db()
    concept_result = db.table('concepts').select('*').eq('id', concept_id).single().execute()
    if not concept_result.data:
        return jsonify({'error': 'Concept not found'}), 404

    concept = concept_result.data
    context = f"""
Name: {concept['name']}
Description: {concept.get('short_description', '')}
Examples: {', '.join(concept.get('examples', []))}
Real World Uses: {', '.join(concept.get('real_world_uses', []))}
"""
    explanation = generate_explanation(concept['name'], context)
    return jsonify({'explanation': explanation, 'concept': concept})


@concepts_bp.route('/learning-path/<doc_id>', methods=['GET'])
def get_learning_path(doc_id):
    """Get the AI-generated learning path for a document"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    db = get_db()
    
    # Get all concepts for this document
    concepts_result = db.table('concepts').select(
        'id, name, short_description, importance_score'
    ).eq('document_id', doc_id).eq('user_id', user_id).execute()
    
    # Get relationships to build path
    rels_result = db.table('relationships').select('*').eq('document_id', doc_id).execute()

    # Build prerequisite ordering from relationships
    from app.services.gemini_service import generate_learning_path
    path = generate_learning_path(concepts_result.data)
    
    return jsonify(path)
