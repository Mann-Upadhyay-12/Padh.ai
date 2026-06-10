import logging
import asyncio
import os
import json
from datetime import datetime
from celery import Celery
from app.config import get_settings
from app.services.parser_service import parser_service
from app.services.section_extractor import section_extractor
from app.services.document_service import DocumentService
from app.services.storage_service import StorageService
from app.core.llm_factory import get_llm
from app.database import db

settings = get_settings()
logger = logging.getLogger(__name__)
storage_service = StorageService()

                  
celery_app = Celery(
    "document_processing",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND
)

from app.services.embeddings_service import embeddings_service

async def _process_document_internal(document_id: str, stored_path: str):
                                                      
    if not db.is_connected():
        await db.connect()
        
    local_path = storage_service.get_file_path(stored_path)
    if not local_path:
        logger.error(f"Failed to resolve local file path for {document_id}")
        await db.documents.update(where={"document_id": document_id}, data={"processing_status": "failed"})
        return

    try:
                           
        parse_result = parser_service.parse_document(local_path)
        if not parse_result['success']:
            logger.error(f"Parsing failed for {document_id}: {parse_result.get('error')}")
            await db.documents.update(where={"document_id": document_id}, data={"processing_status": "failed"})
            return

                             
        sections_data = section_extractor.extract_sections(
            parse_result['content'], 
            parse_result.get('structured_content')
        )
        saved_sections = await DocumentService.save_sections(db, document_id, sections_data)
        
                                     
        logger.info(f"Extracting concepts for document {document_id}...")
        llm = get_llm(temperature=0.0)
        
                                                           
        sample_content = "\n\n".join([s.content_text for s in saved_sections[:5] if s.content_text])
        
        concept_prompt = f"""
        You are an academic expert. Extract the top 5-8 key learning concepts from the following text.
        For each concept, provide a name and a brief 1-sentence description.
        
        Output MUST be valid JSON:
        {{
          "concepts": [
            {{ "name": "Concept Name", "description": "Description" }}
          ]
        }}
        
        TEXT:
        {sample_content}
        """
        
        try:
            c_response = await llm.ainvoke(concept_prompt)
            c_content = c_response.content
            if "```json" in c_content:
                c_content = c_content.split("```json")[1].split("```")[0].strip()
            elif "{" in c_content:
                c_content = c_content[c_content.find("{"):c_content.rfind("}")+1]
                
            c_data = json.loads(c_content)
            if "concepts" in c_data:
                await DocumentService.save_concepts(db, c_data['concepts'])
                
                                                     
                for s in saved_sections:
                    if not s.content_text: continue
                                                                                
                    section_concepts = [c['name'] for c in c_data['concepts'] if c['name'].lower() in s.content_text.lower()]
                    if section_concepts:
                        await DocumentService.link_section_to_concepts(db, s.section_id, section_concepts)
        except Exception as c_err:
            logger.error(f"Failed to extract concepts for {document_id}: {str(c_err)}")

                                        
        logger.info(f"Generating embeddings for {len(saved_sections)} sections of document {document_id}...")
        section_texts = [s.content_text for s in saved_sections if s.content_text]
        if section_texts:
            embeddings = await embeddings_service.get_embeddings_batch(section_texts)
            
                                             
            idx = 0
            for s in saved_sections:
                if s.content_text:
                    await DocumentService.update_section_embedding(db, s.section_id, embeddings[idx])
                    idx += 1

                                                  
                                                   
        llm = get_llm(temperature=0.0)
        
                                                                                   
                                                                 
        content_for_summary = parse_result['content'][:50000] 
        
        prompt = f"""
        You are an expert academic assistant. Your task is to generate a 'Master Summary' for the following course material.
        This summary will be used later to generate personalized student notes, flashcards, and quizzes.
        
        Your summary MUST:
        1. Be extremely comprehensive, covering all key concepts, definitions, formulas, and important examples.
        2. Be structured logically with headers corresponding to the main topics.
        3. Extract all specific terminology and provide brief definitions.
        4. Be neutral, objective, and authoritative (canonical).
        5. Identify the main learning objectives of this material.
        
        COURSE MATERIAL CONTENT:
        {content_for_summary}
        
        MASTER SUMMARY:
        """
        
        logger.info(f"Generating Master Summary for {document_id}...")
        response = await llm.ainvoke(prompt)
        master_summary = response.content
        
                                
        await DocumentService.save_master_summary(db, document_id, master_summary)
        
                                            
        logger.info(f"Generating Global Question Bank for {document_id}...")
        
        q_prompt = f"""
        You are an expert academic evaluator. Based on the following 'Master Summary' of a course material, 
        generate a set of 10 high-quality multiple-choice questions (MCQs).
        
        Requirements:
        1. Questions should cover the most important concepts.
        2. Provide 4 options for each question.
        3. Identify the correct answer and provide a brief explanation.
        4. Categorize each question by difficulty (easy, medium, hard).
        5. Output MUST be valid JSON in this format:
        {{
          "questions": [
            {{
              "question": "string",
              "options": ["opt1", "opt2", "opt3", "opt4"],
              "correct_answer": "string (the exact text of the correct option)",
              "explanation": "string",
              "difficulty": "easy|medium|hard",
              "tags": ["tag1", "tag2"]
            }}
          ]
        }}
        
        MASTER SUMMARY:
        {master_summary}
        
        QUESTIONS JSON:
        """
        
        try:
            q_response = await llm.ainvoke(q_prompt)
                                         
            q_content = q_response.content
            if "```json" in q_content:
                q_content = q_content.split("```json")[1].split("```")[0].strip()
            elif "{" in q_content:
                q_content = q_content[q_content.find("{"):q_content.rfind("}")+1]
                
            q_data = json.loads(q_content)
            if "questions" in q_data:
                await DocumentService.save_questions(db, document_id, q_data['questions'])
        except Exception as q_err:
            logger.error(f"Failed to generate question bank for {document_id}: {str(q_err)}")

        logger.info(f"Successfully processed document {document_id} with Canonical Extraction, Indexing, and Question Banking.")

    except Exception as e:
        logger.error(f"Background processing error for {document_id}: {str(e)}")
        await db.documents.update(where={"document_id": document_id}, data={"processing_status": "failed"})
    finally:
                                                                     
        if storage_service.storage_type != "local" and local_path and os.path.exists(local_path):
            try:
                os.remove(local_path)
            except:
                pass

@celery_app.task(name="process_document")
def process_document(document_id: str, stored_path: str):
                                 
    logger.info(f"Starting Celery task for document: {document_id}")
    asyncio.run(_process_document_internal(document_id, stored_path))
    return {"status": "success", "document_id": document_id}
