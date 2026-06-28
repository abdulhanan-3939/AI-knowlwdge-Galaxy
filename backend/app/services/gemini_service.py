"""
Gemini AI Service — All AI-powered features
"""
import os
import json
import re
import google.generativeai as genai
from typing import Optional

import time

genai.configure(api_key=os.getenv('GEMINI_API_KEY'))

# gemini-2.5-flash
model = genai.GenerativeModel('gemini-2.5-flash')

# ─── Prompts ──────────────────────────────────────────────────────────────────

CONCEPT_EXTRACTION_PROMPT = """
You are an expert educational AI that extracts knowledge concepts from academic text.

Analyze the following text and extract:
1. All key concepts, topics, and ideas
2. Relationships between concepts

Return ONLY valid JSON with this exact structure:
{{
  "concepts": [
    {{
      "name": "concept name",
      "short_description": "one sentence description",
      "detailed_explanation": "2-3 paragraph explanation",
      "examples": ["example 1", "example 2"],
      "real_world_uses": ["use 1", "use 2"],
      "importance_score": 0.0-1.0,
      "cluster_group": "topic cluster name",
      "planet_type": "giant|standard|moon|dwarf"
    }}
  ],
  "relationships": [
    {{
      "source": "concept name",
      "target": "concept name",
      "type": "depends_on|related_to|part_of|prerequisite_of|leads_to|contrasts_with",
      "strength": 0.0-1.0,
      "description": "why they are related"
    }}
  ]
}}

Rules:
- Extract 8-20 concepts depending on content richness
- Use planet_type "giant" for core concepts, "standard" for regular, "moon" for sub-concepts, "dwarf" for minor ones
- importance_score should reflect how central the concept is to the subject
- Create meaningful relationships, not just generic ones

Text to analyze:
{text}
"""

EXPLANATION_PROMPT = """
You are an expert teacher explaining concepts to a student.

Explain the concept: "{concept_name}"

Context from the course material:
{context}

Provide a rich, engaging explanation with:
1. Clear definition
2. Why it matters
3. Step-by-step breakdown if applicable
4. Real-world analogy
5. Common misconceptions to avoid

Format as structured markdown with headings. Be engaging and educational.
Keep it under 500 words but information-dense.
"""

QUIZ_GENERATION_PROMPT = """
You are an expert quiz creator for educational assessment.

Create a {quiz_type} quiz with {num_questions} questions at {difficulty} difficulty level.

Topic concepts: {concepts}
Course context: {context}

Return ONLY valid JSON:
{{
  "questions": [
    {{
      "id": "q1",
      "type": "mcq|short_answer|viva",
      "question": "question text",
      "options": ["A) option1", "B) option2", "C) option3", "D) option4"],
      "correct_answer": "A) option1",
      "explanation": "why this is correct",
      "concept": "related concept name",
      "difficulty": "easy|medium|hard",
      "points": 1
    }}
  ]
}}

For mcq: include 4 options, one correct
For short_answer: no options needed, provide model answer in correct_answer
For viva: discussion questions with key points in correct_answer
Make questions progressively challenging. Avoid trivial or trick questions.
"""

MISCONCEPTION_DETECTION_PROMPT = """
You are an expert educational psychologist detecting student misconceptions.

Question: {question}
Correct Answer: {correct_answer}
Student's Answer: {student_answer}
Concept Being Tested: {concept}

Analyze the student's response and identify:
1. Type of misconception (incorrect/partial/common_error/confusion)
2. What exactly the student got wrong
3. The correct explanation
4. Suggested topics to revisit

Return ONLY valid JSON:
{{
  "misconception_type": "incorrect|partial|common_error|confusion",
  "severity": "low|medium|high",
  "why_wrong": "specific explanation of what the student misunderstood",
  "correct_explanation": "complete, clear correct explanation",
  "suggested_topics": ["topic1", "topic2"],
  "encouraging_message": "supportive message to the student"
}}

Be specific, educational, and encouraging. Focus on learning, not criticism.
"""

RESOURCE_RECOMMENDATION_PROMPT = """
You are an expert learning resource curator.

Find the best learning resources for the concept: "{concept_name}"

Description: {concept_description}

Recommend exactly 6 resources covering:
- 2 YouTube tutorials (real, popular channels like 3Blue1Brown, Khan Academy, MIT OpenCourseWare, Computerphile, StatQuest, etc.)
- 1 Online course (Coursera, edX, Udemy)
- 1 Article or Documentation
- 1 Research paper or book
- 1 Interactive resource

Return ONLY valid JSON:
{{
  "resources": [
    {{
      "type": "youtube|course|article|documentation|research_paper|interactive",
      "title": "resource title",
      "description": "what you'll learn",
      "url": "https://...",
      "platform": "YouTube|Coursera|Khan Academy|etc",
      "author": "creator/author name",
      "duration": "estimated time",
      "difficulty_level": "beginner|intermediate|advanced",
      "is_free": true|false,
      "thumbnail_url": "https://img.youtube.com/... or null"
    }}
  ]
}}

Use REAL, working URLs from reputable sources. For YouTube, use actual video URLs.
"""

LEARNING_PATH_PROMPT = """
You are an expert curriculum designer.

Given these concepts from a course, create an optimal learning path:
{concepts}

Design a prerequisite-based learning sequence where:
1. Foundational concepts come first
2. Complex concepts build on simpler ones
3. Related concepts are grouped

Return ONLY valid JSON:
{{
  "learning_path": [
    {{
      "order": 1,
      "concept_name": "concept name",
      "reason": "why learn this first",
      "estimated_time_minutes": 30,
      "milestone": "what you'll be able to do after mastering this"
    }}
  ],
  "total_estimated_hours": 10.5,
  "learning_objectives": ["objective 1", "objective 2"]
}}
"""

CHAT_RESPONSE_PROMPT = """
You are an intelligent study assistant for the AI Knowledge Galaxy platform.
You answer questions ONLY based on the provided course material context.

Course Material Context:
{context}

Student Question: {question}

Instructions:
- Answer based strictly on the provided context
- If the answer isn't in the context, say "This topic isn't covered in your uploaded material, but generally..."
- Be educational, clear, and engaging
- Use bullet points and structure when helpful
- Suggest related concepts from the material when relevant
- Keep responses focused and under 300 words unless a detailed explanation is truly needed

Respond in a helpful, educational tone that encourages learning.
"""

# ─── Service Functions ─────────────────────────────────────────────────────────

def _generate(prompt: str, retries: int = 3) -> str:
    """Call Gemini with retry on rate limit"""
    for attempt in range(retries):
        try:
            response = model.generate_content(prompt)
            return response.text
        except Exception as e:
            err = str(e)
            if '429' in err or 'quota' in err.lower() or 'RESOURCE_EXHAUSTED' in err:
                wait = 30 * (attempt + 1)
                print(f"[Rate limit] Waiting {wait}s before retry {attempt+1}/{retries}")
                time.sleep(wait)
            else:
                raise
    raise Exception("Gemini rate limit: please wait a minute and try again")


def extract_concepts(text: str) -> dict:
    """Extract concepts and relationships from text using Gemini"""
    # Truncate text if too long (Gemini has context limits)
    max_chars = 30000
    if len(text) > max_chars:
        text = text[:max_chars] + "\n\n[Text truncated for processing]"

    prompt = CONCEPT_EXTRACTION_PROMPT.format(text=text)
    raw = _generate(prompt).strip()
    # Clean up markdown code blocks if present
    raw = re.sub(r'^```json\s*', '', raw, flags=re.MULTILINE)
    raw = re.sub(r'^```\s*', '', raw, flags=re.MULTILINE)
    raw = raw.strip()
    
    return json.loads(raw)


def generate_explanation(concept_name: str, context: str) -> str:
    """Generate a detailed explanation for a concept"""
    prompt = EXPLANATION_PROMPT.format(concept_name=concept_name, context=context)
    return _generate(prompt)


def generate_quiz(concepts: list, context: str, quiz_type: str = 'mixed', 
                  difficulty: str = 'medium', num_questions: int = 10) -> dict:
    """Generate a quiz based on concepts"""
    concept_names = [c['name'] for c in concepts[:10]]
    prompt = QUIZ_GENERATION_PROMPT.format(
        quiz_type=quiz_type,
        num_questions=num_questions,
        difficulty=difficulty,
        concepts=json.dumps(concept_names),
        context=context[:5000] if context else ""
    )
    raw = _generate(prompt).strip()
    raw = re.sub(r'^```json\s*', '', raw, flags=re.MULTILINE)
    raw = re.sub(r'^```\s*', '', raw, flags=re.MULTILINE)
    return json.loads(raw.strip())


def detect_misconception(question: str, correct_answer: str, 
                          student_answer: str, concept: str) -> dict:
    """Detect and analyze student misconceptions"""
    prompt = MISCONCEPTION_DETECTION_PROMPT.format(
        question=question,
        correct_answer=correct_answer,
        student_answer=student_answer,
        concept=concept
    )
    raw = _generate(prompt).strip()
    raw = re.sub(r'^```json\s*', '', raw, flags=re.MULTILINE)
    raw = re.sub(r'^```\s*', '', raw, flags=re.MULTILINE)
    return json.loads(raw.strip())


def get_learning_resources(concept_name: str, concept_description: str) -> dict:
    """Get AI-recommended learning resources for a concept"""
    prompt = RESOURCE_RECOMMENDATION_PROMPT.format(
        concept_name=concept_name,
        concept_description=concept_description
    )
    raw = _generate(prompt).strip()
    raw = re.sub(r'^```json\s*', '', raw, flags=re.MULTILINE)
    raw = re.sub(r'^```\s*', '', raw, flags=re.MULTILINE)
    return json.loads(raw.strip())


def generate_learning_path(concepts: list) -> dict:
    """Generate an optimal learning path from concepts"""
    concept_info = [{'name': c['name'], 'description': c.get('short_description', '')} 
                    for c in concepts]
    prompt = LEARNING_PATH_PROMPT.format(concepts=json.dumps(concept_info))
    raw = _generate(prompt).strip()
    raw = re.sub(r'^```json\s*', '', raw, flags=re.MULTILINE)
    raw = re.sub(r'^```\s*', '', raw, flags=re.MULTILINE)
    return json.loads(raw.strip())


def chat_with_context(question: str, context: str) -> str:
    """Generate a RAG-based chat response"""
    prompt = CHAT_RESPONSE_PROMPT.format(context=context, question=question)
    return _generate(prompt)


def generate_embeddings(text: str) -> list:
    """Generate text embeddings using Gemini embedding model"""
    try:
        result = genai.embed_content(
            model='models/text-embedding-004',
            content=text,
            task_type='retrieval_document'
        )
        return result['embedding']
    except Exception:
        # Fallback: return zero vector
        return [0.0] * 768
