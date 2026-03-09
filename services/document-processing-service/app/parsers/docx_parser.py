import docx
import logging
from typing import Dict

logger = logging.getLogger(__name__)

class DOCXParser:
    """Parse DOCX documents and extract text"""
    
    @staticmethod
    def parse(file_path: str) -> Dict:
        """Extract text from DOCX"""
        try:
            doc = docx.Document(file_path)
            
            # Extract metadata
            core_properties = doc.core_properties
            metadata = {
                'title': core_properties.title,
                'author': core_properties.author,
                'created': core_properties.created,
                'modified': core_properties.modified,
            }
            
            # Extract text by paragraphs
            paragraphs = []
            for para in doc.paragraphs:
                if para.text.strip():
                    paragraphs.append({
                        'text': para.text.strip(),
                        'style': para.style.name
                    })
            
            # Extract tables
            tables = []
            for table in doc.tables:
                table_data = []
                for row in table.rows:
                    row_data = [cell.text.strip() for cell in row.cells]
                    table_data.append(row_data)
                tables.append(table_data)
            
            full_text = '\n\n'.join([p['text'] for p in paragraphs])
            
            return {
                'success': True,
                'metadata': metadata,
                'paragraphs': paragraphs,
                'tables': tables,
                'full_text': full_text
            }
        
        except Exception as e:
            logger.error(f"DOCX parsing failed: {str(e)}")
            return {'success': False, 'error': str(e)}