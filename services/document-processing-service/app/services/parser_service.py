import logging
from pathlib import Path
from typing import Dict
from app.parsers.pdf_parser import PDFParser
from app.parsers.docx_parser import DOCXParser
from app.parsers.txt_parser import TXTParser
from app.parsers.ppt_parser import PPTParser

logger = logging.getLogger(__name__)

class ParserService:
    def __init__(self):
        logger.info("Parser Service initialized.")

    def parse_document(self, file_path: str) -> Dict:
        """
        Parse document based on file extension by delegating to specific parsers.
        """
        suffix = Path(file_path).suffix.lower()
        
        try:
            if suffix == '.pdf':
                return PDFParser.parse(file_path)
            elif suffix == '.docx':
                result = DOCXParser.parse(file_path)
                if result['success']:
                    # Normalize DOCX output to match Service expectations
                    result['content'] = result.pop('full_text')
                return result
            elif suffix in ['.pptx', '.ppt']:
                return PPTParser.parse(file_path)
            elif suffix in ['.txt', '.md']:
                result = TXTParser.parse(file_path)
                if result['success']:
                    # Normalize TXT output
                    result['content'] = result.pop('full_text')
                return result
            else:
                logger.error(f"Unsupported file type: {suffix}")
                return {"success": False, "error": f"Unsupported file type: {suffix}"}
        except Exception as e:
            logger.error(f"Error parsing {file_path}: {str(e)}")
            return {"success": False, "error": str(e)}

    # Old _parse_text implementation removed in favor of TXTParser

        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()
            return {"success": True, "content": content, "metadata": {}}
        except Exception as e:
            logger.error(f"Failed to read text file {file_path}: {str(e)}")
            return {"success": False, "error": str(e)}

parser_service = ParserService()
