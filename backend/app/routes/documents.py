"""
Documents API — Upload and process PDFs
"""
import os
import uuid
from flask import Blueprint, request, jsonify, current_app
from app.services.db_service import get_db
from app.services.pdf_service import extract_text_from_pdf, save_uploaded_file
from app.services.gemini_service import extract_concepts, generate_embeddings, generate_learning_path
import math
import random

documents_bp = Blueprint('documents', __name__)


def get_user_id(request):
    """Extract user_id from Authorization header (JWT sub claim)"""
    auth = request.headers.get('Authorization', '')
    if not auth.startswith('Bearer '):
        return None
    token = auth[7:]
    # Decode JWT to get sub (user_id) — simple base64 decode
    import base64, json as _json
    try:
        parts = token.split('.')
        padded = parts[1] + '=' * (4 - len(parts[1]) % 4)
        payload = _json.loads(base64.urlsafe_b64decode(padded))
        return payload.get('sub')
    except Exception:
        return None


@documents_bp.route('/upload', methods=['POST'])
def upload_document():
    """Upload and process a PDF document"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400

    file = request.files['file']
    title = request.form.get('title', file.filename.replace('.pdf', ''))

    if not file.filename.lower().endswith('.pdf'):
        return jsonify({'error': 'Only PDF files are supported'}), 400

    db = get_db()
    upload_folder = current_app.config['UPLOAD_FOLDER']
    file_path = None

    try:
        # Save file
        filename = f"{user_id}_{uuid.uuid4().hex}.pdf"
        file_path = os.path.join(upload_folder, filename)
        file.save(file_path)
        file_size = os.path.getsize(file_path)

        # Create document record
        doc_result = db.table('documents').insert({
            'user_id': user_id,
            'title': title,
            'file_name': file.filename,
            'file_size': file_size,
            'status': 'processing'
        }).execute()
        doc_id = doc_result.data[0]['id']

        # Extract text
        text, page_count, word_count = extract_text_from_pdf(file_path)

        # Extract concepts with Gemini
        extracted = extract_concepts(text)
        concepts_data = extracted.get('concepts', [])
        relationships_data = extracted.get('relationships', [])

        # Assign 3D positions
        concepts_with_positions = _assign_positions(concepts_data)

        # Insert concepts into DB
        valid_planet_types = {'standard', 'moon', 'giant', 'dwarf'}
        concept_id_map = {}
        for concept in concepts_with_positions:
            embedding = generate_embeddings(f"{concept['name']}: {concept.get('short_description', '')}")
            
            # Validate fields against DB constraints
            importance = concept.get('importance_score', 0.5)
            try:
                importance = float(importance)
            except (ValueError, TypeError):
                importance = 0.5
            importance = max(0.0, min(1.0, importance))
            
            planet_type = concept.get('planet_type', 'standard')
            if planet_type not in valid_planet_types:
                planet_type = 'standard'
            
            row = {
                'document_id': doc_id,
                'user_id': user_id,
                'name': concept['name'],
                'short_description': concept.get('short_description', ''),
                'detailed_explanation': concept.get('detailed_explanation', ''),
                'examples': concept.get('examples', []),
                'real_world_uses': concept.get('real_world_uses', []),
                'importance_score': importance,
                'cluster_group': concept.get('cluster_group', 'General'),
                'position_x': concept['position_x'],
                'position_y': concept['position_y'],
                'position_z': concept['position_z'],
                'planet_type': planet_type,
                'size': _get_size(planet_type),
                'embedding': embedding
            }
            result = db.table('concepts').insert(row).execute()
            concept_id_map[concept['name'].lower()] = result.data[0]['id']

        # Insert relationships
        valid_rel_types = {'depends_on', 'related_to', 'part_of', 'prerequisite_of', 'leads_to', 'contrasts_with'}
        for rel in relationships_data:
            src_name = rel['source'].lower()
            tgt_name = rel['target'].lower()
            src_id = concept_id_map.get(src_name)
            tgt_id = concept_id_map.get(tgt_name)

            if not src_id or not tgt_id:
                # Fuzzy match
                for key in concept_id_map:
                    if src_name in key or key in src_name:
                        src_id = concept_id_map[key]
                    if tgt_name in key or key in tgt_name:
                        tgt_id = concept_id_map[key]

            if src_id and tgt_id and src_id != tgt_id:
                rel_type = rel.get('type', 'related_to')
                if rel_type not in valid_rel_types:
                    rel_type = 'related_to'
                
                strength = rel.get('strength', 0.5)
                if not isinstance(strength, (int, float)) or strength < 0 or strength > 1:
                    strength = 0.5

                db.table('relationships').insert({
                    'document_id': doc_id,
                    'user_id': user_id,
                    'source_concept_id': src_id,
                    'target_concept_id': tgt_id,
                    'relationship_type': rel_type,
                    'strength': strength,
                    'description': rel.get('description', '')
                }).execute()

        # Update document record
        db.table('documents').update({
            'status': 'ready',
            'page_count': page_count,
            'word_count': word_count,
            'raw_text': text[:50000]  # Store first 50k chars
        }).eq('id', doc_id).execute()

        # Generate learning path
        try:
            learning_path = generate_learning_path(concepts_with_positions)
        except Exception:
            learning_path = None

        return jsonify({
            'success': True,
            'document_id': doc_id,
            'title': title,
            'page_count': page_count,
            'word_count': word_count,
            'concepts_count': len(concepts_with_positions),
            'relationships_count': len(relationships_data),
            'learning_path': learning_path
        })

    except Exception as e:
        if file_path and os.path.exists(file_path):
            os.remove(file_path)
        if 'doc_id' in locals():
            db.table('documents').update({'status': 'error', 'error_message': str(e)}).eq('id', doc_id).execute()
        return jsonify({'error': str(e)}), 500
    finally:
        if file_path and os.path.exists(file_path):
            try:
                os.remove(file_path)
            except Exception:
                pass


@documents_bp.route('/', methods=['GET'])
def list_documents():
    """List all documents for a user"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    db = get_db()
    result = db.table('documents').select('*').eq('user_id', user_id).order('created_at', desc=True).execute()
    return jsonify({'documents': result.data})


@documents_bp.route('/<doc_id>', methods=['DELETE'])
def delete_document(doc_id):
    """Delete a document and all related data"""
    user_id = get_user_id(request)
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401

    db = get_db()
    db.table('documents').delete().eq('id', doc_id).eq('user_id', user_id).execute()
    return jsonify({'success': True})


def _assign_positions(concepts: list) -> list:
    """Assign 3D galaxy positions to concepts"""
    result = []
    n = len(concepts)
    for i, concept in enumerate(concepts):
        importance = concept.get('importance_score', 0.5)
        radius = (1 - importance) * 15 + 2
        theta = (i / n) * 2 * math.pi + random.uniform(-0.3, 0.3)
        phi = random.uniform(-0.8, 0.8)
        
        x = radius * math.cos(theta) * math.cos(phi)
        y = radius * math.sin(phi) * 3
        z = radius * math.sin(theta) * math.cos(phi)

        concept['position_x'] = round(x, 2)
        concept['position_y'] = round(y, 2)
        concept['position_z'] = round(z, 2)
        result.append(concept)
    return result


def _get_size(planet_type: str) -> float:
    sizes = {'giant': 2.0, 'standard': 1.0, 'moon': 0.5, 'dwarf': 0.3}
    return sizes.get(planet_type, 1.0)
