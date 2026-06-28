"""
Chat API — RAG-powered AI chat
"""
from flask import Blueprint, request, jsonify, Response, stream_with_context
from app.services.db_service import get_db
from app.services.gemini_service import chat_with_context, generate_embeddings
import base64, json as _json
import google.generativeai as genai
import os

chat_bp = Blueprint('chat', __name__)
genai.configure(api_key=os.getenv('GEMINI_API_KEY'))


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


@chat_bp.route('/message', methods=['POST'])
def send_message():
    """Send a message and get RAG-based response"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    data = request.get_json()
    doc_id = data.get('document_id')
    question = data.get('message', '')
    session_id = data.get('session_id')

    if not question.strip():
        return jsonify({'error': 'Empty message'}), 400

    db = get_db()

    # RAG: find relevant concepts via vector search
    context = _get_rag_context(db, question, doc_id, user_id)

    # Generate response
    answer = chat_with_context(question, context['text'])

    # Save to chat history
    db.table('chat_history').insert({
        'user_id': user_id,
        'document_id': doc_id,
        'session_id': session_id,
        'role': 'user',
        'content': question
    }).execute()

    db.table('chat_history').insert({
        'user_id': user_id,
        'document_id': doc_id,
        'session_id': session_id,
        'role': 'assistant',
        'content': answer,
        'sources': context['sources']
    }).execute()

    return jsonify({
        'response': answer,
        'sources': context['sources'],
        'session_id': session_id
    })


@chat_bp.route('/history/<doc_id>', methods=['GET'])
def get_history(doc_id):
    """Get chat history for a document"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    session_id = request.args.get('session_id')
    db = get_db()
    
    query = db.table('chat_history').select('*').eq('document_id', doc_id).eq('user_id', user_id)
    if session_id:
        query = query.eq('session_id', session_id)
    
    result = query.order('created_at').execute()
    return jsonify({'messages': result.data})


@chat_bp.route('/suggested/<doc_id>', methods=['GET'])
def get_suggestions(doc_id):
    """Get suggested questions based on document concepts"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    db = get_db()
    concepts = db.table('concepts').select('name').eq('document_id', doc_id).eq('user_id', user_id).limit(5).execute()
    
    suggestions = []
    for c in concepts.data:
        suggestions.extend([
            f"What is {c['name']} and why is it important?",
            f"Can you explain {c['name']} with an example?",
        ])
    
    return jsonify({'suggestions': suggestions[:8]})


def _get_rag_context(db, question: str, doc_id: str, user_id: str) -> dict:
    """Retrieve relevant context using vector similarity"""
    try:
        # Generate embedding for the question
        query_embedding = generate_embeddings(question)
        
        # Vector search via Supabase RPC
        result = db.rpc('match_concepts', {
            'query_embedding': query_embedding,
            'match_threshold': 0.5,
            'match_count': 5,
            'p_document_id': doc_id
        }).execute()

        if result.data:
            context_parts = []
            sources = []
            for item in result.data:
                context_parts.append(f"**{item['name']}**: {item.get('detailed_explanation', '')}")
                sources.append({'name': item['name'], 'similarity': item.get('similarity', 0)})
            return {
                'text': '\n\n'.join(context_parts),
                'sources': sources
            }
    except Exception:
        pass

    # Fallback: get top concepts by importance
    concepts = db.table('concepts').select(
        'name, short_description, detailed_explanation'
    ).eq('document_id', doc_id).eq('user_id', user_id).order('importance_score', desc=True).limit(8).execute()

    context_parts = [f"**{c['name']}**: {c.get('detailed_explanation', c.get('short_description', ''))}"
                     for c in concepts.data]
    sources = [{'name': c['name'], 'similarity': 0.5} for c in concepts.data[:3]]
    return {
        'text': '\n\n'.join(context_parts),
        'sources': sources
    }
