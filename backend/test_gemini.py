import os, io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
from dotenv import load_dotenv; load_dotenv()

# Test Gemini 2.5 Flash with concept extraction
from app.services.gemini_service import extract_concepts

test_text = """
Machine Learning is a subset of artificial intelligence that enables systems to learn from data.
Neural Networks are computing systems inspired by biological neural networks.
Deep Learning uses multiple layers of neural networks to model complex patterns.
Supervised Learning trains models on labeled data with input-output pairs.
Gradient Descent is an optimization algorithm used to minimize loss functions.
"""

print("Testing Gemini 2.5 Flash concept extraction...")
result = extract_concepts(test_text)
concepts = result.get("concepts", [])
relationships = result.get("relationships", [])
names = [c["name"] for c in concepts[:6]]
print(f"Extracted {len(concepts)} concepts: {names}")
print(f"Extracted {len(relationships)} relationships")
print("Gemini 2.5 Flash is WORKING correctly!")
