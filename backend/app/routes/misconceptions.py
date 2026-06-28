"""
Misconceptions API
"""
from flask import Blueprint, request, jsonify
from app.services.db_service import get_db
import base64, json as _json

misconceptions_bp = Blueprint('misconceptions', __name__)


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


@misconceptions_bp.route('/<doc_id>', methods=['GET'])
def get_misconceptions(doc_id):
    """Get all misconceptions for a document"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    db = get_db()
    result = db.table('misconceptions').select(
        '*, concepts(name)'
    ).eq('document_id', doc_id).eq('user_id', user_id).order('created_at', desc=True).execute()

    return jsonify({'misconceptions': result.data})


@misconceptions_bp.route('/<misconception_id>/resolve', methods=['POST'])
def resolve_misconception(misconception_id):
    """Mark a misconception as resolved"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    db = get_db()
    db.table('misconceptions').update({
        'is_resolved': True,
        'resolved_at': 'now()'
    }).eq('id', misconception_id).eq('user_id', user_id).execute()

    return jsonify({'success': True})
