"""
AI Knowledge Galaxy — Flask Application Entry Point
"""
import os
from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()

def create_app():
    app = Flask(__name__)
    app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret')
    app.config['MAX_CONTENT_LENGTH'] = int(os.getenv('MAX_CONTENT_LENGTH', 52428800))
    app.config['UPLOAD_FOLDER'] = os.getenv('UPLOAD_FOLDER', 'uploads')

    # CORS
    CORS(app, resources={
        r"/api/*": {
            "origins": os.getenv('CORS_ORIGINS', 'http://localhost:5173').split(','),
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"]
        }
    })

    # Ensure upload folder exists
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

    # Register blueprints
    from app.routes.documents import documents_bp
    from app.routes.concepts import concepts_bp
    from app.routes.quiz import quiz_bp
    from app.routes.chat import chat_bp
    from app.routes.progress import progress_bp
    from app.routes.resources import resources_bp
    from app.routes.misconceptions import misconceptions_bp

    app.register_blueprint(documents_bp, url_prefix='/api/documents')
    app.register_blueprint(concepts_bp, url_prefix='/api/concepts')
    app.register_blueprint(quiz_bp, url_prefix='/api/quiz')
    app.register_blueprint(chat_bp, url_prefix='/api/chat')
    app.register_blueprint(progress_bp, url_prefix='/api/progress')
    app.register_blueprint(resources_bp, url_prefix='/api/resources')
    app.register_blueprint(misconceptions_bp, url_prefix='/api/misconceptions')

    @app.route('/api/health')
    def health():
        return {'status': 'ok', 'message': 'AI Knowledge Galaxy API is running'}

    return app

app = create_app()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=os.getenv('FLASK_DEBUG', 'True') == 'True')
