"""
Resources API — AI-powered learning resource finder
"""
from flask import Blueprint, request, jsonify
from app.services.db_service import get_db
from app.services.gemini_service import get_learning_resources
import base64, json as _json

resources_bp = Blueprint('resources', __name__)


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


@resources_bp.route('/concept/<concept_id>', methods=['GET'])
def get_concept_resources(concept_id):
    """Get learning resources for a concept (cached or generated)"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    db = get_db()

    # Check cache first
    cached = db.table('learning_resources').select('*').eq('concept_id', concept_id).execute()
    if cached.data:
        return jsonify({'resources': cached.data})

    # Get concept details
    concept = db.table('concepts').select('name, short_description').eq('id', concept_id).single().execute()
    if not concept.data:
        return jsonify({'error': 'Concept not found'}), 404

    # Generate resources with Gemini
    result = get_learning_resources(
        concept['data']['name'],
        concept['data'].get('short_description', '')
    )

    resources = result.get('resources', [])
    saved = []
    for r in resources:
        try:
            row = db.table('learning_resources').insert({
                'concept_id': concept_id,
                'user_id': user_id,
                'resource_type': r.get('type', 'article'),
                'title': r.get('title', ''),
                'description': r.get('description', ''),
                'url': r.get('url', ''),
                'thumbnail_url': r.get('thumbnail_url'),
                'platform': r.get('platform', ''),
                'author': r.get('author', ''),
                'duration': r.get('duration', ''),
                'difficulty_level': r.get('difficulty_level', 'intermediate'),
                'is_free': r.get('is_free', True)
            }).execute()
            saved.append(row.data[0])
        except Exception:
            saved.append(r)

    return jsonify({'resources': saved})
